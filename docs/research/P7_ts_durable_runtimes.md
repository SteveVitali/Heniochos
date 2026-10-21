# P7 — Audit TS durable runtimes: Cloudflare Agents/Think and Vercel AI SDK 6/Workflow

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P7 worker (wave 1, `synthesize-spec mode=run`)
**Ledger rows covered:** P7
**Allocated REQ range:** REQ-POS-800 … REQ-POS-899
**Pins:**
- `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (A2 PIN-020, `code-audit`; clone `~/heniochos-audits/cloudflare__agents`). The pin is the release commit "Version Packages (#2588)"; tags `agents@0.29.0`, `@cloudflare/think@0.21.0`, `@cloudflare/codemode@0.5.5`, `@cloudflare/ai-chat@0.12.2` and `@cloudflare/shell@0.5.0` point at it (`git tag --points-at HEAD`), so every cited Cloudflare line is shipped in those versions.
- `vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636` (A2 PIN-021, `code-audit`; clone `~/heniochos-audits/vercel__ai`). Release relationship and licence in §3.1.
- `vercel/workflow@d9bcbf62d39a61eac070ca67111b90c425e04d05` (A2 PIN-022, `code-audit`; clone `~/heniochos-audits/vercel__workflow`). Release relationship in §4.1.
- Web pages: `https://blog.cloudflare.com/project-think/` (fetched 2026-10-21T01:45:56Z; page JSON-LD `datePublished` 2026-04-15, `dateModified` 2026-07-15; `vendor-claim` per A2 §2) and the Workflow SDK AI page (§4.1).
- Standards rows used: MCP `2026-07-28` and OTel GenAI semantic conventions in `docs/research/A2_artifacts/standards-pins.csv`.

**Confidence overall:** medium-high. All nine slices were read statically for the three projects at their A2 pins. Durability claims rest on the engines' own code and tests-adjacent docs at the pins; nothing was built or run, so crash-and-replay behaviour, alarm timing and approval round trips are unmeasured (R1 and R3 own measurement). Hosted Cloudflare behaviour (Durable Object storage, facets, Dynamic Workers, Containers) and the Vercel-hosted Workflow world are docs-only by rule.

## 0. Scope and method

- **Unit.** Three dossiers (§2 Cloudflare Agents with Think and the hosted-harness capabilities, §3 Vercel AI SDK, §4 Vercel Workflow), then the durability-semantics comparison (§5), the runtime/harness split and portability assessment (§6), the steal / avoid / integrate list mapped to A3 parts (§7), OL-060 verdicts (§8) and discovered projects (§9).
- **Method.** Static reading only: no install, build, test run or paid call. Q-32 addendum: this worker could only call a sequential search helper, so each project got one read-only search pass whose prompt carried the standing rules (confidentiality, nothing cited that was not read, read-only, compact locators only, no file dumps). Every helper locator used was re-read directly before citing it. Each project's section was written to disk and logged in `docs/planning/work/P7/progress.md` before the next project started.
- **Read windows (Q-30).** Cloudflare 2026-10-21T01:43:46Z–01:51:00Z; Vercel AI SDK and Workflow windows are given in §3 and §4. Web stamps are single points.
- **Precedence.** Tests > implementation > in-repo docs > website and blog (CONVENTIONS §8.2). Two blog-versus-code disagreements are recorded for Cloudflare (F5, F6).
- **Licence boundaries.** Cloudflare Agents MIT (`LICENSE` at pin, "Copyright (c) 2025 Cloudflare, Inc."); Vercel AI SDK and Workflow in §3.1 and §4.1.
- **Confidentiality.** No proprietary prior-project material was used. Lessons are supported by the public sources cited or by the written derivations (F14, F33).

## 1. Summary

Written after the three dossiers; the synthesis is repeated at the end of §6.

1. **Vertical slices.** Cloudflare Agents: 9/9 examined (§2.2). Vercel AI SDK: 9/9 examined (§3.2). Vercel Workflow: 7 examined and 2 `n/a` because a durable-function engine has no model context or tool registry (§4.2).
2. **Cloudflare** draws the runtime/harness seam at the Durable Object. One SQLite database and one derived alarm per agent carry a job queue, a named-step Tasks journal with generation fencing, legacy fibers, tree-structured Sessions with overlay compaction, and a frozen, cache-stable system prompt (F1–F3, F7, F8). Approvals survive suspension through durable-pause actions, an idempotency ledger and codemode's abort-and-replay log (F4). The code sandbox is a capability-by-binding isolate with no network, but extension host lists are declared, not enforced (F5). PiHarness and OpenCodeHarness host foreign durable harnesses by supplying storage and a wake (F9). ContainerHarness keeps credentials outside a disposable container (F10). A draft `AgentHarness` interface prefigures a participant contract (F11). The semantics are portable; facets, isolates, Containers and the actor guarantee are not (F14, §6).
3. **Vercel AI SDK** is at v7, not v6. Its loop is bounded by step counts only (F15). Approvals are stateless, re-validated from client-supplied history, with HMAC opt-in (F16). It has no core compaction (F17), validate → repair tools and an MCP client on `2026-07-28` (F18), and a two-tier sandbox whose network policy may silently no-op (F19). It also ships `HarnessV1`, an open spec with 11 adapters (including ACP) for hosting foreign coding agents on a caller-owned sandbox with credentials kept outside (F20, F21). `WorkflowAgent` makes model calls durable steps; tools are durable only when marked `'use step'`, and default approvals span two runs (F24).
4. **Vercel Workflow** event-sources every change into a per-run log of 19 event types (F25). It replays workflow code in a seeded, frozen-clock VM keyed by call order (F26). Steps are at-least-once with typed errors and durable attempt caps (F27); sleeps and hooks are durable waits (F28); every run is stamped with a spec version (F29). Concurrent replays are tolerated rather than prevented, and its own harness reproduces corrupted logs (F30).
5. **Comparison.** §5.1 compares journal, replay, idempotency, timers and HITL. F32 derives the Heniochos profile: an event-sourced ledger, named effects with idempotency keys and interruption evidence, a fenced single writer, in-run approvals and recorded model steps. F33 derives the `Participant` contract from the two converging hosting specs.
6. **Verdicts (OL-060).** Cloudflare Agents/Think: compete, and integrate selectively. AI SDK: integrate. `HarnessV1`: integrate and compete. Workflow: optional engine adapter (§8).

## 2. Cloudflare Agents dossier (Agents SDK, Think, hosted harnesses)

### 2.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `cloudflare/agents@fc7f59fb00e7` (commit 2026-10-20T15:14:33Z) |
| Self-description | "An agent is a Durable Object: an addressable actor with its own SQLite database, alarms, and WebSockets" (`cloudflare/agents@fc7f59fb00e7:docs/agents/index.md#L3-L3`, docs at pin) |
| Licence boundary | MIT. Hosted runtime pieces (Durable Objects storage, facets, Worker Loader / Dynamic Workers, Containers, Browser Run) are closed platform services: docs-only. Think's workspace is `@cloudflare/computer` in a separate repository (`github.com/cloudflare/computer`), not pinned by A2 and not read (`cloudflare/agents@fc7f59fb00e7:AGENTS.md#L175-L176`) |
| Layout | pnpm + Nx monorepo. `packages/agents` (Agent class, Lifecycle, Tasks, legacy fibers, Sessions, Streams, Context, MCP, harness capabilities `harness/{pi,opencode,container,think,ai-sdk,store}`, observability), `packages/think` (Think base class, actions, extensions, execute tool), `packages/codemode` (sandbox executor and durable runtime), `packages/ai-chat`, `packages/worker-bundler`, deprecated `packages/shell` |
| Language and runtime | TypeScript on workerd (Cloudflare Workers); `ai` peer `^6.0.0 \|\| ^7.0.0` (`cloudflare/agents@fc7f59fb00e7:packages/agents/package.json#L84-L84`) |
| Latest release vs pin | The pin is the release commit of `agents@0.29.0` and `@cloudflare/think@0.21.0` (Pins) |
| Built or run | No. Static reading only |

### 2.2 Slice table (Cloudflare Agents)

Minutes are wall-clock reading time per slice from WIP heartbeats (window 01:42:15–01:51:00Z, including about 2 minutes of orientation and the search pass); reads interleaved, so shared windows are split by file-read count and rounded up to whole minutes. File reads are distinct read or targeted-grep operations on the clone.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| loop | examined | Think drives a turn through AI SDK `streamText` with `stepCountIs(maxSteps)` plus caller stop conditions; cost is bounded only by recovery budgets, not a token or USD ceiling | `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L12-L18`, `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L7672-L7682`, `cloudflare/agents@fc7f59fb00e7:docs/agents/chat-agents.md#L649-L656` | `maxSteps` 10 | kernel, budget · steal typed recovery budgets; avoid step-count-only bound | 1 · 3 |
| context/compaction | examined | `ContextBlocks` assemble the system prompt from labelled blocks and freeze it (persisted) for prefix-cache stability, with "reminders" sent after the cached prefix; Sessions compaction is a non-destructive overlay (head 3, tail 20,000 tokens, min 2, tool-call aligned) triggered by an O(1) token-estimate threshold | `cloudflare/agents@fc7f59fb00e7:docs/agents/context.md#L80-L96`, `cloudflare/agents@fc7f59fb00e7:docs/agents/context.md#L98-L120`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/compaction-helpers.ts#L128-L161`, `cloudflare/agents@fc7f59fb00e7:docs/agents/sessions.md#L211-L235` | `keepRecentTokens` 20,000; `compactAfter` set by host | context · steal frozen prompt + reminders and overlay compaction | 1 · 5 |
| tools/ACI | examined | Tools are AI SDK `ToolSet`s merged in a fixed order (workspace → `getTools()` → extensions → context → skills → MCP → client); validation and repair are the AI SDK's (`experimental_repairToolCall` forwarded); structural truncation of tool outputs (1,000 chars on row-limit overflow; 500 chars in older messages, newest 4 kept); edit tool lives in `@cloudflare/computer` (not read) | `cloudflare/agents@fc7f59fb00e7:docs/think/tools.md#L5-L35`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/chat/sanitize.ts#L56-L75`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/chat/truncate-older-messages.ts#L18-L25`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/chat/truncate-older-messages.ts#L52-L60` | MCP tools only when `includeMcpTools` | tools · steal structure-preserving truncation; integrate AI SDK tool contract | 1 · 5 |
| permissions/sandbox | examined | No approval by default; per-tool `needsApproval`, Think actions add `permissions` authorization then approval, with an inline or durable-pause mode. Code runs in Dynamic Worker isolates with `globalOutbound: null` by default; extension per-host network grants are declarations only; ContainerHarness keeps credentials outside the container but leaves Internet on by default | `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/executor.ts#L268-L275`, `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/executor.ts#L294-L322`, `cloudflare/agents@fc7f59fb00e7:packages/think/src/extensions/types.ts#L55-L73`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/container/harness.ts#L237-L245` | isolate network off; container Internet on | authority, sandbox, egress · steal capability-by-binding and egress credential injection; avoid declared-but-unenforced host lists | 2 · 6 |
| persistence/events | examined | Everything is in the object's SQLite: Lifecycle job queue (`cf_agents_jobs`) with one derived alarm; Tasks journal (`cf_agents_task_runs`/`cf_agents_task_steps`, generation-fenced); legacy fibers (`cf_agents_runs`, checkpoint-and-hook); Sessions message tree; codemode `cm_log` replay spine | `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/job-queue.ts#L202-L219`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L96-L122`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L133-L151`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L257-L275`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L277-L300` | step retries 5, attempt timeout 5 min | ledger, effects, scheduler · steal journal + fencing + typed divergence | 2 · 9 |
| extension surface | examined | Lifecycle capabilities (`onStart`, `onJob`, `dispose`); Think hooks (`beforeTurn`, `beforeStep`, `beforeToolCall`, `afterToolCall`, `onStepFinish`, `onChunk`, `onChatResponse`, `onChatError`); self-authored extensions are bundled Workers loaded via Worker Loader with a manifest of permissions, context blocks and hook subscriptions | `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L21-L29`, `cloudflare/agents@fc7f59fb00e7:packages/think/src/extensions/types.ts#L1-L21`, `cloudflare/agents@fc7f59fb00e7:packages/think/src/extensions/types.ts#L42-L52`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L248-L267` | extensions: no network, no workspace | compose, trust · steal manifest-declared hooks; avoid unsigned self-authored code without provenance | 1 · 3 |
| observability/eval hooks | examined | Native Workers spans projected onto OTel GenAI (development status, no revision pinned; vendor keys under `cloudflare.agents.*`); payload storage off by default; approval waits are bounded child spans that never stay open across invocations; typed events on `diagnostics_channel`. No eval entry point (docs list "Evals" as TODO) | `cloudflare/agents@fc7f59fb00e7:packages/agents/src/observability/genai/attributes.ts#L1-L30`, `cloudflare/agents@fc7f59fb00e7:docs/agents/observability.md#L275-L310`, `cloudflare/agents@fc7f59fb00e7:docs/agents/index.md#L164-L164` | traces off until `observability.traces.enabled`; `storeMessages` false | trace · steal closed approval spans and content-off default | 1 · 3 |
| multi-agent | examined | "Dynamic agents" (formerly sub-agents) are facets: own isolate, own SQLite, parent-supervised typed RPC; agent tools add a run registry, replay and detached runs bounded by wall time (`maxBudgetMs` default 24 h); concurrency default unbounded; no token or cost propagation | `cloudflare/agents@fc7f59fb00e7:docs/agents/sub-agents.md#L1-L20`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L5637-L5645`, `cloudflare/agents@fc7f59fb00e7:docs/agents/agent-tools.md#L272-L282` | `maxConcurrentAgentTools` Infinity | subagents, budget · steal storage-isolated children; avoid unbounded fan-out default | 1 · 4 |
| protocols | examined | MCP client on `@modelcontextprotocol/client` 2.3.1 and server on 2.3.1 plus legacy `@modelcontextprotocol/sdk` 1.32.1, whose `SUPPORTED_PROTOCOL_VERSIONS` gate rejects unknown header versions; Agent Skills (`SKILL.md`) sources; own WebSocket chat protocol; no ACP, A2A or AG-UI found | `cloudflare/agents@fc7f59fb00e7:packages/agents/package.json#L46-L84`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/mcp/server/utils.ts#L1-L9`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/mcp/server/utils.ts#L33-L48`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/skills/registry.ts#L236-L236` | MCP server rejects unsupported `mcp-protocol-version` with code -32000 | interop, expose, instructions · integrate MCP and Skills | 1 · 4 |

Orientation: about 2 minutes (layout, licence, tags at pin, docs index), within the 30-minute cap. Hosted harness capabilities (PiHarness, OpenCodeHarness, ContainerHarness) were read under multi-agent and persistence and are reported in F10–F12.

### 2.3 Findings (Cloudflare Agents)

Read window for all §2 findings (Q-30): 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z (WIP heartbeats), except the blog fetch stamped separately.

### F1 — Cloudflare: one Durable Object, one SQLite database, one durable job queue and one derived alarm per agent

**Claim:** An agent is a Durable Object whose `Lifecycle` owns a single timestamp-ordered job table (`cf_agents_jobs`) and recomputes the object's one physical alarm from that table after every queue change, so the scheduler, Tasks, harness wake jobs and keep-alive all share one wake-up mechanism.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/job-queue.ts#L1-L10` (one table holds every pending job; a job is "owning capability plus function name" with a due time and payload; "Lifecycle's alarm event loop drives due jobs and derives the physical alarm from queue state"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/job-queue.ts#L202-L219` (DDL with `singleflight`, `recovery_loop`, `running`, `execution_started_at`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/durable-object-lifecycle.ts#L790-L818` (`rearmAlarm()` serialises recomputation and calls `setAlarm(nextAlarmTime)` or `deleteAlarm()`); `cloudflare/agents@fc7f59fb00e7:docs/agents/tasks.md#L12-L17` (docs at pin: Tasks "never touches the Durable Object's physical alarm").
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** The legacy `Agent` fiber engine keeps its own scan (`_checkRunFibers`) on wake rather than a queue row per fiber (F3), so not every durable mechanism is a queue job. Alarm delivery guarantees are platform behaviour (docs-only).
**Implication for the spec:** Heniochos's `scheduler` should own one durable timer table per run store and derive the host's wake-up from it, so that timers, retries, harness wake-ups and leases cannot each arm their own and race.
**Outline delta:** EXTENDS OL-009 — durable execution needs a single timer authority per store, not one per feature.

### F2 — Cloudflare Tasks: a journaled step engine with generation-fenced attempts, typed divergence errors and explicit interruption evidence

**Claim:** `agents/tasks` re-runs a handler from its first line on every attempt, serves completed `step.do` results and elapsed `step.sleep` deadlines from a per-run journal, fences every write with the attempt's generation, gives each step a stable idempotency key (`<runId>:<stepName>`), fails with typed errors on journal divergence or duplicate step names, and exposes the step a dead isolate was executing as `step.interrupted`.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:**
- Replay: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L202-L229`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L257-L275`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L277-L300` (journal miss → insert and execute; `completed` → return the stored result; `waiting` → retry deadline; `running` → "A previous attempt was interrupted mid-step … run it again under a fresh claim"; a kind mismatch throws `TaskReplayDivergedError`).
- Sleep: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L354-L383` ("First persist wins: the recorded wake time is authoritative").
- Fencing: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L90-L102` (`AttemptSupersededError`: "every durable write it might still try is generation-fenced"); journal DDL `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L96-L122`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L133-L151` (`generation`, `idempotency_key UNIQUE`, step `kind IN ('do','sleep')`).
- Key: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/engine-port.ts#L176-L176` (`` `${runId}:${name}` ``). Limits: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/replay.ts#L46-L49` (10,000 steps per run; 256-character step names).
- Semantics, docs at pin: `cloudflare/agents@fc7f59fb00e7:docs/agents/tasks.md#L132-L158`, `cloudflare/agents@fc7f59fb00e7:docs/agents/tasks.md#L186-L202` (defaults: 5 attempts, exponential backoff, 5-minute attempt timeout; "treat execution as at-least-once"; `step.interrupted`).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Tasks are experimental and do not yet run on routed sub-agents; facet-hosted work stays on the legacy fiber engine (`cloudflare/agents@fc7f59fb00e7:docs/agents/tasks.md#L238-L246`). No test file was read for divergence behaviour.
**Implication for the spec:** Heniochos `effects` should copy the shape: a journal row per named effect with kind, state, attempt and result; generation-fenced claims; a stable per-effect idempotency key handed to the effect; typed divergence and duplicate-name errors; and an explicit "interrupted during effect X" signal so non-idempotent effects can check before re-entering.
**Outline delta:** CONFIRMS OL-009 (durable execution is in scope) and EXTENDS it with interruption evidence as a first-class value.

### F3 — Cloudflare LLM turns are not replayed deterministically: chat turns recover by "persist partial and continue" under budgets

**Claim:** Think and AIChatAgent wrap each chat turn in a durable fiber (now a Tasks definition); after eviction the framework rebuilds the partial response from buffered chunks and, by default, persists it and schedules a continuation (or re-runs an unanswered user turn), bounded by `maxAttempts`, `noProgressTimeoutMs`, `maxRecoveryWork` and `maxInterruptedAttempts`; the legacy `runFiber()` API only checkpoints (`stash`) and calls a recovery hook.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L5807-L5827` (Think registers the shared chat-turn Task definition with `withStash` and `handleRecovery` hooks); `cloudflare/agents@fc7f59fb00e7:docs/agents/chat-agents.md#L584-L592`, `cloudflare/agents@fc7f59fb00e7:docs/agents/chat-agents.md#L614-L647` (docs at pin: recovery reconstructs the partial from buffered chunks; `recoveryKind` `"retry" | "continue"`; settled tool results are persisted regardless of `persist: false`); `cloudflare/agents@fc7f59fb00e7:docs/agents/chat-agents.md#L649-L656` (unsafe retries need persisted idempotency keys; cancellation does not survive eviction unless persisted; cost bounded by recovery budgets); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L4063-L4083` and `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L4458-L4466`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L4480-L4505` (legacy fibers: row in `cf_agents_runs` before execution, `keepAlive()` held, default `onFiberRecovered` only warns; wake-time scan of `cf_agents_runs`).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** The blog presents fibers as the durable-execution primitive ("recoverable on restart via `onFiberRecovered`"); at the pin the code labels them "Legacy fibers … see agents/tasks for the new engine" (index.ts L4063). This is an evolution, not a contradiction.
**Implication for the spec:** A model call is not a replayable step in Cloudflare's design; recovery continues from persisted partial output. Heniochos should support both: record a completed model step as an effect result so replay never re-calls the model for settled steps, and define a typed "continue from partial" path for an interrupted stream, with an attempt budget charged to the run's envelope.
**Outline delta:** EXTENDS OL-009 — "durable" must specify the granularity (model step vs turn) and the recovery kind (replay vs continue).

### F4 — Cloudflare approvals that survive suspension: inline `needsApproval`, durable-pause actions with an idempotency ledger, and codemode's abort-and-replay log

**Claim:** Think offers two approval kinds — inline (AI SDK `needsApproval`; the stream pauses with an `approval-requested` part) and `durable-pause` (the action parks, the turn ends, and `approveExecution()` resumes it from anywhere) — plus an action ledger that writes a `pending` row before `execute` and replays settled results by key; inside the code-execution sandbox, every tool call and `codemode.step` is logged so an approval resumes by re-running the code and serving logged calls from the log.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:docs/think/actions.md#L82-L118` (docs at pin: ledger key `action:<name>:<key>`, pending-before-execute, stale pending rows re-run after a 5-minute lease only when an explicit key exists, otherwise `ActionPendingError`); `cloudflare/agents@fc7f59fb00e7:docs/think/actions.md#L120-L153`, `cloudflare/agents@fc7f59fb00e7:docs/think/actions.md#L167-L171` (approval-gated vs durable-pause; `pendingApprovals()` lists `source: "action" | "codemode"`); `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L8127-L8137`, `cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L8155-L8190` (action → AI SDK tool whose `needsApproval` runs `_authorizeActionCall` with declared `permissions` first, then the approval predicate, and notes predicates "may run twice (prompt + resume)"); `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/runtime.ts#L1-L21`, `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/runtime.ts#L40-L50` (runtime facet: durable log is "the replay spine"; approval-requiring actions are recorded pending and the run aborts; on continue, logged calls are served from the log; values over `MAX_DURABLE_VALUE_BYTES` fail the run instead of being truncated); `cloudflare/agents@fc7f59fb00e7:docs/think/tools.md#L343-L356` (approval cards must use `pendingExecutions()` because the transcript shows a ~2 KB preview while up to 1 MB executes).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Inline approvals depend on the client replying on the live chat protocol; the docs do not state that a pending inline approval survives eviction other than through the persisted transcript part (not traced in code). A function-valued `needsApproval` inside the sandbox always requires approval because it cannot be evaluated ahead of time (tools.md L345).
**Implication for the spec:** Heniochos should model approval as an effect state (`pending-approval`) in the ledger with the authoritative arguments stored beside it, resumable from any surface; authorization (permissions) is evaluated before the approval predicate; previews shown to humans must never be a truncation of what executes.
**Outline delta:** EXTENDS OL-054 — approvals are a Run-plane state resolved by Authority, not a harness-local pause.

### F5 — Cloudflare's code sandbox is a capability-by-binding isolate with no network by default; per-host extension network grants are declared but not enforced

**Claim:** `DynamicWorkerExecutor` loads LLM-written code into a Worker Loader isolate whose `globalOutbound` defaults to `null` (fetch and connect throw) and reaches host functions only through RPC bindings, but Think extension manifests' per-host `network` lists are "a declaration of intent" — any non-empty list inherits the parent Worker's full network.
**Status:** CONTRADICTED (blog vs code on extension network permissions)
**Evidence class:** inspected-code; vendor-claim
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/executor.ts#L268-L275`, `cloudflare/agents@fc7f59fb00e7:packages/codemode/src/executor.ts#L294-L322` (`null` default: "fetch() and connect() throw — sandbox is fully isolated"; `undefined` inherits full Internet; tool calls dispatched via Workers RPC); `cloudflare/agents@fc7f59fb00e7:packages/think/src/extensions/types.ts#L55-L73` ("per-host filtering is not yet enforced at the runtime level … enforcement is all-or-nothing via globalOutbound"). Blog (fetched 2026-10-21T01:45:56Z): extensions declare "permissions for network access", with an example manifest `"network": ["api.github.com"]`, and Dynamic Workers "begin with almost no ambient authority (`globalOutbound: null`, no network access)".
**Retrieved:** code 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z; blog 2026-10-21T01:45:56Z
**Counter-evidence:** A host can pass a filtering `Fetcher` as `globalOutbound` to enforce its own policy (executor.ts L272-L273); the gap is in Think's extension manifest wiring, not the executor.
**Implication for the spec:** Heniochos's `authority` and `egress` must never accept a permission declaration that the backend cannot enforce; a backend that can only do all-or-nothing must report that capability, and a host-list grant on such a backend is a typed refusal, not a silent widening.
**Outline delta:** EXTENDS OL-040 (enforced sandboxing) with a "declared vs enforced" capability check.

### F6 — The "execution ladder" is a vendor framing; at the pin Tier 0 moved from `@cloudflare/shell` to `@cloudflare/computer`

**Claim:** The blog's five-tier ladder (Workspace, Dynamic Worker, npm bundling, browser, Sandbox) is a capability progression across separate products; at the pin Think's workspace and `exec` come from an external `@cloudflare/computer` `Workspace` whose execution backends replace the deprecated `@cloudflare/shell`.
**Status:** CORRECTS (blog Tier 0 package); ladder itself VERIFIED as vendor-claim
**Evidence class:** vendor-claim; official-docs
**Evidence:** Blog (fetched 2026-10-21T01:45:56Z): "Tier 0 is the Workspace … Powered by `@cloudflare/shell`"; Tier 1 Dynamic Worker via codemode; Tier 2 npm via worker-bundler; Tier 3 Browser Run; Tier 4 Cloudflare Sandbox; "the agent should be useful at Tier 0 alone, where each tier is additive". At pin: `cloudflare/agents@fc7f59fb00e7:AGENTS.md#L175-L180` ("`@cloudflare/shell` is deprecated. Agent workspaces are a `Workspace` from `@cloudflare/computer`"; "Execution goes through its backends, not a separate sandbox wired beside it"); `cloudflare/agents@fc7f59fb00e7:docs/think/tools.md#L21-L35` (workspace tools `read`, `ls`, `find`, `grep`, `write`, `edit`, `delete`, `exec`, `publish`; `edit` = exact replacement with whitespace-tolerant fallback).
**Retrieved:** 2026-10-21T01:45:56Z (blog); 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z (pin)
**Counter-evidence:** `@cloudflare/computer` was not read, so its backends and their isolation are unverified here.
**Implication for the spec:** The ladder idea — a run is useful with no process sandbox, and each compute tier is additive — maps onto Heniochos's `sandbox` capability set: backends declare tiers (virtual filesystem, isolate, package install, browser, full OS) and policy picks the lowest tier that satisfies a tool.
**Outline delta:** EXTENDS landscape sandbox pillar — the tier ladder is a policy input, not a product.

### F7 — Cloudflare Sessions: tree-structured transcripts with non-destructive overlay compaction and FTS5 search

**Claim:** Sessions store each message with a `parent_id` (branches and forks are leaf selections), compact by writing an overlay record (`summary`, `from_message_id`, `to_message_id`) that replaces a range at read time without deleting rows, choose the range by protecting the first 3 messages and a recent tail of 20,000 tokens (at least 2 messages) aligned so tool calls stay with their results, and trigger auto-compaction from a per-row token estimate.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L147-L161`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L175-L186` (tables `cf_agents_session_messages` with `parent_id` and `token_estimate`, `cf_agents_session_compactions`, chunk table); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/compaction-helpers.ts#L128-L161` (tail budget 20,000, minimum 2, boundary aligned backward); `cloudflare/agents@fc7f59fb00e7:docs/agents/sessions.md#L185-L193`, `cloudflare/agents@fc7f59fb00e7:docs/agents/sessions.md#L211-L235` (docs at pin: branches, `compactAfter()` gates on an O(1) aggregate, auto-compaction failures are non-fatal and emit `session:error`).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** The token estimate is computed at write time, not by a provider tokenizer, and `compactAfter()` is checked only between turns; Think therefore offers an opt-in `contextOverflow` reactive compact-and-retry that discards the partial and re-runs the turn (`cloudflare/agents@fc7f59fb00e7:packages/think/src/think.ts#L3023-L3045`), so the threshold alone does not prevent overflow.
**Implication for the spec:** Heniochos `context` compaction should be an overlay projection over the immutable ledger (summary event naming the covered range), never a deletion, so forks, replays and evals still see the original events.
**Outline delta:** CONFIRMS landscape context pillar; EXTENDS OL-009 (compaction must be replay-safe).

### F8 — Cloudflare freezes and persists the system prompt for prefix-cache stability and sends changed blocks as reminders after the cached prefix

**Claim:** `ContextBlocks.freezeSystemPrompt()` renders once, persists the exact string, and returns it unchanged on later calls and cold wakes; blocks marked `whenChanged: "remind"` produce a reminder appended after the cached prefix until an explicit refresh promotes them.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/context/blocks.ts#L1-L17` (frozen snapshot; `setBlock()` "does NOT update the frozen snapshot (preserves LLM prefix cache)"; reminders); `cloudflare/agents@fc7f59fb00e7:docs/agents/context.md#L80-L96`, `cloudflare/agents@fc7f59fb00e7:docs/agents/context.md#L98-L120` (docs at pin: "a cold wake reuses the exact prompt string the model already cached"; reminders survive restarts because comparison is against the stored prompt; "That refresh is the one deliberate cache bust"); `cloudflare/agents@fc7f59fb00e7:docs/agents/sessions.md#L245-L262` (stepped truncation cutoff to keep the prefix stable).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** none found after reading `blocks.ts` header and `context.md`; cache hit rates were not measured.
**Implication for the spec:** Heniochos `context` should persist the rendered stable prefix as a ledger artifact keyed by run, re-use it byte-for-byte on resume, and route volatile state through an explicit "reminder" slot after the prefix.
**Outline delta:** EXTENDS landscape context pillar (cache-stable assembly order is a resume concern, not only a cost concern).

### F9 — Cloudflare hosts foreign harnesses by giving them storage and a wake: PiHarness and OpenCodeHarness

**Claim:** `PiHarness` and `OpenCodeHarness` run pi-durable and OpenCode v2 inside the Durable Object over the object's SQLite (OpenCode's tables under an `opencode_` prefix); the foreign harness owns the transcript, inbox, tool calls, retries and crash recovery, while the Cloudflare capability supplies only storage and one Lifecycle wake job per session that heartbeats every 30 s, waits at most 10 minutes per alarm (inside the alarm's 15-minute wall limit) and is scheduled before input is admitted, so an eviction leaves the job due and the alarm restarts the object.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L195-L215`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L250-L259` ("pi owns everything about a run … What pi cannot do on a Durable Object is wake itself … The harness is that wake, with one Lifecycle job per session"; `onStart` re-wakes every session with live work); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L362-L397` (wake scheduled before the one admission; pi deduplicates by request id = `operationId`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L446-L457`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/pi/harness.ts#L459-L493` (wake job is `singleflight` and `recoveryLoop`; it "never admits or replays anything"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/opencode/harness.ts#L30-L56` (prefix; 10-minute wait budget inside a 15-minute alarm; 30 s heartbeat; idle close after 30 s because OpenCode's timers keep the object resident); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/opencode/harness.ts#L196-L218` (same contract; OpenCode "resumes an interrupted turn when it boots"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/opencode/harness.ts#L782-L797` (`prefixTables(this.lifecycle.storage, "opencode_")`); `cloudflare/agents@fc7f59fb00e7:docs/agents/harnesses/pi.md#L111-L113` (docs at pin: tools declare `replay: "safe"`, default `"unsafe"`, which reports an interrupted result instead of re-running) and `#L219-L221` (how recovery works).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Approval mediation is weak: `OpenCodeHarness` surfaces pending OpenCode permission requests read-only in session snapshots (`cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/opencode/harness.ts#L1205-L1226`) and has no reply method in `harness.ts`; pi's input `entry.kind` "is a label, not a permission" (`cloudflare/agents@fc7f59fb00e7:docs/agents/harnesses/pi.md#L213-L215`). Both foreign harnesses must also be patched for their idle timers (pi.md L69).
**Implication for the spec:** Heniochos `hosting` should treat an in-process durable foreign harness as a participant that owns its own recovery: the host provides a namespaced store, a wake contract (schedule-before-admit, heartbeat, bounded wait) and idempotent submission keyed by operation id; it must still route the participant's permission requests to `DecisionPoint`, which Cloudflare does not do.
**Outline delta:** CONFIRMS OL-054 and A3 F4 (three harness fillers on one runtime); EXTENDS H-stream with the "storage + wake" hosting mode.

### F10 — ContainerHarness runs Claude Code or Codex in a disposable container, keeps the durable record in the object, and injects credentials outside the container

**Claim:** `ContainerHarness` drives an agent CLI in a Cloudflare Container from the Durable Object, which owns sessions, operations, transcript and adapter resume state in a `HarnessStore`; the container is started on demand, snapshotted at idle stop and replaced on loss (running operations are settled `container_lost` or re-run per `onContainerLost`); the CLI calls a placeholder host whose requests `ContainerEgress` intercepts, strips and re-signs with real credentials; Internet access beyond egress routes defaults to on.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/container/harness.ts#L395-L415`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/container/harness.ts#L416-L435` (presets `claudeCode()`, `codex()`; "Credentials stay outside"; durable record in the object; recovery by what was lost: object, socket, container); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/container/egress.ts#L1-L15` ("The container can run any command it likes and still has nothing to steal"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/container/harness.ts#L237-L245` and `#L1177-L1180` (`enableInternet` default `true`: "Commands the agent runs can then reach any host"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/harness/store/index.ts#L1-L7` (`HarnessStore`: harness-agnostic sessions, operations and named logs of opaque JSON).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Container isolation, snapshot retention (30 days per harness.ts L125-L127, comment only) and outbound interception are platform services (docs-only); the daemon protocol (`protocol.ts`) was not read.
**Implication for the spec:** For out-of-process hosted participants Heniochos should keep the durable record on the host side (participant events as `reported` ledger entries plus opaque adapter resume state), treat the compute as disposable, and make credential injection at egress the default; unlike Cloudflare, network beyond the egress routes should default to off.
**Outline delta:** EXTENDS OL-033/H-stream (out-of-process hosting) and CONFIRMS P6 FND-P6-005 (credential mediation at egress).

### F11 — Cloudflare's draft `AgentHarness` interface: sessions, idempotent operations, steer/follow-up, approvals as operations, resume from state

**Claim:** A draft interface shared by the harness capabilities models a hosted harness as sessions (`create`, `fork`, `list`) that accept submissions with a caller-chosen `operationId` (idempotency key), a `whenBusy` of `followUp` or `steer`, tool answers (`approval` or `tool-result`) submitted as operations, `abort`, `wait`, `reset(handoff)` and `watch()`, and deliberately resumes "from state: no event log, no cursors".
**Status:** VERIFIED (draft at pin)
**Evidence class:** inspected-code
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/experimental/channels/harness.ts#L1-L25`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/experimental/channels/harness.ts#L40-L54` (draft status; `AgentHarness`, `HarnessSessions`, `HarnessSession`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/experimental/channels/harness.ts#L83-L114`, `cloudflare/agents@fc7f59fb00e7:packages/agents/src/experimental/channels/harness.ts#L116-L128` (`ToolAnswer`, `SubmitOptions`, `Receipt.accepted`, operation statuses `queued`/`placed`/`done`/`unanswered`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/experimental/channels/harness.ts#L143-L175` (state snapshot plus ordered events, including `reset`).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** The file says it is internal to `agents/experimental/channels` "for now" (L2-L4); no harness implements it natively yet.
**Implication for the spec:** Heniochos's `Participant` contract should include the same primitives (idempotent submit with operation id, steer vs follow-up, approval answers as submissions, abort, reset with handoff, snapshot-then-events watch), but add what Cloudflare omits: an append-only event log with cursors, so hosted runs are replayable into the ledger.
**Outline delta:** CONFIRMS OL-054; EXTENDS A3 F4 (`Participant` primitives).

### F12 — Cloudflare multi-agent: storage-isolated child objects with supervised RPC, wall-time budgets and unbounded concurrency by default

**Claim:** Dynamic agents (formerly sub-agents) are facets — child Durable Objects with their own isolate and SQLite, reachable only through the parent — and agent tools add a run registry, replay and detached runs bounded by a wall-time `maxBudgetMs` (default 24 h), while `maxConcurrentAgentTools` defaults to `Infinity` and no token or cost budget propagates from parent to child.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:docs/agents/sub-agents.md#L1-L20` (docs at pin: own isolate and own SQLite; parent spawns, aborts, deletes; renamed from sub-agents, old methods deprecated); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L5637-L5645` (`subAgent` delegates to `dynamicAgents.get`; `maxConcurrentAgentTools = Infinity`); `cloudflare/agents@fc7f59fb00e7:docs/agents/agent-tools.md#L268-L282` (at-least-once `onFinish` under crash; budget give-up as `interrupted`/`budget-exceeded`; detached runs do not inherit the signal).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** The blog calls them "sub-agents via Facets" with "typed RPC"; the rename at the pin does not change the mechanism. Facet isolation is runtime-enforced and docs-only here.
**Implication for the spec:** Heniochos `subagents` should give each child its own ledger stream and store namespace (storage isolation by construction) but must propagate a budget envelope and a concurrency cap from the parent, which Cloudflare leaves to the application.
**Outline delta:** EXTENDS landscape orchestration pillar (budget propagation is a Heniochos differentiator here).

### F13 — Cloudflare observability: OTel GenAI projection with content off by default and approval waits as closed spans; no eval surface

**Claim:** Agents traces project AI SDK and Think activity onto OTel GenAI attribute names (development-status conventions, no pinned revision; vendor keys under `cloudflare.agents.*`), keep message and tool payloads off unless `storeMessages`/`storeTools` are set, and record approval lifecycle segments as bounded `tool_approval` child spans that "never remain open while waiting for a human across invocations"; the docs list evals as a TODO.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/observability/genai/attributes.ts#L1-L30` (semconv where it exists, "Development status — tracked so spec churn stays an internal edit"; `cloudflare.agents.tool.approval.state`); `cloudflare/agents@fc7f59fb00e7:docs/agents/observability.md#L275-L310` (docs at pin: `invoke_agent`, `chat`, `execute_tool`, `tool_approval` spans; payload storage off by default; Workers' native tracing, no-op without it); `cloudflare/agents@fc7f59fb00e7:docs/agents/index.md#L164-L164` ("TODO: [Evals]").
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Export depends on Workers Observability and configured OTLP destinations (platform, docs-only); the semconv revision tracked was not identified, so alignment with A2's pinned `semantic-conventions-genai@547934afa90a` is unknown.
**Implication for the spec:** Heniochos `trace` should model a human wait as a ledger interval rendered as closed spans per invocation, never a span held open across suspension, and should keep content off by default.
**Outline delta:** EXTENDS T-stream (suspension-aware span model).

### F14 — Derivation: what in Cloudflare's runtime/harness split is portable off Cloudflare

**Claim:** The replay semantics (Tasks' `ReplayStep` behind a `TaskStepEngine` port), the single-timer Lifecycle queue, the harness hosting contract (storage + wake + idempotent submit) and the draft `AgentHarness` interface are portable designs; the code is not, because the stores call Durable Object `SqlStorage` and `setAlarm` directly, and facets, Worker Loader isolates, Containers and outbound interception are platform services.
**Status:** VERIFIED (by derivation over cited code)
**Evidence class:** derivation; inspected-code
**Evidence:** `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/engine-port.ts#L1-L40` (the step engine is a port; the state machine lives in `tasks.ts`; deps include a `TaskStore`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/tasks/store.ts#L90-L95` (store executes SQL through `this.#storage.sql.exec`); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/lifecycle/durable-object-lifecycle.ts#L809-L814` (`ctx.storage.setAlarm`); F5, F9–F12 for the platform services. Argument: a component is portable if its contract can be implemented over an ordinary SQL store plus one wake-up timer per store; `ReplayStep`, the job queue and the harness wake contract need only those, whereas facet isolation, isolate sandboxing, container snapshots and egress interception need a runtime that provides them (Heniochos would supply them through `sandbox` and `egress` backends).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T01:51:00Z
**Counter-evidence:** Durable Objects give single-threaded access per object, which the code relies on implicitly (for example the in-memory `#admitting` map in PiHarness, harness.ts L220-L221); a port to a multi-process host needs leases or fencing that Cloudflare gets from the platform.
**Implication for the spec:** Heniochos can re-derive Cloudflare's designs on any SQL store, but must add explicit single-writer leases (fencing tokens) where Cloudflare relies on the actor guarantee; a Cloudflare `engine-adapter` is optional, not foundational.
**Outline delta:** CONFIRMS OL-054 (runtime/harness seam is first-class) and EXTENDS Q-8 hypothesis (engine adapters are optional).

## 3. Vercel AI SDK dossier (`ai` v7, harness and sandbox specifications, WorkflowAgent)

### 3.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `vercel/ai@bc1a2e9879ce` (commit 2026-10-20T19:49:38Z) |
| Self-description | "A TypeScript/JavaScript SDK for building AI-powered applications with Large Language Models" (`vercel/ai@bc1a2e9879ce:AGENTS.md#L7-L7`, docs at pin) |
| Licence boundary | Forge reports `NOASSERTION`; the root `LICENSE` at pin is Apache-2.0 ("Copyright 2023 Vercel, Inc."), every audited `package.json` declares `Apache-2.0`, and the only other licence files are `packages/tui/LICENSE` (Apache-2.0) and a vendored `zod3-to-json-schema/LICENSE` under `provider-utils`. No source-available tree found |
| Layout | pnpm + Turborepo monorepo of 83 packages: `ai` (loop, tools, approvals, telemetry), `provider`/`provider-utils` (model spec V4, sandbox session type), about 40 provider packages, `mcp`, `otel`, `policy-opa`, `code-mode`, `tool-bash`, `harness` (HarnessV1 spec and `HarnessAgent`) with 11 adapters (`harness-acp`, `-claude-code`, `-cline`, `-codex`, `-cursor`, `-deepagents`, `-fx`, `-github-copilot`, `-grok-build`, `-opencode`, `-pi`), `sandbox-vercel`, `sandbox-just-bash`, `workflow` (`WorkflowAgent`), UI framework bindings, `devtools`, `tui` |
| Language and runtime | TypeScript; Node 22.13+/24/26 for development (`vercel/ai@bc1a2e9879ce:AGENTS.md#L44-L44`); edge runtime tests exist for core |
| Latest release vs pin | `ai@7.0.147`, `@ai-sdk/harness@1.0.158` and `@ai-sdk/workflow@2.0.79` are tagged on `bb40cf03c5b6` (2026-10-20T18:28:51Z), 3 commits behind the pin, and `git diff --stat ai@7.0.147 HEAD` over `packages/{ai,harness,workflow}/src` is empty, so cited lines in those packages are shipped. npm `latest` is 7.0.147; the v6 line continues separately as `ai-v6` 6.0.311 (`npm view ai dist-tags` at 2026-10-21T01:54:37Z). The brief's "AI SDK 6" is therefore one major behind; this audit reads v7 at the pin and does not examine the v6 branch |
| Built or run | No. Static reading only |

### 3.2 Slice table (Vercel AI SDK)

Minutes from WIP heartbeats (window 01:53:00–02:03:00Z, including about 1 minute of orientation, the search pass and citation re-reads), split by file-read count and rounded up. About 3 orientation reads (licence files, tags, dist-tags) are not assigned to a slice.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| loop | examined | `generateText`/`streamText` run a do-while step loop that continues only while every client tool call has a result or denial and no stop condition holds; `ToolLoopAgent` wraps it with a default `isStepCount(20)` that logs a warning when hit; tool calls in a step run concurrently unless `toolCallConcurrency` is set; no token or cost ceiling | `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L1533-L1541`, `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent.ts#L28-L38`, `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/default-stop-condition.ts#L8-L33` | `generateText` `isStepCount(1)`; agent `isStepCount(20)`; concurrency unlimited | kernel, budget · steal typed stop conditions and the "limit reached" warning; avoid step-count-only bounds | 1 · 4 |
| context/compaction | examined | No compaction in the core loop: `pruneMessages` removes reasoning or tool content by position, `prepareStep` can rewrite messages per step, `toolOrder` stabilises tool definitions for provider caching; harness sessions delegate compaction to the foreign runtime (`doCompact`) | `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/prune-messages.ts#L7-L30`, `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L115-L122`, `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-session.ts#L193-L203` | prune `reasoning: 'none'`, `toolCalls: []` | context · steal stable tool ordering; integrate harness compaction trigger | 1 · 3 |
| tools/ACI | examined | Tool input is parsed and schema-validated, then on `NoSuchToolError` or `InvalidToolInputError` an optional `repairToolCall` runs, failing with `ToolCallRepairError`; `@ai-sdk/tool-bash` truncates each output stream at 30,000 characters with a notice; MCP client prefers `2026-07-28` via `server/discover` and falls back to `initialize` | `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L59-L96`, `vercel/ai@bc1a2e9879ce:packages/tool-bash/src/bash-tool.ts#L24-L52`, `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/types.ts#L9-L17` | repair off; `protocolVersionDiscovery` true | tools, interop · steal validate → repair → typed failure; integrate MCP client behaviour as reference | 1 · 5 |
| permissions/sandbox | examined | Approval per tool (`toolApproval` / `needsApproval`) is stateless: the next call re-collects approvals from client-supplied history and re-validates schema, input identity and policy; HMAC signing is opt-in; `@ai-sdk/policy-opa` treats "no matching rule" as allow; sandbox is a two-tier interface whose `setNetworkPolicy` is optional and a no-op when absent | `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/validate-tool-approvals.ts#L21-L25`, `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-policy-tool-approvals.mdx#L54-L61`, `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L99-L107` | no approval; signature off; OPA default allow; network policy optional | authority, sandbox, egress · steal resume-time re-validation and request transformations; avoid unsigned approvals and silent no-op policy | 2 · 8 |
| persistence/events | examined | The core keeps no run store: the message array passed into each call is the record, and approvals are reconstructed from it; durability is delegated to Workflow through `WorkflowAgent` (model calls as steps) and, for hosted harnesses, to adapter lifecycle state (`resumeFrom` / `continueFrom`) | `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L721-L745`, `vercel/ai@bc1a2e9879ce:packages/workflow/src/do-stream-step.ts#L53-L60`, `vercel/ai@bc1a2e9879ce:architecture/harness-abstraction.md#L225-L241` | in-memory | ledger, effects · integrate Workflow as an engine; avoid client-held history as the only record | 1 · 7 |
| extension surface | examined | Lifecycle callbacks (`onStart`, `onStepStart`, `onToolExecutionStart`/`End`, `onStepEnd`, `onEnd`), `prepareCall` and `prepareStep` overrides, model middleware, registered telemetry integrations; `HarnessV1` signals optional features by the presence of optional methods, with no static capability object | `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent.ts#L116-L134`, `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1.ts#L14-L25`, `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L150-L165` | none | compose · steal per-call `prepareStep`; avoid capability-by-duck-typing for adapters | 1 · 4 |
| observability/eval hooks | examined | `registerTelemetry()` installs an integration; `@ai-sdk/otel` emits OTel GenAI spans (no revision pinned) or legacy `ai.*` spans; inputs and outputs are recorded by default; usage carries input/output tokens with cache-read and cache-write detail; no eval or scorer surface found in the packages read | `vercel/ai@bc1a2e9879ce:packages/otel/README.md#L64-L70`, `vercel/ai@bc1a2e9879ce:packages/ai/src/telemetry/telemetry-options.ts#L28-L48`, `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L1545-L1554` | telemetry on once registered; `recordInputs`/`recordOutputs` true | trace · integrate as a telemetry source; avoid content-on default | 1 · 3 |
| multi-agent | examined | Subagents are agents called from a tool's `execute`; each invocation starts with a fresh context; approval flows are unavailable inside subagents; only the abort signal propagates | `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-subagents.mdx#L8-L16`, `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-subagents.mdx#L333-L345` | none | subagents · steal context isolation; avoid no-approval children and unpropagated budgets | 1 · 2 |
| protocols | examined | MCP client: `LATEST_PROTOCOL_VERSION` `2026-07-28`, legacy `2025-11-25` and three older revisions; `server/discover` probe then `initialize` fallback; ACP **client** role through `@ai-sdk/harness-acp` (`@agentclientprotocol/sdk` 1.7.0, protocol v1, version validated after `initialize`); no A2A or AG-UI package | `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/mcp-client.ts#L249-L259`, `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/mcp-client.ts#L675-L692`, `vercel/ai@bc1a2e9879ce:packages/harness-acp/src/v1/bridge/index.ts#L590-L611` | discovery on | interop, hosting · integrate MCP and ACP client behaviour | 1 · 5 |

Orientation: about 1 minute (layout, licence files, tags, npm dist-tags), within the 30-minute cap.

### 3.3 Findings (Vercel AI SDK)

Read window for all §3 findings (Q-30): 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z (WIP heartbeats).

### F15 — AI SDK v7: a client-continuable step loop with typed stop conditions and default step caps, but no token or cost ceiling

**Claim:** At the pin the current major is `ai` 7 (not 6); its step loop continues only while every client tool call has an output or a denial and no stop condition is met, `generateText` defaults to one step and `ToolLoopAgent` to 20 (logging a warning when the default cap ends the loop), the loop also stops when a tool needs approval or has no `execute`, tool calls within a step run concurrently by default, and no built-in condition bounds tokens or cost.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L1533-L1541` (loop condition); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L249-L263` (`stopWhen = isStepCount(1)`, `toolCallConcurrency`); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent.ts#L28-L38` (exit conditions incl. approval and missing `execute`); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent.ts#L130-L134` (`createDefaultStopCondition(20)`); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/default-stop-condition.ts#L8-L33` (warning text); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L124-L130` (concurrency default "all tool calls execute concurrently").
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** Stop conditions are arbitrary predicates over `steps`, so an application can write a token or cost condition; the OPA docs list "cost and usage" rules as an option (`vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-policy-tool-approvals.mdx#L18-L25`). None ships as a default.
**Implication for the spec:** Heniochos's `kernel` should accept AI SDK-style stop predicates but enforce the run's budget envelope as an invariant outside them; an AI SDK loop hosted as a participant needs the turn-boundary budget adapter proposed by P6 (REQ-POS-600).
**Outline delta:** CORRECTS the brief/starting-sources framing "AI SDK 6" (v7 is current; v6 is a maintenance line) and CONFIRMS FND-P6-008 (step-only bounds).

### F16 — AI SDK approvals are stateless: reconstructed from client-supplied history and re-validated on resume, with HMAC signing opt-in

**Claim:** On each call the AI SDK collects `tool-approval-response` parts from the incoming messages, re-validates every approved call (optional HMAC signature over approval id, tool-call id, tool name and input digest; schema validation; a check that re-validation does not change the approved input; and the current approval policy), executes the approved ones before the first model step, and treats policy-denied ones as denials; without `experimental_toolApprovalSecret`, nothing authenticates that the server issued the approval request.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L721-L760` (collect, `validateApprovedToolApprovals`, execute before the loop); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/validate-tool-approvals.ts#L21-L25` ("Re-validates approved tool approvals reconstructed from client-supplied message history"); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/validate-tool-approvals.ts#L68-L93` (signature checked only `if (toolApprovalSecret != null)`); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/validate-tool-approvals.ts#L120-L130` ("Revalidation must never change the operation that was approved"); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/validate-tool-approvals.ts#L149-L169` (policy re-evaluated); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/tool-approval-signature.ts#L24-L40` (versioned, injective payload `ai-sdk-tool-approval-v1`); `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-policy-tool-approvals.mdx#L54-L61` (OPA: `allow`/`deny`/`requires-approval`; no matching rule → `not-applicable`, treated as allow).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** The signature option is named `experimental_` and documented as the protection against "client-forged approvals" (`vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L155-L160`), so the risk is acknowledged; schema and policy re-validation still run without it.
**Implication for the spec:** Heniochos should keep approval decisions server-side in the ledger (no client-held authority), but steal the resume-time checks: re-evaluate policy, re-validate the input, refuse any change to the approved operation, and bind each approval to a canonical digest of the call. A policy engine must default to deny when no rule matches.
**Outline delta:** EXTENDS OL-054 (approval authority) and CONFIRMS P6 REQ-POS-603 (fingerprint-bound approvals re-evaluated on resume).

### F17 — The AI SDK core has no compaction: context management is helpers plus per-step overrides, and harnesses delegate compaction to the foreign runtime

**Claim:** The core loop does not compact; applications use `pruneMessages` (positional removal of reasoning and tool content), `prepareStep` to rewrite messages per step, and `toolOrder` to keep tool definitions in a stable, cache-friendly order, while `HarnessV1Session.doCompact()` is only a trigger whose algorithm belongs to the hosted runtime and which may throw `HarnessCapabilityUnsupportedError`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/prune-messages.ts#L7-L30` (options and defaults); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L115-L122` (`toolOrder` "can improve provider-side caching"); `vercel/ai@bc1a2e9879ce:packages/ai/src/agent/tool-loop-agent-settings.ts#L161-L165` (`prepareStep`); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-session.ts#L193-L203` ("The runtime owns the compaction — the harness neither implements nor schedules it").
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** A `06-memory.mdx` docs page exists and was not read; it may describe memory patterns but the code read shows no compaction in `generate-text`.
**Implication for the spec:** For hosted participants Heniochos `context` cannot own compaction; it must observe it (a `compaction` stream part becomes a `reported` ledger event) and expose a trigger. For native runs it owns compaction as in F7.
**Outline delta:** EXTENDS H-stream (compaction is participant-owned for hosted harnesses).

### F18 — AI SDK tools: validate, then repair, then typed failure; bounded bash output; MCP client on the pinned revision with discovery fallback

**Claim:** Tool calls are parsed and validated against the tool's schema; only `NoSuchToolError` and `InvalidToolInputError` trigger the optional `repairToolCall` callback (given the JSON schema, instructions, messages and the error), whose failure raises `ToolCallRepairError`; the provider-independent bash tool truncates each output stream at 30,000 characters with an explicit notice; `@ai-sdk/mcp` declares `2026-07-28` as latest, probes with `server/discover`, and falls back to the legacy `initialize` handshake.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L59-L96`; `vercel/ai@bc1a2e9879ce:packages/tool-bash/src/bash-tool.ts#L24-L52`; `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/types.ts#L9-L17` (`LATEST_PROTOCOL_VERSION = '2026-07-28'`, `LATEST_LEGACY_PROTOCOL_VERSION = '2025-11-25'`, plus `2025-06-18`, `2025-03-26`, `2024-11-05`); `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/mcp-client.ts#L249-L259` (`protocolVersionDiscovery` default true); `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/mcp-client.ts#L675-L692` (discovery attempt; modern-protocol errors rethrown).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** A2's standards row records the official TypeScript MCP SDK 1.32.1 as not yet supporting `2026-07-28`; `@ai-sdk/mcp` is an independent client, so Heniochos gains a second TypeScript reference that does. The fallback path's behaviour with `2024-10-07` servers (absent from the list) was not checked.
**Implication for the spec:** Heniochos `tools` should adopt the validate → repair → typed-failure pipeline with the repair input fixed (schema, error, messages), and its MCP client should follow the same negotiation (prefer `2026-07-28` via `server/discover`, fall back to `2025-11-25` `initialize`, typed refusal otherwise), recording the negotiated revision in the ledger.
**Outline delta:** CONFIRMS A2 MCP negotiation rule; EXTENDS K3 (second reference client).

### F19 — AI SDK sandbox contract: a basic file-and-process session and a network session with ports, policy, request transformations and `restricted()`, where network policy is optional and silently absent

**Claim:** `Experimental_SandboxSession` covers files and processes only; `HarnessV1NetworkSandboxSession` adds identity, ports, lifecycle, `setNetworkPolicy` (`allow-all`, `deny-all`, or custom host/CIDR allow-lists with a CIDR deny-list that wins), request transformations for credential injection outside the sandbox, and `restricted()` to hand tools only the basic surface; `setNetworkPolicy` is optional and "a missing implementation is a no-op".
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:architecture/sandbox-abstraction.md#L16-L50` (docs at pin: layers; `restricted()` "crucial for passing the sandbox to tool execution functions"); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L99-L107` (optional, no-op when missing); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-network-sandbox-session.ts#L155-L185` (policy union; deny-only custom rejected at compile time).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** The sandbox implementations (`sandbox-vercel`, `sandbox-just-bash`) were not read, so which backends enforce policy is unverified; the hosted Vercel Sandbox is docs-only.
**Implication for the spec:** Heniochos `sandbox` should split the same way (a minimal `ExecHandle` for tools and a richer lifecycle/network handle for hosts, with a narrowing method), but a policy setter that the backend cannot enforce must fail with a typed refusal and be declared in the backend's capability set (P6 REQ-POS-604), never be a silent no-op.
**Outline delta:** EXTENDS OL-040 (declared vs enforced network policy; same gap as F5).

### F20 — AI SDK `HarnessV1`: a vendor-neutral spec and 11 adapters for hosting foreign coding-agent harnesses on a caller-owned sandbox

**Claim:** `HarnessV1` defines a hosted-harness adapter (`harnessId`, built-in tools, optional bootstrap recipe, lifecycle-state schema, `doStart`) and `HarnessV1Session` (prompt turns with a bidirectional control handle for tool results, approvals and mid-turn user messages; continued turns; compaction trigger; suspend, detach, stop, destroy; optional history read with an opaque cursor); adapters run host-side against the supplied sandbox or, when the runtime needs local state, as a bridge inside it, never own the sandbox lifecycle, must keep model credentials out of the sandbox via request transformations, and distinguish resuming a session from continuing an interrupted turn.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:architecture/harness-abstraction.md#L44-L66` (docs at pin: adapter must operate on the provided sandbox; translation boundary); `vercel/ai@bc1a2e9879ce:architecture/harness-abstraction.md#L106-L142` (host-driven preferred; bridge-backed when required); `vercel/ai@bc1a2e9879ce:architecture/harness-abstraction.md#L201-L223` ("Model and provider credentials must not enter the sandbox"; brokering; forwarding fallback warns); `vercel/ai@bc1a2e9879ce:architecture/harness-abstraction.md#L225-L241` (resume vs continue; `doSuspendTurn` returns `continueFrom`); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1.ts#L14-L25` (no static capability object); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-prompt-control.ts#L12-L47` (`submitToolResult`, `submitToolApproval`, `submitUserMessage`, `done`); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-permission-mode.ts#L1-L11` (`allow-reads` / `allow-edits` / `allow-all` for built-in tools only); `vercel/ai@bc1a2e9879ce:packages/harness/src/v1/harness-v1-stream-part.ts#L62-L80` (runtime-executed built-ins flagged `providerExecuted`; `finish-step` emitted when the runtime waits on host input).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** The package is labelled experimental (`vercel/ai@bc1a2e9879ce:packages/harness/README.md#L1-L5`); individual adapters (Claude Code, Codex, Pi, OpenCode) were not read, so per-adapter fidelity (which approvals, which history) is unverified. Built-in tool approvals depend on each adapter's `supportsBuiltinToolApprovals` (harness-v1.ts L46-L53).
**Implication for the spec:** `HarnessV1` is the closest public analogue to Heniochos's hosted `Participant`: H1 should either implement a `HarnessV1` compatibility shim or adopt its session/turn/control vocabulary, and should copy the credential rule, the sandbox-ownership rule and the resume/continue distinction. Heniochos should add what `HarnessV1` lacks: declared capabilities, approvals routed to `DecisionPoint` rather than an in-process callback, and participant events persisted to the ledger.
**Outline delta:** CONFIRMS OL-054 and A3 F4; EXTENDS H1/OL-033 with an existing open spec to integrate.

### F21 — AI SDK drives ACP agents as a client inside the sandbox and validates the negotiated protocol version

**Claim:** `@ai-sdk/harness-acp` hosts any npm-installed ACP v1 agent: a bridge inside the sandbox speaks ACP to it (via `@agentclientprotocol/sdk` 1.7.0) and WebSocket to the host, sends `initialize` with the SDK's `PROTOCOL_VERSION`, and validates the agent's answer before authenticating and starting a session.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/harness-acp/README.md#L1-L7` (docs at pin: "Agent Client Protocol version 1 implementation"; bridge in the sandbox over a WebSocket); `vercel/ai@bc1a2e9879ce:packages/harness-acp/package.json#L47-L47` (`@agentclientprotocol/sdk` 1.7.0); `vercel/ai@bc1a2e9879ce:packages/harness-acp/src/v1/bridge/index.ts#L590-L611` (`initialize`, `validateACPProtocolVersion`).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** A2 pins ACP v1 at `schema-v1.26.0` and records SDK 2.0.0 shipping both v1 and v2; this adapter pins 1.7.0, so v2 is not negotiated. Behaviour on a version mismatch (typed error text) was not read.
**Implication for the spec:** Heniochos `hosting` should treat ACP as the generic participant protocol of last resort (as AI SDK does), with the A2 negotiation rule (prefer v1, accept v2 only behind a flag) and the negotiated version recorded in the ledger.
**Outline delta:** CONFIRMS A3 F4 (ACP as a hosting interface).

### F22 — AI SDK observability: pluggable telemetry with OTel GenAI spans, but inputs and outputs recorded by default and no eval surface

**Claim:** Telemetry is enabled for every call once an integration is registered with `registerTelemetry()`; `@ai-sdk/otel`'s `OpenTelemetry` integration emits OTel GenAI spans (no revision pinned) and `LegacyOpenTelemetry` the older `ai.*` shape; `recordInputs` and `recordOutputs` default to true; usage includes cache-read and cache-write token detail; no scorer or eval entry point was found.
**Status:** VERIFIED (eval absence: PARTIALLY VERIFIED, packages read only)
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/telemetry/telemetry-options.ts#L28-L48` (defaults); `vercel/ai@bc1a2e9879ce:packages/otel/README.md#L25-L35` (docs at pin: `registerTelemetry(new OpenTelemetry())`); `vercel/ai@bc1a2e9879ce:packages/otel/README.md#L64-L70` (GenAI semconv link, unversioned); `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/generate-text.ts#L1545-L1554` (usage with `cacheReadTokens`, `cacheWriteTokens`).
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** `packages/devtools` exists and was not read; it may offer local inspection. No cost field was seen in usage.
**Implication for the spec:** Heniochos `trace` should ingest AI SDK telemetry (an integration that writes ledger events) rather than parse spans, and should default content recording off; cost must be derived by Heniochos from usage and a price table.
**Outline delta:** EXTENDS T-stream (AI SDK as a telemetry source with opposite content default to Cloudflare, F13).

### F23 — AI SDK subagents are tools that call agents: isolated context, no approvals, no budget propagation

**Claim:** A subagent is an agent invoked from a tool's `execute`; each invocation starts with a fresh context window (history only if passed explicitly), subagent tools cannot use approval flows, and only the abort signal is passed down.
**Status:** VERIFIED (docs at pin)
**Evidence class:** official-docs
**Evidence:** `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-subagents.mdx#L8-L16`; `vercel/ai@bc1a2e9879ce:content/docs/03-agents/06-subagents.mdx#L333-L345` ("Subagent tools cannot use approval flows"; "Each subagent invocation starts with a fresh context window").
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** The no-approval rule is documented, not traced in code; it follows from the parent tool's `execute` running the child to completion (an approval in the child would end the child's loop with nothing to resume).
**Implication for the spec:** Heniochos `subagents` must let a child's approval request surface through the parent run to `DecisionPoint` (the child suspends, the parent's effect stays pending), and must propagate a budget envelope — both absent here.
**Outline delta:** EXTENDS landscape orchestration pillar.

### F24 — WorkflowAgent: model calls are durable steps, tools are durable only if marked `'use step'`, and approvals span two workflow runs carried by signed message history

**Claim:** `WorkflowAgent` runs the AI SDK loop inside a workflow function: each model call is a `'use step'` function, tool `execute` functions become durable steps only if the application marks them `'use step'` (otherwise they run in memory), and when a tool needs approval the agent writes signed `tool-approval-request` parts and returns with status `completed`; a later, separate workflow run receives the messages with the approval response, verifies the signature in a step (reading the secret from an environment variable name, never serialising it) and only then runs the tool step. In-run suspension is achieved by a tool that waits on a workflow hook, which preserves completed model and tool steps across the resume.
**Status:** VERIFIED (tests); the docs sentence "The workflow suspends until the user approves or denies" is CORRECTED by the tests for the approval path
**Evidence class:** inspected-code; official-docs
**Evidence:**
- Steps: `vercel/ai@bc1a2e9879ce:packages/workflow/src/do-stream-step.ts#L53-L60` (`doStreamStep` is `'use step'`); `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent.ts#L3649-L3686` (tools are called as given; comment on `'use step'` execute functions); `vercel/ai@bc1a2e9879ce:content/docs/03-agents/07-workflow-agent.mdx#L287-L319` (docs at pin: "Tools without `'use step'` still work but run as regular in-memory functions without durability guarantees"; step retries "default: 3 attempts").
- Approval ends the run: `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent.ts#L2950-L2978` (write approval requests, `outcome: { status: 'completed' }`); `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent.ts#L602-L615` (secret passed as an environment-variable reference only).
- Tests: `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent-approval.integration.test.ts#L25-L43`, `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent-approval.integration.test.ts#L64-L97` (issue run returns a signed request; the resume is a second `start(...)` with the messages; secret absent from step records); `vercel/ai@bc1a2e9879ce:packages/workflow/src/workflow-agent-approval.integration.test.ts#L100-L125` (hook tool: `resumeHook` continues the same run, earlier `doGenerateStep` and tool steps are identical after resume).
- Docs claim: `vercel/ai@bc1a2e9879ce:content/docs/03-agents/07-workflow-agent.mdx#L321-L355`.
**Retrieved:** 2026-10-21T01:54:37Z–2026-10-21T02:02:30Z
**Counter-evidence:** An application can make the approval wait inside one run by building it as a hook tool (the second test), so "survives suspension" is achievable; it is not what `needsApproval` does by default. The docs claim may describe the end-to-end user experience (the conversation resumes hours later), not one run.
**Implication for the spec:** Heniochos `effects` should make every tool effect durable by default (opt-out, not opt-in), keep a pending approval inside the same run as a suspended effect resolved by `DecisionPoint`, and treat client-carried history as untrusted input that is re-validated, never as the record.
**Outline delta:** EXTENDS OL-009 (durable tool steps should be the default) and OL-054.

## 4. Vercel Workflow dossier (Workflow SDK / DevKit)

### 4.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `vercel/workflow@d9bcbf62d39a` (commit 2026-10-20T20:29:41Z) |
| Self-description | "a durable functions framework for JavaScript/TypeScript … The runtime persists progress as an event log and deterministically replays code to reconstruct state after cold starts, failures, or scale events" (`vercel/workflow@d9bcbf62d39a:AGENTS.md#L9-L9`, docs at pin) |
| Licence boundary | Apache-2.0 (`LICENSE.md` at pin; root and audited `package.json` files declare `Apache-2.0`). The production backend `@workflow/world-vercel` talks to a hosted Vercel service: its server side is docs-only |
| Layout | pnpm + Turborepo monorepo with a Rust SWC plugin: `core` (runtime, VM, step executor, hooks, sleep, encryption, telemetry), `world` (World interface: `Storage` + `Queue` + `Streamer`, event schemas, spec versions), `world-local` (filesystem), `world-postgres` (Drizzle schema, Graphile Worker), `world-vercel`, `world-sim`, `world-testing`, `swc-plugin-workflow` (splits `"use workflow"` / `"use step"` bundles), framework integrations (`next`, `nitro`, `vite`, `nuxt`, `sveltekit`, `astro`, `nest`, `rollup`), `cli`, `web` (dashboard), `ai` (`@workflow/ai`, deprecated `DurableAgent`) |
| Language and runtime | TypeScript on Node.js (workflow code in `node:vm`); Rust for the compiler plugin |
| Latest release vs pin | `workflow@5.2.3` and `@workflow/core@5.2.3` are tagged on the pin commit itself (`git rev-list -n1 workflow@5.2.3` = `d9bcbf62d39a`, tagged after A2's probe recorded 5.2.2), so every cited line is shipped |
| Built or run | No. Static reading only |

### 4.2 Slice table (Vercel Workflow)

Minutes from WIP heartbeats (window 02:02:30–02:09:00Z, including about 1 minute of orientation and the search pass), split by file-read count and rounded up. Workflow is a durable-function engine, not an agent harness: the agent loop that runs on it is `WorkflowAgent` in `vercel/ai` (F24), so two harness-only slices do not apply.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes · reads |
|---|---|---|---|---|---|---|
| loop | examined | The runtime re-runs the workflow function on each invocation; each `step`/`sleep`/hook call subscribes to the event log by correlation id, and reaching the end of the log suspends the workflow; terminal run events end replay; step attempts are capped at `maxRetries + 1` (default 3 retries) | `vercel/workflow@d9bcbf62d39a:packages/core/src/step.ts#L56-L65`, `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L548-L566`, `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L74-L74` | `DEFAULT_STEP_MAX_RETRIES` 3 | effects, kernel · steal suspend-at-log-end | 1 · 3 |
| context/compaction | n/a(durable-function engine with no model context; WorkflowAgent's context handling is the AI SDK's, §3 F17) | — | — | — | — | 0 · 0 |
| tools/ACI | n/a(no tool registry or model-facing tool contract; steps are effects and are recorded under persistence/events; WorkflowAgent tools are in §3 F24) | — | — | — | — | 0 · 0 |
| permissions/sandbox | examined | The workflow VM is a determinism sandbox (seeded `Math.random` and `crypto`, frozen `Date`), not a security boundary; steps run with full Node.js; payloads can be AES-256-GCM encrypted with a per-run key from the World; webhook tokens are "not a security contract"; no authority or approval model of its own | `vercel/workflow@d9bcbf62d39a:packages/core/src/vm/index.ts#L46-L83`, `vercel/workflow@d9bcbf62d39a:packages/core/src/encryption.ts#L1-L12`, `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L111-L125` | encryption only if the World supplies a key | authority, sandbox · avoid treating a determinism VM as isolation; steal per-run payload keys | 1 · 3 |
| persistence/events | examined | Append-only per-run event log (19 types) with runs, steps, hooks and waits as materialised views; Postgres `workflow_events` keyed `(run_id, event_id)` with CBOR payloads and a per-event `spec_version`; local world stages files and promotes them with an atomic hard link; duplicate events are classified and skipped; spec versions 1–8 with a typed "requires newer World" refusal | `vercel/workflow@d9bcbf62d39a:packages/world/src/events.ts#L18-L48`, `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L170-L184`, `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L168-L200` | sealed log on (spec 7+) | ledger, effects · steal event classes, slots, spec-version accept rule | 2 · 8 |
| extension surface | examined | The `World` interface (Storage + Queue + Streamer + declared `WorldCapabilities`) is the pluggable backend; compiler plugin and framework builders split bundles; serde for custom types | `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L573-L600`, `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L738-L750`, `vercel/workflow@d9bcbf62d39a:AGENTS.md#L27-L34` | world-local in development | engine-adapters · integrate via a World or as an engine adapter; steal declared capabilities | 1 · 3 |
| observability/eval hooks | examined | Optional `@opentelemetry/api` peer; own `workflow.*` attribute conventions (not GenAI) and a step-duration histogram; dashboard and CLI inspect over the World; no eval surface | `vercel/workflow@d9bcbf62d39a:packages/core/src/telemetry/semantic-conventions.ts#L1-L25`, `vercel/workflow@d9bcbf62d39a:packages/core/src/telemetry.ts#L168-L180`, `vercel/workflow@d9bcbf62d39a:packages/core/src/telemetry.ts#L201-L201` | OTel only if the peer is installed | trace · integrate step spans under GenAI spans | 1 · 3 |
| multi-agent | examined | Child workflows are separate runs started with `start()` and joined by a completion hook; runs carry a lineage root (`rootRunId`); no budget propagation | `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/cookbook/advanced/child-workflows.mdx#L5-L5`, `vercel/workflow@d9bcbf62d39a:packages/world/src/queue.ts#L276-L288` | none | workflows, subagents · steal lineage root; avoid hook-handshake boilerplate | 1 · 2 |
| protocols | examined | HTTP webhooks (`createWebhook` URL; generated tokens), CBOR queue transport from spec 3; no MCP, ACP, A2A or AG-UI | `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L97-L109`, `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L24-L34` | none | scheduler, server · integrate webhooks as event triggers | 1 · 2 |

Orientation: about 1 minute (layout, licence, tags), within the 30-minute cap.

### 4.3 Findings (Vercel Workflow)

Read window for all §4 findings (Q-30): 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z (WIP heartbeats), except the website fetch stamped separately.

### F25 — Workflow journal: an append-only per-run event log of 19 event types, with entities as materialised views and slot-numbered event ids

**Claim:** All workflow state changes go through `events.create()` on an append-only log whose types cover runs (`run_created`, `run_started`, `run_completed`, `run_failed`, `run_cancelled`), attributes (`attr_set`), steps (`step_created`, `step_started`, `step_retrying`, `step_completed`, `step_failed`), hooks (`hook_created`, `hook_received`, `hook_disposed`, `hook_conflict`), waits (`wait_created`, `wait_completed`) and a backend-only `noop` filler; runs, steps, hooks and waits are read-only materialised views; Postgres stores events keyed by `(run_id, event_id)` with CBOR payloads and a per-event `spec_version`, and the local world promotes staged event files into `events/` with an atomic hard link.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/world/src/events.ts#L18-L48`; `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L170-L184` ("Workflow storage models an append-only event log … entities can't be modified directly"); `vercel/workflow@d9bcbf62d39a:packages/world-postgres/src/drizzle/schema.ts#L168-L200`; `vercel/workflow@d9bcbf62d39a:packages/world-local/src/storage/events-storage.ts#L3345-L3362` (stage, re-check terminal marker, promote by hard link; "exactly one wins"); `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/how-it-works/event-sourcing.mdx#L18-L35` (docs at pin).
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z
**Counter-evidence:** The hosted `world-vercel` backend's storage is docs-only; its guarantees were not read.
**Implication for the spec:** Heniochos's `ledger` should be an append-only, per-run, position-numbered event log with typed event kinds for run, effect (step), wait (timer) and hook (external signal) lifecycles, and every other view (run state, effect table, transcript) should be a projection.
**Outline delta:** CONFIRMS OL-009 and the A3 Run plane (ledger as system of record).

### F26 — Workflow replay: deterministic re-execution in `node:vm` with a run-seeded PRNG and frozen clock, correlation ids drawn from that PRNG, suspension at the end of the log, and typed divergence

**Claim:** Workflow code runs in a `node:vm` context whose `Math.random` and `crypto` are seeded per run and whose `Date` returns a fixed timestamp advanced by the runtime; every step, wait, hook and attribute takes a correlation id `<kind>_<ulid>` drawn from that seeded generator, and its consumer resolves from the event with that id; when the log is exhausted the workflow suspends; an event for the same id but a different step name raises `ReplayDivergenceError`; the token generator is frozen byte-for-byte because its draw count is "part of the replay contract".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/core/src/vm/index.ts#L46-L83` (seeded `Math.random`, fixed-timestamp `Date`, `Date.now`); `vercel/workflow@d9bcbf62d39a:packages/core/src/vm/index.ts#L205-L211` (`updateTimestamp`); `vercel/workflow@d9bcbf62d39a:packages/core/src/step.ts#L16-L35` (`correlationId = step_${ctx.generateUlid()}`); `vercel/workflow@d9bcbf62d39a:packages/core/src/step.ts#L56-L65` (end of events → `scheduleWorkflowSuspension`); `vercel/workflow@d9bcbf62d39a:packages/core/src/step.ts#L83-L98` (step-name mismatch → `ReplayDivergenceError`); `vercel/workflow@d9bcbf62d39a:packages/core/src/replay-divergence.ts#L5-L14` (one ULID draw per entity, prefixed by kind); `vercel/workflow@d9bcbf62d39a:packages/core/src/seeded-nanoid.ts#L1-L13` ("Do not change it").
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z
**Counter-evidence:** Matching by draw order means any change in the order of durable calls between deployments diverges a running run; Workflow mitigates by pinning runs to a deployment (`deploymentId` in `RunDispatchContextSchema`, `vercel/workflow@d9bcbf62d39a:packages/world/src/queue.ts#L276-L288`) rather than by named steps. Cloudflare Tasks instead match by explicit step names (F2).
**Implication for the spec:** Heniochos should match journal entries by explicit, stable effect names (Cloudflare's choice) rather than by call order, and record the code version a run started on so a resume on different code is a typed refusal or an explicit migration, not a silent divergence.
**Outline delta:** EXTENDS OL-009 — replay keying (by name vs by order) is a design decision the spec must make explicitly.

### F27 — Workflow steps are at-least-once with bounded retries, typed fatal and retryable errors, and conflict-refusing terminal writes

**Claim:** A step attempt that throws `FatalError` fails the step; any other error writes `step_retrying` (with `retryAfter` for `RetryableError`) and retries until attempts exceed `maxRetries + 1` (default `maxRetries` 3), checked against an authoritative attempt count because timeouts can kill an attempt silently; the World refuses a second terminal event for a step (`EntityConflictError`), which the executor treats as "already finished".
**Status:** VERIFIED (code); PARTIALLY VERIFIED for docs wording
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L74-L74`; `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L548-L566` (authoritative-attempt guard); `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L594-L606` (conflict → `skipped`); `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L1348-L1361` (error category fatal / retryable / transient); `vercel/workflow@d9bcbf62d39a:packages/core/src/runtime/step-executor.ts#L1503-L1541` (`step_retrying` with `retryAfter`). Website (fetched 2026-10-21T02:04:54Z): "Failed tool calls are automatically retried (up to 3 times by default)". AI SDK docs at pin say "default: 3 attempts" (`vercel/ai@bc1a2e9879ce:content/docs/03-agents/07-workflow-agent.mdx#L289-L293`), which understates the code's up to 4 attempts.
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z; website 2026-10-21T02:04:54Z
**Counter-evidence:** No step-level idempotency key is handed to user code in the paths read (the step's correlation id is internal); external deduplication is the application's job, unlike Cloudflare's `idempotencyKey` argument (F2).
**Implication for the spec:** Heniochos `effects` should state the delivery guarantee (at-least-once), give each effect attempt a stable idempotency key to pass to external systems, classify errors as fatal / retryable-with-delay / transient, and enforce the attempt cap from a durable attempt count rather than from in-process error handling.
**Outline delta:** EXTENDS OL-009 (attempt accounting must be durable).

### F28 — Workflow timers and HITL: `sleep()` is a pair of wait events; hooks with deterministic tokens suspend a run until `resumeHook()`, with per-call idempotency keys

**Claim:** `sleep()` uses timer events in the log (`wait_created` / `wait_completed`); `createHook({ token })` registers a token only when the workflow suspends, detects token conflicts (`hook_conflict`), and is resumed from outside by `resumeHook(token, payload)`, whose queue message carries a `resumeId` minted once per call so repeated deliveries converge on one `hook_received`; webhooks get generated tokens that the docs warn are "not a security contract"; a terminal run's hooks can no longer be resumed.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/core/src/sleep.ts#L1-L14` ("uses timer events in the event log"); `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L28-L57` (registration on suspension; `getConflict()`); `vercel/workflow@d9bcbf62d39a:packages/core/src/create-hook.ts#L111-L125` (deterministic tokens for `createHook`/`resumeHook`; generated tokens for webhooks; authenticate requests); `vercel/workflow@d9bcbf62d39a:packages/world/src/queue.ts#L291-L300` (`resumeId` "Stable idempotency key minted once per `resumeHook()` call"); `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L179-L183` (hooks of terminal runs cannot be resumed).
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z
**Counter-evidence:** Approval semantics (who may resume, what payload counts as approval) are entirely the application's; the engine provides the suspension, not an authority model. `WorkflowAgent`'s default approval path does not use hooks at all (F24).
**Implication for the spec:** Heniochos `scheduler` should model timers and external signals as durable wait entities in the ledger with idempotent resume keys; an approval is a signal whose resolution is gated by `DecisionPoint` (authenticated principal, policy), which Workflow leaves to the application.
**Outline delta:** EXTENDS OL-009 (HITL as a first-class durable wait).

### F29 — Workflow versions its event model with branded spec versions 1–8 and refuses runs written by a newer World

**Claim:** Each run is stamped with a spec version (1 legacy; 2 event sourcing; 3 CBOR queue transport; 4 attributes; 5 compression; 6 slot-numbered event ids; 7 sealed log with `noop` fillers; 8 hook force-claim), the current and maximum supported version is 8, version checks are `>=`, and `requiresNewerWorld()` rejects a run stamped above the reader's maximum instead of failing on individual payloads.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L16-L34`; `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L36-L53` (slot identity is now mandatory); `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L116-L123` (`SPEC_VERSION_CURRENT`; existing runs keep their stamped version); `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L188-L189` (`SPEC_VERSION_MAX_SUPPORTED`); `vercel/workflow@d9bcbf62d39a:packages/world/src/spec-version.ts#L250-L260` (`requiresNewerWorld`).
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z
**Counter-evidence:** none found after reading `spec-version.ts`; migration of old runs to new versions was not examined.
**Implication for the spec:** Heniochos ledger events should carry a schema version stamped per run, readers should declare a maximum supported version and refuse newer runs with a typed error, and capability-only bumps should be distinguished from format changes (P6 REQ-POS-606 already requires versioned schemas with accept-lists).
**Outline delta:** CONFIRMS REQ-POS-606 direction; EXTENDS R1 (per-run version stamping).

### F30 — Workflow's replay is exposed to concurrent invocations of one run; serialised replays are opt-in and the maintainers' own harness reproduces corrupted logs

**Claim:** Concurrent invocations of one run replay the same log and can commit duplicate creation events from a stale prefix, which the runtime tolerates by classifying and skipping inert duplicates; the World capability for request/response invocation requires at most one active runner per run, per-run serialised replays exist only behind `WORKFLOW_SEQUENTIAL_REPLAYS` on the Vercel world, and the repository's race harness reports `CORRUPTED_EVENT_LOG` in 8 of 18 `step-storm` attempts against world-postgres on `main`.
**Status:** VERIFIED (in-repo docs and code); the failure rate is the maintainers' report, not measured here
**Evidence class:** official-docs; inspected-code
**Evidence:** `vercel/workflow@d9bcbf62d39a:docs/content/docs/v5/how-it-works/event-sourcing.mdx#L240-L246` (docs at pin: duplicates "committed but inert"; recovery budget then `CORRUPTED_EVENT_LOG`); `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L573-L582` ("Requires at most one active workflow runner per runId"); `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L593-L600` (`maxConcurrency` support for `WORKFLOW_SEQUENTIAL_REPLAYS`); `vercel/workflow@d9bcbf62d39a:AGENTS.md#L193-L199` and `vercel/workflow@d9bcbf62d39a:AGENTS.md#L262-L271` (docs at pin: harness results; "neither World has world-vercel's per-run replay serialization, which is itself opt-in").
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z
**Counter-evidence:** The same section says `hook-storm` and `hook-sleep` stayed clean and that the CI Vercel lane is the gate; the harness is deliberately adversarial (concurrent storms), and the maintainers treat it as a regression signal while a fix is in flight.
**Implication for the spec:** Heniochos must make single-writer-per-run an enforced invariant of the `ledger` (lease or fencing token checked on every append, as Cloudflare's generation fence does in F2), not an operational recommendation; R1/R3 should include a concurrent-resume storm in their conformance tests.
**Outline delta:** EXTENDS OL-009 with a correctness obligation (single writer per run) and a test obligation for R3.

### F31 — Workflow integration points: a pluggable `World` with declared capabilities, a deprecated `DurableAgent`, and the AI-agent story delegated to `@ai-sdk/workflow`

**Claim:** The `World` interface (Storage, Queue and Streamer, plus declared `WorldCapabilities` such as `invoke`, hook retention and `maxConcurrency` support) makes the engine portable across a filesystem world, a Postgres world and the hosted Vercel world; `@workflow/ai`'s `DurableAgent` is deprecated in favour of `WorkflowAgent` from `@ai-sdk/workflow`; telemetry uses its own `workflow.*` attributes with an optional OpenTelemetry peer.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs
**Evidence:** `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L738-L750` (`World extends Queue, Streamer, Storage`); `vercel/workflow@d9bcbf62d39a:packages/world/src/interfaces.ts#L573-L600` (capabilities); `vercel/workflow@d9bcbf62d39a:AGENTS.md#L21-L21` (world-local is filesystem-based); `vercel/workflow@d9bcbf62d39a:packages/ai/src/agent/durable-agent.ts#L799-L799` ("@deprecated Use `WorkflowAgent` from `@ai-sdk/workflow` for Workflow 5 applications"); `vercel/workflow@d9bcbf62d39a:packages/core/src/telemetry/semantic-conventions.ts#L1-L15`; `vercel/workflow@d9bcbf62d39a:packages/core/src/telemetry.ts#L168-L180` (optional peer). Website (fetched 2026-10-21T02:04:54Z): "Your agent becomes a workflow, your tools become steps", while the same page later says to "Mark all tool definitions with `"use step"` to make them durable".
**Retrieved:** 2026-10-21T02:02:30Z–2026-10-21T02:09:00Z; website 2026-10-21T02:04:54Z
**Counter-evidence:** `@workflow/ai`'s README still recommends AI SDK v6 (`vercel/workflow@d9bcbf62d39a:packages/ai/README.md#L11-L19`), so the deprecation is not yet reflected everywhere at the pin.
**Implication for the spec:** Workflow is a credible optional `engine-adapter` target for Heniochos `effects` (Q-8 hypothesis): a Heniochos effect maps to a step, a wait to `sleep`, an approval signal to a hook; the World's declared-capability pattern is the shape Heniochos should copy for its own storage and sandbox backends.
**Outline delta:** CONFIRMS Q-8 hypothesis (engine adapters optional) and EXTENDS R6.

## 5. Durability-semantics comparison (deliverable)

### 5.1 Comparison table

Rows are the brief's five axes (journal, replay, idempotency, timers, HITL) plus the properties that decide whether a design is safe to resume. "CF Tasks" is `agents/tasks`; "CF chat turn" is Think/AIChatAgent recovery; "AI SDK" is `ai` v7 core; "WorkflowAgent" is `@ai-sdk/workflow` on Workflow.

| Axis | CF Tasks (F1, F2) | CF chat turn + actions + codemode (F3, F4) | AI SDK core (F15, F16) | WorkflowAgent (F24) | Vercel Workflow engine (F25–F30) |
|---|---|---|---|---|---|
| **Journal** | Per-run step table in the object's SQLite (`cf_agents_task_steps`: name, kind `do`/`sleep`, state, attempt, result) | Fiber row + buffered stream chunks; action ledger `action:<name>:<key>` (pending → settled); codemode `cm_log` per call | None; the message array passed in is the record | Workflow event log (model calls are steps) | Append-only per-run event log, 19 types, slot-numbered ids, CBOR payloads, per-event spec version |
| **Replay** | Handler re-runs from line 1; completed steps return stored results; matched **by step name**; kind mismatch or duplicate name → typed error | No deterministic replay of the model: persist partial and continue (assistant prefill) or retry unanswered turn; codemode re-runs code and serves logged calls (arg mismatch → divergence) | n/a (stateless); approvals re-collected from history | Engine replay; tools replay only if marked `'use step'` | Workflow fn re-runs in `node:vm` with seeded PRNG and frozen clock; matched **by draw order** (`step_<ulid>`); name mismatch → `ReplayDivergenceError`; inert duplicates skipped by class |
| **Idempotency** | Stable key `<runId>:<stepName>` handed to every attempt; run-level `idempotencyKey` joins existing runs; generation-fenced writes | Action key declared by app; stale `pending` re-run after 5 min only with explicit key, else `ActionPendingError`; harness submits keyed by `operationId` | Approval HMAC (opt-in) binds id, call id, tool name, input digest | Same as AI SDK, secret by env-var reference | `resumeId` per `resumeHook()`; queue `idempotencyKey`; World refuses conflicting terminal events; no key handed to step code |
| **Delivery** | At-least-once; `step.interrupted` names the cut-off step | At-least-once for continuation; settled tool results always persisted | Exactly what the caller re-sends | At-least-once per step | At-least-once; attempts ≤ `maxRetries`+1 (default 3 retries) |
| **Timers** | `step.sleep`/`sleepUntil`: first persisted deadline wins; mirrored to the Lifecycle queue's single derived alarm | Recovery continuations scheduled through Tasks | None | Workflow `sleep` | `sleep()` → `wait_created`/`wait_completed`; run pinned to deployment |
| **HITL** | Not a Tasks primitive (app uses state + schedule) | Inline approval (live stream) or **durable-pause** (turn ends; `approveExecution()` from any surface); codemode pauses durably and replays on approval | Loop stops at approval; resolution arrives in next call's history | Loop ends (`completed`) with signed request; resume is a **new run** carrying the approval; in-run waits need a hook tool | `createHook`/`resumeHook` (deterministic token) or `createWebhook` (generated token, not a security contract); suspends the run |
| **Single writer** | Generation fence on every write (`AttemptSupersededError`) plus the Durable Object actor guarantee | Actor guarantee | n/a | Engine's | Requires ≤1 active runner per run for `invoke`; serialised replays opt-in; maintainers' harness reproduces corrupted logs under concurrent replays (F30) |
| **Versioning** | Version the definition name (`build-report@v2`); missing definition → typed failure | Not examined | `ai-sdk-tool-approval-v1` signature domain | Inherits engine | Spec versions 1–8 stamped per run; `requiresNewerWorld()` refusal |
| **Where it runs** | Durable Objects only (code calls DO SQL + alarm) | Durable Objects only | Anywhere | Any World (local filesystem, Postgres, Vercel) | Any World |

### 5.2 Findings (comparison)

### F32 — Derivation: the three runtimes span three durability models, and Heniochos should take named effects and fencing from Cloudflare, the event-sourced log and versioning from Workflow, and resume-time re-validation from the AI SDK

**Claim:** Cloudflare Tasks journal named steps on actor storage with generation fencing; Workflow event-sources every state change and replays deterministic code keyed by call order; the AI SDK core keeps no state and re-validates whatever history the caller sends; a Heniochos `ledger` + `effects` design that combines the event-sourced log (F25, F29), named effect keys with stable idempotency keys and interruption evidence (F2), an enforced single writer (F2 vs F30), approvals as in-run durable effect states (F4 vs F24), and resume-time re-validation of any client-supplied input (F16) dominates each source on the axes in §5.1.
**Status:** VERIFIED (by derivation over F1–F31)
**Evidence class:** derivation
**Evidence:** §5.1 table rows, each cell citing the finding that carries it. Argument: (1) *Keying.* Draw-order keying (F26) makes any reordering of durable calls between deployments a divergence, which Workflow contains only by pinning runs to a deployment; named keys (F2) localise divergence to the renamed effect and give a natural idempotency key. (2) *Single writer.* Workflow tolerates concurrent replays with duplicate classes and still reports corrupted logs under storms (F30); Cloudflare's fence rejects stale writers before they write (F2). A fence is cheaper than duplicate classification and fails closed. (3) *Approvals.* A pending approval inside the run (Cloudflare durable-pause, codemode) keeps the authoritative arguments server-side and needs no client-carried state; the AI SDK/WorkflowAgent two-run pattern must re-validate untrusted history and offers forgery protection only when a secret is configured (F16, F24). (4) *Model steps.* Neither Cloudflare (continue from partial) nor AI SDK core records a model step as a replayable effect; WorkflowAgent does (model call as step), which is what makes replay avoid re-calling the model.
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T02:09:00Z (union of the three read windows)
**Counter-evidence:** Named keys need developer discipline (loop steps need stable names, as Cloudflare's docs warn, `cloudflare/agents@fc7f59fb00e7:docs/agents/tasks.md#L142-L151`); draw-order keying needs none and is why Workflow can make ordinary `async` code durable through a compiler transform. Heniochos's `effects` API is library-shaped (A3 F10), so explicit names are affordable; a future compiler-assisted mode could mint names.
**Implication for the spec:** R2/R3 should adopt: event-sourced per-run ledger with position-numbered events and per-run schema version; named effects with stable idempotency keys and `interrupted` evidence; fencing token on every append and claim; approvals and external signals as durable wait entities inside the run; model steps recorded as effects; resume-time re-validation for anything that crosses a trust boundary.
**Outline delta:** EXTENDS OL-009 with a concrete semantic profile; CONFIRMS A3 Run-plane split (`ledger`, `effects`, `scheduler`).

### F33 — Derivation: Cloudflare and the AI SDK independently converge on a hosted-harness contract, and Heniochos's `Participant` should be its union plus a ledger and an external decision point

**Claim:** Cloudflare's draft `AgentHarness` (F11) and the AI SDK's `HarnessV1` (F20) share the same core — sessions, an idempotent or turn-scoped submission, steering versus follow-up, approvals and tool results fed back as inputs, abort, reset/compaction triggers, and a distinction between resuming a session and continuing an interrupted turn — but differ in where durable state lives (Cloudflare: host storage, with in-process foreign harnesses keeping their own tables; AI SDK: adapter lifecycle state plus a caller-owned sandbox) and both leave approval decisions to in-process callbacks or the client.
**Status:** VERIFIED (by derivation over F9–F11, F20, F21)
**Evidence class:** derivation
**Evidence:** F11 (`AgentHarness`: `submit` with `operationId`, `whenBusy`, `ToolAnswer`, `reset(handoff)`, `watch()`, "no event log, no cursors"); F20 (`HarnessV1Session`: `doPromptTurn` control handle with `submitToolResult`/`submitToolApproval`/`submitUserMessage`, `doContinueTurn`, `doSuspendTurn`, `doCompact`, optional `doReadHistory` cursor; credentials never in the sandbox); F9 (storage + wake hosting); F10 (container hosting with egress credential injection); F21 (ACP as generic fallback). Argument: the shared primitives are what any host needs to drive a foreign loop; the differences are exactly the Heniochos planes — Run (where events persist), Compute (who owns the sandbox), Authority (who decides approvals).
**Retrieved:** 2026-10-21T01:43:46Z–2026-10-21T02:02:30Z
**Counter-evidence:** Neither contract is stable (Cloudflare's is a draft inside `experimental/`; `HarnessV1` is experimental), so converging on either vocabulary risks churn; P6 found the Codex app-server and Claude Agent SDK expose different primitives again (P6 §6).
**Implication for the spec:** H1's `Participant` contract should include: `submit(input | approvalAnswer | toolResult, {operationId, whenBusy})`, `abort`, `reset(handoff)`, `compact()` trigger, `suspendTurn() → continueState`, `start({resumeFrom | continueFrom})`, and `watch(fromCursor)` over an append-only event stream; approvals are surfaced as events and answered through `DecisionPoint`; adapters declare capabilities up front (not by optional methods); and an adapter that can only report (no decision hook) is classed `reported` (A3 F9).
**Outline delta:** CONFIRMS OL-054 and A3 F4/F5; EXTENDS H1/OL-033 with two concrete prior contracts to reconcile.

## 6. Runtime/harness split and portability (brief question 2)

| Component | What it does | Runtime or harness side | Portable off Cloudflare? | Basis |
|---|---|---|---|---|
| Durable Object + `Lifecycle` | Identity, single-threaded actor, SQLite, one derived alarm, job queue | Runtime | Design yes (SQL store + one timer per store + single-writer lease); code no | F1, F14 |
| Fibers (`runFiber`, legacy) | Register-before-run row, `stash` checkpoint, recovery hook | Runtime | Design yes; superseded by Tasks | F3 |
| Tasks | Named-step journal, fenced attempts, durable sleeps | Runtime | Design yes (port exists); store is DO SQL | F2, F14 |
| Sub-agent RPC (facets / dynamic agents) | Child objects with own isolate and SQLite, typed RPC | Runtime (platform facet primitive) | No (needs facet runtime); design maps to child ledger streams | F12 |
| Sessions (tree) | `parent_id` tree, overlay compaction, FTS5 | Harness support (storage) | Yes (plain SQL + FTS) | F7 |
| Context blocks | Frozen persisted prompt, reminders | Harness | Yes | F8 |
| Codemode | Isolate executor + durable replay log with approvals | Executor: runtime (Worker Loader); replay log: portable | Replay-log design yes; isolate executor no (platform) | F4, F5 |
| Execution ladder | Workspace → isolate → npm → browser → container | Compute tiers | Idea yes; tiers are Cloudflare products | F6 |
| `Think` | Opinionated loop on AI SDK `streamText`, actions, extensions | Harness | Partly (loop is AI SDK; persistence and extensions need DO, Worker Loader) | F3, F4, F9 |
| PiHarness / OpenCodeHarness | Storage + wake for in-process foreign durable harnesses | Hosting (runtime side of the seam) | Design yes; depends on single-threaded actor for its in-memory admission map | F9, F14 |
| ContainerHarness | CLI in disposable container; durable record on host; egress credential injection | Hosting | Design yes (any container + egress proxy) | F10 |
| `AgentHarness` draft | Participant-like interface | Seam | Yes (types only) | F11 |

Answer in brief: Cloudflare draws the runtime/harness seam at the Durable Object. Everything that must survive eviction (job queue, journals, transcripts, foreign-harness tables) lives in the object's SQLite, and the "harness" (Think, Pi, OpenCode, a container CLI) runs on top as a Lifecycle capability that can be woken. The portable parts are the semantics and contracts; the non-portable parts are facets, Worker Loader isolates, Containers, outbound interception and the actor guarantee, which Heniochos must re-provide through `sandbox`, `egress` and explicit fencing (F14).

**Cross-project synthesis (for §1).** (1) Durable execution in TypeScript has three live models — named-step journal on actor storage (Cloudflare Tasks), event-sourced deterministic replay (Workflow), and stateless re-validated history (AI SDK core) — and Heniochos should combine them as in F32. (2) The approval that "survives suspension" is in-run and server-held in Cloudflare's durable-pause and codemode designs, but a two-run, client-carried, optionally signed history in WorkflowAgent's default path (F4, F24). (3) Hosting foreign harnesses has two open, independently converging contracts (Cloudflare `AgentHarness` + Pi/OpenCode/Container harnesses; AI SDK `HarnessV1` + 11 adapters incl. ACP) that H1 should reconcile into `Participant` (F33). (4) Both vendors expose network or permission declarations that their backends may not enforce (F5, F19); Heniochos must refuse unenforceable grants.

## 7. Steal / avoid / integrate (mapped to Heniochos parts)

A3 parts are from `docs/design/A3_artifacts/parts.csv`. "Steal" means re-derive the idea in Heniochos's own code and words.

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 1 | Named-step journal with kind/state/attempt/result, typed divergence and duplicate-name errors | steal | effects, ledger | F2, F32 | R2, R3 |
| 2 | Generation-fenced attempts (`AttemptSupersededError`) | steal as an enforced ledger invariant | ledger, effects | F2, F30 | R1, R3 |
| 3 | Stable per-effect idempotency key handed to the effect; `step.interrupted` evidence | steal | effects | F2 | R3 |
| 4 | One durable timer table per store; host wake-up derived from it | steal | scheduler | F1 | R5 |
| 5 | Event-sourced per-run log with position-numbered events, entities as projections | steal | ledger | F25 | R1, R2 |
| 6 | Per-run spec-version stamp, reader maximum, typed "requires newer" refusal | steal | ledger, contracts | F29 | R1 |
| 7 | Duplicate-event classes as a tolerance mechanism for concurrent writers | avoid (prevent with fencing instead) | ledger | F30 | R1 |
| 8 | Draw-order correlation keys and a frozen PRNG as the replay contract | avoid as default; name effects explicitly | effects | F26, F32 | R3 |
| 9 | Seeded PRNG and frozen clock in a VM for workflow code | steal for an optional deterministic `workflows` mode only | workflows | F26 | W2 |
| 10 | Durable-pause approvals resumable from any surface, authoritative args stored server-side | steal | authority, effects | F4 | S3, R3 |
| 11 | Action ledger: pending-before-execute, settled replay, stale-pending re-run only with explicit key | steal | effects | F4 | R3 |
| 12 | Codemode abort-and-replay log for code-mode tool calls with approvals | steal | tools, effects | F4 | K3 |
| 13 | Approval via client-carried history (two runs), HMAC opt-in | avoid; keep approvals in-run; steal the signature payload design for cross-process tokens | authority | F16, F24 | S3 |
| 14 | Resume-time re-validation: policy re-run, schema re-check, "never change the approved operation" | steal | authority, tools | F16 | S3 |
| 15 | Policy engine default allow on no match (OPA adapter) | avoid; default deny | authority | F16 | S3 |
| 16 | `@ai-sdk/policy-opa` as an optional policy backend behind `DecisionPoint` | integrate (evaluate) | authority | F16 | S3 |
| 17 | Recovery budgets for interrupted turns (`maxAttempts`, no-progress, max recovery work) | steal, charged to the run envelope | kernel, budget | F3 | K1 |
| 18 | "Continue from partial" stream recovery | steal as a typed recovery kind; prefer recorded model steps | kernel, effects | F3, F24 | K1, R3 |
| 19 | Opt-in durability for tools (`'use step'` marking) | avoid; durable by default | effects | F24 | R3 |
| 20 | Overlay (non-destructive) compaction over a parent-linked message tree | steal | context, ledger | F7 | K2 |
| 21 | Frozen, persisted system prompt + reminders after the cached prefix | steal | context | F8 | K2 |
| 22 | Stable tool ordering for provider caching (`toolOrder`) | steal | tools, context | F17 | K2, K3 |
| 23 | Validate → repair → typed failure tool pipeline | steal | tools | F18 | K3 |
| 24 | Structure-preserving tool-output truncation; 30,000-char bash cap with notice | steal | tools | §2.2 tools row, F18 | K3 |
| 25 | `@ai-sdk/mcp` negotiation (`2026-07-28` via `server/discover`, legacy fallback) | integrate as reference behaviour | tools, interop | F18 | K3 |
| 26 | Capability-by-binding isolates with no network by default | steal | sandbox | F5 | S1, S2 |
| 27 | Declared-but-unenforced permissions (extension host lists; optional no-op `setNetworkPolicy`) | avoid; typed refusal | sandbox, egress, authority | F5, F19 | S2, S4 |
| 28 | Two-tier sandbox handle with `restricted()` narrowing for tools | steal | sandbox | F19 | S2 |
| 29 | Credential injection at egress (Cloudflare `ContainerEgress`; AI SDK request transformations) | steal (default for hosted participants) | egress | F10, F20 | S4 |
| 30 | Container Internet on by default | avoid | egress | F10 | S4 |
| 31 | Storage + wake hosting for in-process durable harnesses (schedule-before-admit, heartbeat, bounded wait) | steal | hosting, scheduler | F9 | H1 |
| 32 | Disposable compute with host-side durable record and adapter resume state | steal | hosting, sandbox | F10 | H1, S2 |
| 33 | `AgentHarness` and `HarnessV1` vocabularies (resume vs continue, steer vs follow-up, approvals as inputs) | steal into `Participant` | hosting, contracts | F11, F20, F33 | H1 |
| 34 | `HarnessV1` adapters (Claude Code, Codex, Pi, OpenCode, ACP, …) | integrate (evaluate a compatibility adapter) | hosting | F20, F21 | H1 |
| 35 | Capability signalling by optional methods (no static capability object) | avoid; declare capabilities | hosting, contracts | F20 | H1 |
| 36 | Storage-isolated child agents (own store, own isolate) | steal (own ledger stream per child) | subagents | F12 | W1 |
| 37 | Unbounded fan-out default; no token/cost propagation; no approvals in AI SDK subagents | avoid | subagents, budget | F12, F23 | W1, K1 |
| 38 | Human waits as closed spans per invocation; content off by default (Cloudflare) | steal | trace | F13 | T1 |
| 39 | Content recorded by default (AI SDK `recordInputs`/`recordOutputs`) | avoid | trace | F22 | T1 |
| 40 | AI SDK telemetry integration and Workflow step spans as ingest sources | integrate | trace, interop | F22, F31 | T1 |
| 41 | Vercel Workflow as an optional engine adapter (effect → step, wait → sleep, signal → hook) | integrate later | engine-adapters | F31 | R6 |
| 42 | `World` declared-capability pattern for pluggable backends | steal | ledger, sandbox | F31 | R1, S2 |

## 8. Compete / integrate / host verdicts (OL-060)

| Project | Verdict | Rationale |
|---|---|---|
| Cloudflare Agents SDK + Think (`cloudflare/agents`, MIT) | **compete + integrate (selectively)** | Competes as a batteries-included durable agent platform (F1–F8). Integrate only where Heniochos runs on Cloudflare: a Cloudflare `engine-adapter`/deployment target is optional (F14). Its harness capabilities are a hosting *peer*, not a participant to host |
| Cloudflare PiHarness / OpenCodeHarness / ContainerHarness | **steal design** | Reference designs for Heniochos `hosting` modes (in-process durable harness; container CLI with egress credentials) (F9, F10) |
| Vercel AI SDK `ai` v7 (`vercel/ai`, Apache-2.0) | **integrate** | The de facto TS model/tool layer: Heniochos `model` and `tools` should interoperate (AI SDK providers as a `ModelClient` source; AI SDK tools importable; telemetry integration as an ingest path) rather than compete on provider coverage (F15–F18, F22) |
| AI SDK `HarnessV1` + adapters | **integrate + compete (hosting layer)** | The closest open analogue to Heniochos `hosting`; evaluate a compatibility adapter in H1 while competing on ledger, authority and capability declaration (F20, F21, F33) |
| `WorkflowAgent` (`@ai-sdk/workflow`) | **steal design; integrate via engine adapter** | Model-call-as-step is the right granularity; default tool durability and approval path are not (F24) |
| Vercel Workflow (`vercel/workflow`, Apache-2.0) | **integrate (optional engine adapter) + steal design** | Event-sourced log, spec versioning and World capabilities are reference designs; concurrent-replay robustness must be watched (F25–F31, OBS-P7-002) |

## 9. Discovered projects (OL-013, for P12)

Discovery took about 4 minutes (2026-10-21T02:05:00Z–02:09:08Z), within the 30-minute cap (§8.5). HEADs and licences from `gh api repos/<r>` and `gh api repos/<r>/commits/<branch>` at 2026-10-21T02:08:57Z–02:09:08Z. Self-descriptions are `vendor-claim`.

| repo@sha | reported licence | role (source) | suggested owner |
|---|---|---|---|
| `cloudflare/computer@5879ddcd404d` | MIT | "Give your agent a computer"; the `Workspace` (files, `exec` backends, git) that replaced `@cloudflare/shell` as Think's Tier 0 (F6; `cloudflare/agents@fc7f59fb00e7:AGENTS.md#L175-L180`) | S2, K3 |
| `durable-streams/durable-streams@461b40267aab` | MIT | "The data primitive for the agent loop"; an ElectricSQL durable-stream protocol that Cloudflare analyses against its own streaming/recovery layers (`cloudflare/agents@fc7f59fb00e7:design/durable-streams-comparison.md#L1-L10`, docs at pin) | R1, U4 |
| `cloudflare/sandbox-sdk@b4c74c90c02c` | NOASSERTION (licence files not read) | "Run sandboxed code environments on Cloudflare's edge network"; Tier 4 of the ladder (F6) | S2 |
| `cloudflare/capnweb@766655329fe4` | MIT | "object-capability RPC system"; used by the Agents WebSocket transport (`packages/agents/src/websockets/capnweb-socket.ts` exists at pin; not read) | H2, W4 |
| `vercel-labs/just-bash@9ab0e0d34c1d` | none reported | "Bash for Agents"; dependency of `@ai-sdk/sandbox-just-bash` (`vercel/ai@bc1a2e9879ce:packages/sandbox-just-bash/package.json`) | S1, S2 |
| `TanStack/ai@d99f2c6c24f0` | MIT | "Type-safe, provider-agnostic TypeScript AI SDK"; a second TS AI SDK that Cloudflare already supports (`agents/browser/tanstack-ai`, AGENTS.md export table) | K4, P12 |
| `golemcloud/golem@48aee81c13bd` | NOASSERTION | "agent-native platform … never lose state, never duplicate work"; durable execution runtime | R1 |
| `resonatehq/resonate@28dfd016aa97` | Apache-2.0 | "Distributed Async Await — Durable Executions"; durable-execution engine with a TS SDK (not verified) | R1 |
| AI SDK harness targets not in the catalogue: Cursor, Cline, GitHub Copilot, Grok Build, "fx" (`libfx`) | per product | `vercel/ai` ships `HarnessV1` adapters for them (§3.1 layout); each is a hosting target | H1, P12 |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does each project implement the standard vertical slices, and what does that imply for Heniochos parts? | §2.2, §3.2, §4.2; F1–F31; §7 | answered. Cloudflare 9/9 examined; AI SDK 9/9 examined; Workflow 7 examined and 2 `n/a` (context/compaction and tools/ACI do not apply to a durable-function engine; the agent loop on it is WorkflowAgent, covered in §3) |
| 2 | How do Durable Objects, fibers, sub-agent RPC, tree sessions, codemode and the execution ladder implement the runtime/harness split; which parts are portable off Cloudflare? | F1–F8, F12, F14; §6 table | answered. Facet and isolate internals are platform services (docs-only); `@cloudflare/computer` not read (F6) |
| 3 | How does WorkflowAgent turn tool calls into durable steps with approvals that survive suspension? What does the Workflow journal record, and how does it replay? | F24 (WorkflowAgent), F25–F30 (journal, replay, retries, hooks, versioning, concurrency); §5.1 | answered. Correction recorded: tools are durable only when marked `'use step'`, and default approvals span two runs (tests), not one suspended run |
| 4 | How do Cloudflare's PiHarness and OpenCodeHarness host foreign harnesses inside Durable Objects? | F9 (plus F10 ContainerHarness, F11 draft interface) | answered. pi-durable and OpenCode v2 internals were not read (their own repos) |

Acceptance checks:
- Pinned at the A2 SHAs (PIN-020, PIN-021, PIN-022); every material claim cites `owner/repo@12-hex:path#Lx-Ly` or a fetched URL with a stamp; `check-citations` reports no FAIL.
- All nine slices covered per project, with `n/a(<reason>)` only for the two Workflow slices that do not apply.
- Deliverable: the durability-semantics comparison table (§5.1) covers journal, replay, idempotency, timers and HITL, plus delivery, single writer, versioning and portability.
- Steal / avoid / integrate list mapped to A3 parts (§7, 42 items).
- Outline obligations: OL-009 (durable execution: F1–F4, F24–F32), OL-013 (discovery: §9), OL-054 (runtime/harness seam: F9–F11, F14, F20, F33, §6).

## What I did not examine

- **Cloudflare:** `@cloudflare/computer` (external repo, not pinned; Think's workspace and `exec` backends), facet, Worker Loader, Container and Browser Run internals (closed platform), `packages/agents/src/tasks/tasks.ts` beyond grep (state machine), chat recovery engine code (`chat/recovery-*.ts`) beyond Think's registration, the container daemon protocol (`harness/container/protocol.ts`, `daemon-core.ts`), `harness/think` and `harness/ai-sdk` capability code, Channels, voice, email, browser tools, MCP client negotiation code inside `@modelcontextprotocol/client` 2.3.1, and tests. *Disposition:* `@cloudflare/computer` → discovery row for S2/K3 (§9); platform internals out of scope (docs-only by rule); chat recovery and Tasks state machine deferred to R3 (OBS-P7-001 covers Tasks on facets); container daemon deferred to H1; MCP client revision deferred to K3 (OBS-P6-005 pattern).
- **Vercel AI SDK:** the v6 maintenance branch (`ai@6.0.311`), individual `HarnessV1` adapters (Claude Code, Codex, Pi, OpenCode, Cursor, Cline, Copilot, Grok Build, DeepAgents, fx), `sandbox-vercel` and `sandbox-just-bash` implementations, `code-mode`, `devtools`, `stream-text.ts` beyond what `generate-text.ts` shows, the `06-memory.mdx` page, and UI persistence helpers. *Disposition:* v6 out of scope (superseded at pin; brief wording corrected in F15); adapters and sandboxes deferred to H1 and S2 (OBS-P7-003); `code-mode` deferred to K3; devtools to T1/U3.
- **Vercel Workflow:** `world-vercel` server side (hosted, docs-only), `world-local` queue and streamer, Postgres migrations, the SWC plugin, `runtime.ts` (5,698 lines) beyond the step executor, replay-budget and recovery-budget code, cancellation internals, encryption key management in each World, and the e2e race harness itself. *Disposition:* replay/recovery budgets and the race harness deferred to R1/R3 (OBS-P7-002); SWC plugin out of scope (compiler-assisted durability is not a Heniochos C0 mode); hosted backend docs-only.
- **Runtime behaviour of all three:** nothing was built or run; eviction recovery, alarm timing, approval round trips and concurrent-resume behaviour are unmeasured. *Disposition:* R1/R3 spikes (local, $0) if the synthesis wants measured confirmation of F2 and F30.
- **Release-tag checks:** Cloudflare and Workflow pins are release commits; AI SDK cited packages show no source diff from their releases (§3.1). *Disposition:* none needed.

## Open questions

1. Should Heniochos key its effect journal by explicit names (Cloudflare) or by call order (Workflow), and is a compiler-assisted naming mode worth a later tier? Resolver: R2/R3 (F26, F32 recommend explicit names). No operator decision needed.
2. Should H1 ship a `HarnessV1` compatibility adapter so the 11 AI SDK harness adapters can run as Heniochos participants, or only adopt the vocabulary? Resolver: H1 (F20, F33).
3. Should a pending approval always stay inside the run (Cloudflare durable-pause), with two-run, client-carried approvals (AI SDK) supported only as an import path? Resolver: S3 with R3 (F4, F16, F24).
4. Is Vercel Workflow robust enough under concurrent resumes to be an engine-adapter target, given the maintainers' race-harness results? Resolver: R1/R6 after OBS-P7-002 (F30, F31).
5. What do `@cloudflare/computer`'s execution backends isolate, and should Heniochos's sandbox tiers mirror the execution ladder? Resolver: S2 (F6, §9).
6. Does any OTel GenAI revision used by Cloudflare's projection or `@ai-sdk/otel` match A2's pinned `semantic-conventions-genai@547934afa90a`? Resolver: T1 (F13, F22).

No operator decision is required. No §Q row is proposed.

## Spec requirements emitted

All are proposed until synthesis dispositions them. Tier hypotheses follow the meta-plan's C0–C4 scale.

- REQ-POS-800 — The `effects` journal records each effect under an explicit, stable name with kind, state, attempt count and result; replay serves settled effects from the journal, and a kind mismatch or a reused name in one run fails with a typed divergence error rather than re-executing · fixture-verified · C0 · F2, F26, F32
- REQ-POS-801 — Every ledger append and effect claim carries the run's current fencing token; a write from a superseded attempt is rejected with a typed `superseded` error before it is persisted, so at most one writer advances a run · fixture-verified · C0 · F2, F30, F32
- REQ-POS-802 — Each effect attempt receives a stable idempotency key derived from run id and effect name, identical across attempts and replays, and a resumed run exposes which effect (name, attempt) an interrupted process was executing · fixture-verified · C0 · F2, F27
- REQ-POS-803 — `effects` declares at-least-once delivery, classifies failures as fatal, retryable-after-delay or transient, and enforces the attempt cap from a durable attempt count so a killed attempt still counts · fixture-verified · C0 · F2, F27
- REQ-POS-804 — Each run store has one durable timer table; the host's single wake-up is derived from its earliest due entry, and sleeps, retry delays, leases and participant wake-ups are all scheduled through it · fixture-verified · C1 · F1, F9, F28
- REQ-POS-805 — A tool call awaiting approval is a durable effect state (`pending-approval`) inside the same run, storing the authoritative arguments; it can be resolved from any surface through `DecisionPoint`, survives process loss, and never depends on client-carried history for authority · live-executed · C0 · F4, F16, F24, F28
- REQ-POS-806 — Before executing any previously approved call, Heniochos re-evaluates current policy, re-validates the input against the tool schema and refuses execution if the canonical digest of the call differs from the approved one; a policy backend with no matching rule denies · fixture-verified · C0 · F16
- REQ-POS-807 — A completed model step is recorded as an effect result so that replay never re-invokes the model for a settled step; an interrupted model stream has a typed "continue from partial" recovery whose attempts are charged to the run's budget envelope · fixture-verified · C1 · F3, F24
- REQ-POS-808 — Tool executions are durable effects by default; running a tool outside the journal requires an explicit per-tool opt-out that is recorded in the ledger · fixture-verified · C0 · F24
- REQ-POS-809 — Context compaction writes an overlay event naming the covered range and its summary; the original events are never deleted, so forks, replays and evals can read the uncompacted history · fixture-verified · C1 · F7
- REQ-POS-810 — The rendered stable prompt prefix is persisted as a run artifact and reused byte-for-byte on resume; volatile state reaches the model through an explicit reminder slot after the prefix, and only an explicit refresh rewrites the prefix · fixture-verified · C1 · F8
- REQ-POS-811 — A permission or network grant that the selected backend cannot enforce (for example a host allow-list on an all-or-nothing backend) is refused with a typed error at configuration time; no backend may implement a policy setter as a silent no-op · fixture-verified · C0 · F5, F19
- REQ-POS-812 — Hosted participants run with network access limited to credential-injecting egress routes by default; model and provider credentials never enter the participant's compute, and any opt-in broader access is recorded as run metadata · live-executed · C1 · F10, F20
- REQ-POS-813 — The `Participant` contract provides idempotent `submit` keyed by operation id (inputs, approval answers and tool results), `whenBusy` steer or follow-up, `abort`, `reset(handoff)`, a compaction trigger, `suspendTurn` returning continue state, `start({resumeFrom | continueFrom})`, declared capabilities, and a cursor-addressable append-only event watch · fixture-verified · C1 · F11, F20, F33
- REQ-POS-814 — Hosting adapters route every foreign permission or approval request (OpenCode permissions, `HarnessV1` approval requests, ACP `session/request_permission`) to `DecisionPoint` and return its decision; an adapter whose participant offers no decision hook is classed `reported` and its runs are labelled accordingly · fixture-verified · C1 · F9, F20, F21
- REQ-POS-815 — Hosting supports an in-process durable participant mode in which Heniochos supplies a namespaced store and a wake contract (wake scheduled before input admission, heartbeat, bounded wait per wake, re-wake of every session with live work on start) while the participant owns its own recovery · fixture-verified · C2 · F9
- REQ-POS-816 — H1 evaluates a compatibility adapter that runs any AI SDK `HarnessV1` adapter as a Heniochos participant, mapping its stream parts to `reported` ledger events and its approval requests to `DecisionPoint` · fixture-verified · C2 · F20, F33
- REQ-POS-817 — Each run records the ledger schema version and the code version it started under; a reader refuses runs stamped above its maximum supported version, and resuming on different code is a typed refusal unless an explicit migration is declared · fixture-verified · C0 · F26, F29
- REQ-POS-818 — `trace` renders a human or external wait as a ledger interval exported as closed spans per process invocation, never as a span held open across suspension, and records message and tool content only when explicitly enabled · fixture-verified · C1 · F13, F22
- REQ-POS-819 — Each subagent run gets its own ledger stream and store namespace, a budget envelope and a concurrency cap carved from the parent (finite by default), and its approval requests suspend the child and surface to the parent run's `DecisionPoint` · fixture-verified · C1 · F12, F23
- REQ-POS-820 — An optional Vercel Workflow `engine-adapter` maps Heniochos effects to steps, timers to `sleep()` and approval or external signals to hooks, and records the Workflow run id and spec version in the ledger · fixture-verified · C2 · F31
- REQ-POS-821 — The R3 conformance suite includes a crash-during-effect test (effect re-run with the same idempotency key and interruption evidence) and a concurrent-resume storm test (no duplicate or reordered effects, no corrupted ledger) for every storage adapter · live-executed · C0 · F2, F30

## Proposed register entries

sources.csv:
```csv
SRC-P7-001,https://blog.cloudflare.com/project-think/,Project Think: building the next generation of AI agents on Cloudflare,Cloudflare,2026-10-21T01:45:56Z,"blog post datePublished 2026-04-15, dateModified 2026-07-15",vendor-claim,"Vendor announcement; Tier 0 package and extension network permissions corrected by code at cloudflare/agents@fc7f59fb00e7 (F5, F6)"
SRC-P7-002,https://workflow-sdk.dev/docs/ai,Building Durable AI Agents (Workflow SDK docs),Vercel,2026-10-21T02:04:54Z,page lastUpdated 2026-10-19,official-docs,"Website docs rank below pinned code; 'your tools become steps' qualified by the same page's 'use step' requirement (F31)"
SRC-P7-003,npm:ai dist-tags,ai package dist-tags (npm view ai dist-tags),Vercel,2026-10-21T01:54:37Z,"latest 7.0.147; ai-v6 6.0.311",official-docs,Registry metadata only; used to place the pin against releases (§3.1)
SRC-P7-004,https://github.com/cloudflare/computer/tree/5879ddcd404d,cloudflare/computer forge metadata,Cloudflare,2026-10-21T02:09:08Z,cloudflare/computer@5879ddcd404d,official-docs,Discovery lead; metadata only (MIT reported); content not read
SRC-P7-005,https://github.com/durable-streams/durable-streams/tree/461b40267aab,durable-streams forge metadata,ElectricSQL,2026-10-21T02:09:08Z,durable-streams/durable-streams@461b40267aab,official-docs,Discovery lead; metadata only (MIT reported)
SRC-P7-006,https://github.com/cloudflare/sandbox-sdk/tree/b4c74c90c02c,cloudflare/sandbox-sdk forge metadata,Cloudflare,2026-10-21T02:09:08Z,cloudflare/sandbox-sdk@b4c74c90c02c,official-docs,Discovery lead; NOASSERTION; licence files not read
SRC-P7-007,https://github.com/cloudflare/capnweb/tree/766655329fe4,cloudflare/capnweb forge metadata,Cloudflare,2026-10-21T02:09:08Z,cloudflare/capnweb@766655329fe4,official-docs,Discovery lead; metadata only (MIT reported)
SRC-P7-008,https://github.com/vercel-labs/just-bash/tree/9ab0e0d34c1d,vercel-labs/just-bash forge metadata,Vercel Labs,2026-10-21T02:09:08Z,vercel-labs/just-bash@9ab0e0d34c1d,official-docs,Discovery lead; no licence reported
SRC-P7-009,https://github.com/TanStack/ai/tree/d99f2c6c24f0,TanStack/ai forge metadata,TanStack,2026-10-21T02:09:08Z,TanStack/ai@d99f2c6c24f0,official-docs,Discovery lead; metadata only (MIT reported)
SRC-P7-010,https://github.com/golemcloud/golem/tree/48aee81c13bd,golemcloud/golem forge metadata,Golem Cloud,2026-10-21T02:09:08Z,golemcloud/golem@48aee81c13bd,official-docs,Discovery lead; NOASSERTION
SRC-P7-011,https://github.com/resonatehq/resonate/tree/28dfd016aa97,resonatehq/resonate forge metadata,Resonate HQ,2026-10-21T02:09:08Z,resonatehq/resonate@28dfd016aa97,official-docs,Discovery lead; metadata only (Apache-2.0 reported)
```

findings.csv:
```csv
FND-P7-001,P7,major,"Cloudflare Tasks journal named steps with generation-fenced attempts, a stable per-step idempotency key and step.interrupted evidence; reference design for Heniochos effects",open,F2 (code at pin),"R2, R3 (REQ-POS-800 to REQ-POS-803)",docs/research/P7_ts_durable_runtimes.md#f2--cloudflare-tasks-a-journaled-step-engine-with-generation-fenced-attempts-typed-divergence-errors-and-explicit-interruption-evidence
FND-P7-002,P7,major,"Approvals that survive suspension: Cloudflare durable-pause/codemode keep them in-run and server-side; WorkflowAgent's default path ends the run and resumes in a second run from client-carried history with opt-in HMAC; Heniochos should keep approvals as in-run effect states",open,"F4, F16, F24 (tests outrank docs)","S3, R3 (REQ-POS-805, REQ-POS-806)",docs/research/P7_ts_durable_runtimes.md#f24--workflowagent-model-calls-are-durable-steps-tools-are-durable-only-if-marked-use-step-and-approvals-span-two-workflow-runs-carried-by-signed-message-history
FND-P7-003,P7,major,"WorkflowAgent docs say the workflow suspends until approval; integration tests show the approval run completes and a second run resumes; tools are durable only if marked 'use step'",open,F24 (code and tests outrank docs),"R3 (REQ-POS-808); H1",docs/research/P7_ts_durable_runtimes.md#f24--workflowagent-model-calls-are-durable-steps-tools-are-durable-only-if-marked-use-step-and-approvals-span-two-workflow-runs-carried-by-signed-message-history
FND-P7-004,P7,major,"Vercel Workflow tolerates concurrent replays via duplicate-event classes; per-run serialised replays are opt-in and the maintainers' race harness reports CORRUPTED_EVENT_LOG on world-postgres; Heniochos must enforce single writer per run",open,"F30 (in-repo docs at pin)","R1, R3 (REQ-POS-801, REQ-POS-821)",docs/research/P7_ts_durable_runtimes.md#f30--workflows-replay-is-exposed-to-concurrent-invocations-of-one-run-serialised-replays-are-opt-in-and-the-maintainers-own-harness-reproduces-corrupted-logs
FND-P7-005,P7,major,"Two open hosted-harness contracts converge (Cloudflare AgentHarness draft with Pi/OpenCode/Container harnesses; AI SDK HarnessV1 with 11 adapters incl. ACP); H1 should reconcile them into Participant and add ledger events, declared capabilities and DecisionPoint routing",open,"F9-F11, F20, F21, F33","H1 (REQ-POS-813 to REQ-POS-816)",docs/research/P7_ts_durable_runtimes.md#f33--derivation-cloudflare-and-the-ai-sdk-independently-converge-on-a-hosted-harness-contract-and-heniochoss-participant-should-be-its-union-plus-a-ledger-and-an-external-decision-point
FND-P7-006,P7,major,"Declared-but-unenforced controls: Think extension per-host network lists are declarations only (blog implies enforcement); AI SDK setNetworkPolicy is optional and a silent no-op when absent",open,"F5 (CONTRADICTED blog vs code), F19","S2, S4 (REQ-POS-811)",docs/research/P7_ts_durable_runtimes.md#f5--cloudflares-code-sandbox-is-a-capability-by-binding-isolate-with-no-network-by-default-per-host-extension-network-grants-are-declared-but-not-enforced
FND-P7-007,P7,minor,"Brief and starting sources say 'AI SDK 6'; at the pin the current major is ai 7.0.147 (v6 continues as a maintenance line 6.0.311)",open,F15; npm dist-tags,"P7 scope note; K4",docs/research/P7_ts_durable_runtimes.md#31-dossier-header
FND-P7-008,P7,minor,"Project Think blog's Tier 0 (@cloudflare/shell) is deprecated at the pin; Think's workspace is @cloudflare/computer (external repo); sub-agents renamed dynamic agents; fibers labelled legacy in favour of Tasks",open,"F3, F6, F12","S2; P12 (§9)",docs/research/P7_ts_durable_runtimes.md#f6--the-execution-ladder-is-a-vendor-framing-at-the-pin-tier-0-moved-from-cloudflareshell-to-cloudflarecomputer
FND-P7-009,P7,minor,"Default policy and telemetry postures differ: AI SDK OPA adapter allows on no matching rule and records inputs/outputs by default; Cloudflare keeps trace content off by default; container Internet on by default",open,"F10, F13, F16, F22","S3, S4, T1 (REQ-POS-806, REQ-POS-812, REQ-POS-818)",docs/research/P7_ts_durable_runtimes.md#f16--ai-sdk-approvals-are-stateless-reconstructed-from-client-supplied-history-and-re-validated-on-resume-with-hmac-signing-opt-in
FND-P7-010,P7,info,"OL-060 verdicts: Cloudflare Agents/Think = compete + integrate selectively; Cloudflare harness capabilities = steal design; AI SDK = integrate; HarnessV1 = integrate + compete; WorkflowAgent = steal design; Vercel Workflow = optional engine adapter + steal design",open,§8,"A1 named-project coverage; P12; H1; R6",docs/research/P7_ts_durable_runtimes.md#8-compete--integrate--host-verdicts-ol-060
FND-P7-011,P7,minor,"Missed related projects: cloudflare/computer, durable-streams, cloudflare/sandbox-sdk, cloudflare/capnweb, vercel-labs/just-bash, TanStack/ai, golemcloud/golem, resonatehq/resonate, plus AI SDK harness targets (Cursor, Cline, Copilot, Grok Build, fx)",open,§9 (forge metadata),P12 catalogue,docs/research/P7_ts_durable_runtimes.md#9-discovered-projects-ol-013-for-p12
FND-P7-012,P7,minor,"Retry wording drift: Workflow code allows up to maxRetries+1 attempts (default 3 retries); AI SDK WorkflowAgent docs say 'default: 3 attempts'",open,F27 (code outranks docs),R3,docs/research/P7_ts_durable_runtimes.md#f27--workflow-steps-are-at-least-once-with-bounded-retries-typed-fatal-and-retryable-errors-and-conflict-refusing-terminal-writes
```

observation-obligations.csv:
```csv
OBS-P7-001,"Do Cloudflare Tasks run on routed sub-agents (facets) yet, and has the draft AgentHarness interface moved out of agents/experimental/channels into a public harness module?",H1 with R1,R1 start,"Re-read docs/agents/tasks.md 'Current limits' and packages/agents/src/experimental/channels/harness.ts (or its successor) at the then-current cloudflare/agents pin",R1 durability profile; H1 Participant contract,"R1; H1",open
OBS-P7-002,"Has Vercel Workflow fixed the CORRUPTED_EVENT_LOG step-storm race on world-postgres, and are per-run serialised replays the default in any World?",R1 with R6,R1 start,"AGENTS.md event-log race section and packages/world/src/interfaces.ts capabilities at the then-current vercel/workflow pin; optional local storm run",R6 engine-adapter decision,"R1; R6",open
OBS-P7-003,"Has AI SDK HarnessV1 left experimental status, and which adapters support built-in tool approvals, history reads and manual compaction?",H1,H1 start,"Re-read packages/harness/README.md, harness-v1.ts and each adapter's capability flags at the then-current vercel/ai pin",H1 HarnessV1 compatibility decision (REQ-POS-816),H1,open
OBS-P7-004,"Does Think enforce per-host network permissions for extensions, and does any AI SDK sandbox backend implement setNetworkPolicy?",S4,S4 start,"Re-read packages/think/src/extensions/types.ts and the sandbox-vercel / sandbox-just-bash implementations at then-current pins",S4 egress design,S4,open
OBS-P7-005,"Does @ai-sdk/harness-acp negotiate ACP v2, and which ACP SDK version does it pin?",H2 with X5,H2 start,"Re-read packages/harness-acp/package.json and bridge initialize at the then-current vercel/ai pin",H2/X5 ACP negotiation matrix,"H2; X5",open
```

resource-log.csv:
```csv
P7,elapsed_minutes,32,,estimate,"P7 worker 2026-10-21T01:42:15Z-02:14:09Z: three code audits (cloudflare/agents, vercel/ai, vercel/workflow) by static reading at A2 pins, three read-only search passes, 2 web fetches, forge metadata for 8 discovery leads; no builds; sweeps included",2026-10-21T02:14:09Z
P7,inference_usd,,USD,not-measured,"P7 worker session and its read-only search helper; no paid API calls; host inference not metered; blank is unknown never zero",2026-10-21T02:14:09Z
```
