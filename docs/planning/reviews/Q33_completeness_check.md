# Q-33 completeness check of P1–P6

**Run:** 2026-10-21, 01:33Z–01:38Z, by the coordinator under operator ruling Q-33 (DECISIONS.md).
**Reviewers:** six fresh-context, read-only reviewers, one per note, at most two live at a time (Q-18 addendum). Each returned verdicts only.
**Standard:** CONVENTIONS §8.3 minimum record per slice, with §8.4 boxes as caps and no floor (Q-33). Each reviewer read only the note, CONVENTIONS §8.3–§8.4 and P12's unit questions. Labels written as `partial(timebox: …)` before the box was spent were judged as "not read".
**Classes:**
- **positioning:** the gap could change P12's answers (the hypotheses, the differentiation thesis, the overlap-matrix cell, the own/adapt/integrate stance, discovered pieces) or an OL-060/OL-061 verdict.
- **design-stage(unit):** an internal detail that a later design unit needs, which would not change P12's answers.

This record is frozen. The audited notes stay frozen too. Their `partial(timebox: …)` rows are to be read as `partial(not read: …; deferred to <unit>)`, with the units named below.

## Summary

| Note | Slices complete / with gaps (per project) | Positioning gaps | Action |
|---|---|---|---|
| P1 | Mastra 3 / 6 · VoltAgent 2 / 7 | 1: Mastra persistence/events. `packages/core/src/workflows/evented/` was never read, so it cannot support the "snapshot, no event log" durability cell and FND-P1-001 | Completion unit **P1r1** |
| P2 | DeepSeek Harness 3 / 6 · Cordis 8 / 1 (its 5 n/a rows are legitimate) | none | none; design-stage gaps routed |
| P3 | pi 9 / 0 (3 thin) · OpenClaw 5 / 4 (+2 missing items) | none | none; design-stage gaps routed |
| P4 | opencode 9 / 2 · Kilo 2 / 2 outside P4r1 · Qwen Code 7 / 4 · Gemini CLI 4 / 2 outside P4r1 | 3: Kilo multi-agent (VS Code Agent Manager); Qwen Code protocols/hosting (daemon event schema, `qwen-serve-protocol.md`, A2A handling, `managed-agent-server`); Gemini CLI to Antigravity migration docs | **P4r1 widened** |
| P5 | Pydantic AI Harness 1 / 8 · Deep Agents JS 3 / 6 · MAF Harness 3 / 6 | none. The Python/JS parity table (§3.4) meets the brief | none; design-stage gaps routed |
| P6 | Agents JS 4 / 5 · Codex 3 / 6 · Claude Agent SDK 5 / 4 (docs-only) | none | none; design-stage gaps routed |

Qwen Code's two partial slices (loop, extension surface) are design-stage (K1, S6). Its positioning gap is in the protocols slice, which was marked examined.

## Design-stage gaps by owning unit

Each owning unit reads these at its own pin when it starts. Almost all were already routed by the notes (What I did not examine, open questions, OBS rows). Rows marked *new* were not routed.

| Owner | Gaps |
|---|---|
| K1 loop | Pydantic `pydantic_graph` termination and retry paths; Deep Agents JS LangChain `createAgent` stop, retry and cancellation; OpenClaw `src/agents/embedded-agent-runner/run/` termination, retry, failover and cancellation; Qwen Code `packages/core/src/core/client.ts` cancellation, error paths and parallel tool calls |
| K2 context | Mastra `packages/core/src/agent/message-list` assembly order and cache breakpoints, plus `token-cost-control.ts` and `token-limiter.ts` (OBS-P1-003); VoltAgent message assembly and prompt-size guards; DeepSeek Harness `packages/compaction/compaction-basic/src/` summary; OpenClaw `packages/agent-core/src/harness/compaction/`; opencode compaction summary template (preserved state); Kilo `kilo-memory`, `kilo-indexing` and the V2 system-context registry; Gemini CLI `chatCompressionService.ts` summary prompt; Pydantic summariser capability; Claude Agent SDK trigger and preserved state (not in public docs; H1 black-box) |
| K3 tools/MCP | Negotiated MCP revisions: VoltAgent `@modelcontextprotocol/sdk` 1.30.0 (OBS-P1-001); DeepSeek Harness `@modelcontextprotocol/client` 2.2.0; Pydantic `fastmcp-slim`; MAF `mcp` 2.x (OBS-P5-001); Agents JS `@modelcontextprotocol/client` 2.0.0 (OBS-P6-005); Claude (undocumented). Mastra `workspace/tools/index-content.ts` and `media.ts` off-context handles; VoltAgent edit and truncation; OpenClaw `src/agents/agent-tools*.ts`; pi `packages/codemode/src/`; Deep Agents JS `patch_tool_calls.ts` and `tool_exclusion.ts`; MAF `_file_access.py` edit and `_tools.py` validation; Agents JS sandbox filesystem capability edit strategy; Claude built-in tools reference page |
| K5 / S6 extension trust | Mastra mastracode plugin loader, `packages/editor` and deployer bundling; VoltAgent middleware, guardrails, triggers, actions and `planagent/`; DeepSeek Harness vendored loader and include patches against Cordis (K7); Qwen Code extension and skills loaders; Gemini CLI extension loader; trust model (signing, provenance, install-time execution) for Pydantic, Deep Agents and MAF; Codex hook execution isolation; Agents JS sandbox `memory` and `skills` capabilities; Claude plugins, skills and settings pages |
| R1 / R3 ledger and effects | VoltAgent `suspend-controller.ts` and `workflow/internal/`; pi `packages/durable/src/` atomicity and `requestId` dedupe (OBS-P3-002); OpenClaw SQLite schemas and session writer; opencode snapshot and revert; Pydantic `step_persistence/_store.py` and `_types.py`; Deep Agents LangGraph checkpointer and `stream.ts` (OBS-P5-002); MAF `FileHistoryProvider` and session registry; Codex `StateDbHandle` state database (*new*) |
| S1 / S2 / S3 / S7 sandbox and authority | Mastra and VoltAgent remote sandbox providers (`workspaces/*`, `sandbox-e2b`, `sandbox-daytona`, `sandbox-blaxel`); DeepSeek Harness `packages/interaction/user-approval/` end to end; Qwen Code bwrap/Landlock argv and classifier prompts (OBS-P4-004); Pydantic non-Linux mechanisms and bypass paths; Deep Agents providers (`daytona`, `deno`, `modal`, `quickjs`) and LangChain HITL middleware; MAF Python auto-reject (OBS-P5-004); Agents JS `agents-extensions/src/sandbox/*`; Codex `linux-sandbox/src/seccomp.rs` and `bwrap.rs`, the Windows restricted-token default, and the credential-broker egress path |
| T1 / E1 / E3 observability and evals | Mastra `experimentId` span lift and replay for evals; VoltAgent Langfuse and Vercel exporter mappings; Cordis `packages/core/src/logger.ts` and `logger-console`; pi `packages/evals/src/`; OpenClaw eval plugins (scan `extensions/`); Kilo `kilo-telemetry` payloads; Pydantic `pydantic_evals` and the semconv string; Deep Agents `internal/eval-harness/src`; MAF `python/packages/lab`; Codex `codex-rs/otel` semconv revision; Agents JS eval entry point (absence unconfirmed, *new*) |
| W1 subagents | Mastra `background-tasks/`, signals and agent-controller; DeepSeek Harness in-process spawn/fork persistence and parent links; Codex child policy inheritance in `multi_agents_v2/spawn.rs` |
| H1 / H2 hosting and protocols | DeepSeek Harness ACP `PROTOCOL_VERSION`; OpenClaw MCP and ACP revisions (`@modelcontextprotocol/sdk` 1.32.1, `acpx` 0.19.4, `@agentclientprotocol/sdk` 1.8.0); Pydantic AG-UI adapter; MAF A2A, AG-UI, `hosting-mcp` and `hosting-a2a` code; Codex `exec-server` schema and relay, and the `codex exec --experimental-json` approval path; Claude SDK-to-binary handshake (undocumented; OBS-P6-002) |
