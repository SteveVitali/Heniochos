# P4 — Audit opencode, Kilo CLI, Qwen Code and Gemini CLI (TS product harnesses)

**Stream:** P · **Kind:** research
**Researched:** 2026-10-20
**Author:** P4 worker (wave 1)
**Ledger rows covered:** P4
**Allocated REQ range:** REQ-POS-400 … REQ-POS-499
**Pins:**
- `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd` (A2 PIN-007, `code-audit`; clone `~/heniochos-audits/anomalyco__opencode`). This is the V2 tree: packages are 2.1.1, and the git tag `v2.1.1` sits 11 commits behind the pin (no GitHub release object). GitHub's latest release is V1 `v1.19.3`, which is not an ancestor.
- Baseline `anomalyco/opencode@66fdd51f0d6db8e47e876721c855ea155043b74c` (A2 PIN-091, `baseline-2026-08`; same clone, commit object and lazily fetched blobs).
- `Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d` (A2 PIN-008, `code-audit`; clone `~/heniochos-audits/Kilo-Org__kilocode`). The pin is the tag `v7.8.15`.
- `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (A2 PIN-009, `code-audit`; clone `~/heniochos-audits/QwenLM__qwen-code`). The newest stable CLI tag `v0.25.3` is an ancestor.
- `google-gemini/gemini-cli@b041de0171144b3dc7d31822196bc21761817ad0` (A2 PIN-010, `code-audit`; clone `~/heniochos-audits/google-gemini__gemini-cli`). The pin is `main` nightly 0.66. Releases `v0.64.0` and `v0.65.0` are on release branches, not ancestors.
- `SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5` (A2 PIN-047, the 2026-08 study, cited for refresh deltas only).
- Web pages: geminicli.com subagents and remote-agents docs, and the Google Developers blog post on the Antigravity transition (stamps in F25–F27).
- Package versions are read from manifests at the pins. No registry tarballs were fetched, so no `dist.shasum` is recorded.
- Standards rows used: MCP `2026-07-28`, ACP v1 and A2A v1.0.1 (`docs/research/A2_artifacts/standards-pins.csv`).

**Confidence overall:** medium. Every cited line was read at its pin, and nothing was built or run.
- The sandbox, permission, persistence, multi-agent and protocol slices were read closely.
- Loop and tool slices for Kilo and Gemini CLI are partial by design: Kilo inherits upstream V1, and Gemini CLI's open lineage continues in Qwen.
- Runtime claims about sandbox reach, cache sharing and recovery are static readings.
- The Gemini CLI pin is unreleased `main`.

## 0. Scope and method

- **Unit.** This note audits four TypeScript product harnesses across the nine vertical slices (CONVENTIONS §8.3). It answers the brief's product-specific questions:
  - opencode: server, permissions, edit cascade, LSP, model registry, Workerd SDK;
  - Kilo: the OS sandbox and auto mode;
  - Qwen: the ACP bridge, `qwen serve`, fork subagents, channels;
  - Gemini CLI: subagents, A2A, Antigravity.

  It refreshes the 2026-08 opencode dossier (§7) and closes with a cross-product delta table (§6) and a steal / avoid / integrate list mapped to A3 parts (§8).
- **Method.** Static reading at the A2 pins in shared partial clones. No build, test run, install or paid call. No subagent fan-out was used: a single worker read all four products. Three official web pages and the forge metadata were fetched for Gemini CLI and Antigravity.
- **Time-boxing (§8.4).** Per-product read windows come from `docs/planning/work/P4/progress.md` heartbeats and are stated under each slice table. Per-slice minutes were not separately stamped (`n/r`). Slices were marked `partial(timebox: …)` where this unit chose not to re-read inherited code. Kilo forks opencode V1, and Gemini CLI is the upstream of Qwen. Everything left unread is in "What I did not examine".
- **Local-only material.** `local-only-docs/coding-agent-harness-study/research/03-opencode.md` was not used. The public copy of the study at its A2 pin was read instead (§7).
- **Licence boundary.** opencode and Kilo are MIT. Qwen Code and Gemini CLI are Apache-2.0. No source-available trees were found. Antigravity CLI publishes no licence and no source (F27), so it is `docs-only`.

## 1. Answers in brief

1. **Slices and Heniochos parts.** §2.2, §3.2, §4.2 and §5.2 hold the per-product slice tables, and §6 is the delta table. The strongest material for Heniochos:
   - opencode V2's ledger-first session core: durable admission, one step per model call from reloaded history, per-aggregate sequenced events with replay-divergence checks, and a write-ahead execution claim with an at-least-once resume budget (F1, F3, F5, F6);
   - Kilo's OS sandbox and egress proxy (F14, F15) and its interactive-only escalation class (F16);
   - Qwen's fork-subagent split between *declared* and *granted* tools (F20), its ACP-fronting daemon (F18) and its multi-client approval mediator (F19);
   - Gemini CLI's explicit-completion subagent protocol (F25).
2. **opencode now (deltas against 2026-08).** It is a rewrite (V2, F1), summarised in §7.
   - **Server:** a managed loopback service with a generated credential and an Effect `HttpApi` of 144 operations (F10).
   - **Permissions:** `{action, resource, effect}`, last match wins, default ask, deny before saved project approvals, a plugin `evaluate` hook, still no OS sandbox (F7).
   - **Edit cascade:** down from 9 replacers to 3 stages (F9).
   - **LSP feedback:** **not implemented in V2** (TODOs in `edit`, `write` and file-mutation) (F9).
   - **Model registry:** a bundled `models.opencode.ai` snapshot plus a periodic fetch. Family prompts are declared internal plugins (F11).
   - **Workerd SDK:** the full graph in a Durable Object on DO SQLite, with inert local services and no execution plane until a workspace driver is supplied (F8).
3. **Kilo's sandboxed auto mode.** The sandbox and `--auto` are separate switches, both off by default (F14, F16).
   - **Enforced:** writes only to the project or worktree plus Kilo's own data roots; `.git` and Kilo's policy and config read-only; network denied when restricted, or allowlisted through an authenticated, SNI-checked, public-only proxy; environment minus `KILO_*` secrets (F14, F15).
   - **Mechanism:** Seatbelt on macOS, bubblewrap with Anthropic's seccomp helper on Linux, none on Windows. It fails closed, and file tools mutate through a confined worker (F14).
   - **Not enforced:** reads. Provider keys in the environment also pass through (F14).
   - **Coupling to auto:** `--auto` cannot approve sandbox escalation; the server accepts only interactive replies (F16).
4. **Qwen Code.** Each item has its own finding:
   - **ACP bridge and `qwen serve`:** an HTTP/SSE daemon (default `127.0.0.1:4170`) that spawns `qwen --acp` per workspace and multiplexes clients through `@qwen-code/acp-bridge`, with a bounded replay ring, `Last-Event-ID` and a workspace MCP pool (F18). Its authentication trusts loopback by default (F19).
   - **Fork subagents:** they reuse the parent's exact rendered system instruction, history and declared tools for cache sharing, restrict execution through a separate allowlist, and are capped at 200 turns (F20).
   - **Channels:** `ChannelBase` adapters for chat platforms, gated by sender and group policies with pairing, over ACP or daemon workers (F23).
   - **Also:** A2A inbound v1.0, with approvals kept at the owner (F23). AUTO mode with a fail-closed LLM classifier (F21). An opt-in Linux execution sandbox (F22).
5. **Gemini CLI and Antigravity.** Gemini CLI shipped subagents with isolated context, explicit `complete_task` and typed termination. Omitted tools inherit everything, contradicting the docs (F25). It also shipped A2A remote subagents on SDK 0.3.11 with REST, JSON-RPC and gRPC, plus an experimental A2A server at protocol 0.3.0 (F26). The Antigravity transition moves consumer users to a closed-source Go CLI that shares the Antigravity 2.0 harness. Gemini CLI continues for enterprise and API-key users (F27). For the field, the open Gemini lineage now lives mainly in Qwen, and the vendor's direction is "one server-side harness, many surfaces".

## 2. opencode dossier

### 2.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `anomalyco/opencode@d898c048ae85` (A2 PIN-007; default branch `dev`; commit 2026-10-20T20:27:03Z). Baseline for refresh deltas: `anomalyco/opencode@66fdd51f0d6d` (A2 PIN-091) |
| Release against pin | GitHub's "latest release" is `v1.19.3` (2026-10-16T12:31:52Z, `gh api repos/anomalyco/opencode/releases/latest`, 2026-10-20T23:21:04Z). It is on a separate V1 line and is not an ancestor of the pin. The pinned tree is **OpenCode V2**: packages are `@opencode/*` 2.1.1, and the git tag `v2.1.1` (2026-10-20T13:36:07Z, no GitHub release object, `gh api …/releases/tags/v2.1.1` → 404) is one release commit on top of the merge base, which is 11 commits behind the pin (`git rev-list --count`). Shipped-behaviour claims below are checked at `v2.1.1` where noted |
| Layout | V2 split: `packages/schema` → `core` and `protocol` → `server`; `client` (generated), `sdk` (composes client, core and server), `cli`, `tui`, `ai` (in-house provider runtime), `plugin`, `codemode`, `simulation`, `http-recorder`. The dependency direction is a documented rule (`anomalyco/opencode@d898c048ae85:AGENTS.md#L1-L2`, docs at pin). The V1 `packages/opencode` engine audited in 2026-08 is gone from this tree |
| Licence boundary | MIT (`LICENSE`). Hosted pieces (`console`, `function`, `infra`) sit in-tree but are severable, as in 2026-08 |
| Language and runtime | TypeScript on Bun, built on Effect 4 beta. Core still imports some `@ai-sdk/*` providers (`anomalyco/opencode@d898c048ae85:packages/core/package.json#L78-L108`) |
| Built or run | No. Static reading only |

### 2.2 Slice table

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | One durable `drain` per session: each step is one `llm.stream` call over reloaded history, with typed step outcomes, bounded retry and an optional per-agent step cap that ends in a tools-off summary step. There is no token or cost budget | `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L203-L241`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L267-L283`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L284-L323`, `anomalyco/opencode@d898c048ae85:packages/core/src/model-retry.ts#L22-L60` | `steps` unset (unbounded); 10 retries, 2–10 s gaps, retry-after capped at 15 min, at most 3 timeout retries | kernel, budget · steal typed outcomes and bounded retry; avoid an optional step cap with no cost cap | n/r |
| context/compaction | examined | One base system prompt plus an instruction baseline. Model-family prompt overrides are now internal plugins on the `context` hook. Compaction triggers when free space falls under max(15%, 16k); it keeps 15k tokens verbatim and supports provider-native compaction. Cache breakpoints come from a policy object | `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L93-L105`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L198-L236`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/optimize.ts#L16-L30`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/optimize.ts#L32-L62`, `anomalyco/opencode@d898c048ae85:packages/ai/src/cache-policy.ts#L5-L28` | auto on; keep 15 000 tokens | context, profiles · steal cache policy and declared model plugins | n/r |
| tools/ACI | examined | One tool registry for built-ins, plugins and MCP. Input is validated, repaired against the schema, then validated strictly. The edit cascade has three stages (exact, Unicode-normalised, trailing whitespace). The LSP feedback is a TODO. Output is capped at 2 000 lines or 50 KiB, with spill to a file. CodeMode is an `execute` interpreter over the tools | `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/edit.ts#L168-L188`, `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/edit.ts#L202-L206`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/tool-input-repair.ts#L7-L16`, `anomalyco/opencode@d898c048ae85:packages/core/src/tool-output.ts#L13-L14` | shell timeout 2 min (background: none) | tools · steal schema-guided repair and the CodeMode idea; note the LSP regression | n/r |
| permissions/sandbox | examined | In-process rules `{action, resource, effect}`, last match wins, default `ask`. Configured denies are checked before saved project-scoped approvals. A plugin `permission.evaluate` hook can change non-deny outcomes. There is no OS sandbox. An `Environment` driver seam routes file and process work to the local host or to a remote workspace | `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L87-L97`, `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L173-L189`, `anomalyco/opencode@d898c048ae85:packages/core/src/environment/environment.ts#L18-L35` | default `ask`; a missing agent means deny all; network unrestricted | authority, sandbox · steal deny-before-saved and the Environment seam; avoid in-process-only enforcement | n/r |
| persistence/events | examined | SQLite event log: per-aggregate `seq`, versioned event types, projections in the same transaction, replay-divergence detection. A durable inbox is separate from execution. A write-ahead execution claim gives at-least-once restart recovery with a durable 10-attempt budget | `anomalyco/opencode@d898c048ae85:packages/core/src/event/sql.ts#L4-L26`, `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L319-L356`, `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L357-L385`, `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L386-L411`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L33-L62`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L65-L99`, `anomalyco/opencode@d898c048ae85:AGENTS.md#L176-L184` | the local server keeps `events.persist` off unless set (workerd forces it on) | ledger, effects, scheduler · steal | n/r |
| extension surface | examined | Effect and Promise plugin APIs with `transform` hooks (11 domains) and runtime hooks (`aisdk`, `session.context/retry/compaction`, `permission.evaluate`, `shell`, `tool`). Plugins are in process. npm installs run with `ignoreScripts: true`, with no signing | `anomalyco/opencode@d898c048ae85:packages/plugin/src/README.md#L1-L10`, `anomalyco/opencode@d898c048ae85:packages/plugin/src/README.md#L65-L94`, `anomalyco/opencode@d898c048ae85:packages/plugin/src/README.md#L96-L124`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/module.ts#L98-L122`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/hooks.ts#L13-L19` | install scripts off | compose, trust · steal transform/reload editors; avoid in-process unsigned plugins | n/r |
| observability/eval hooks | examined | Effect spans per service method, exported over OTLP traces and logs only when `OTEL_EXPORTER_OTLP_ENDPOINT` is set. No GenAI semconv. Usage and cost are computed per step from catalog prices. `http-recorder` cassettes and the `simulation` backend are test aids, not an eval plane | `anomalyco/opencode@d898c048ae85:packages/util/src/observability/otlp.ts#L63-L100`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/step.ts#L246-L256`, `anomalyco/opencode@d898c048ae85:packages/http-recorder/README.md#L1-L5` | off | trace, testkit · steal cassette recorder; avoid non-semconv spans | n/r |
| multi-agent | examined | The `subagent` tool creates or continues a child session (`parentID`), in the foreground or background. Depth is limited (default 1) and each agent is permission-asserted. The child uses its own agent ruleset: there is no attenuation from the parent and no budget propagation. Children are recovered after a restart | `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/subagent.ts#L110-L135`, `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/subagent.ts#L136-L151`, `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/subagent.ts#L184-L199`, `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/subagent.ts#L200-L224`, `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L158-L163` | `experimental.subagent_depth` 1 | subagents · steal resumable child sessions; avoid unattenuated authority | n/r |
| protocols | examined | ACP agent (SDK 1.6.0, `protocolVersion: 1`, fork/list/resume/close). MCP client SDK 2.0.0 with a configurable negotiation: `legacy` (default, up to 2025-11-25), `auto` (probe 2026-07-28, then fall back) or pinned `2026-07-28`. HTTP API (144 operations in `protocol/openapi.json`) plus `/api/event`. AGENTS.md walk-up and SKILL.md discovery; no CLAUDE.md | `anomalyco/opencode@d898c048ae85:packages/cli/src/acp/service.ts#L119-L131`, `anomalyco/opencode@d898c048ae85:packages/schema/src/mcp.ts#L20-L24`, `anomalyco/opencode@d898c048ae85:packages/core/src/mcp/client.ts#L184-L199`, `anomalyco/opencode@d898c048ae85:packages/core/src/config/plugin/instruction.ts#L84-L88` | MCP `legacy` | expose, hosting, tools · integrate (host via ACP or HTTP); steal configurable MCP negotiation | n/r |

Minutes: per-slice wall-clock was not stamped separately (`n/r`). The opencode read window (orientation plus all slices plus the baseline re-reads) was 2026-10-20T23:19:34Z–23:27:32Z, about 8 minutes, from `progress.md` heartbeats and `date -u` stamps. That is well inside the §8.4 boxes.

### 2.3 Findings

### F1 — OpenCode V2 is a ground-up rewrite around a durable, event-sourced session core; the 2026-08 dossier describes a tree that no longer exists

**Claim:** At the pin, the V1 `packages/opencode` engine is gone. V2 splits `schema → core/protocol → server`, with `sdk` composing client, core and server. Its session core follows a written discipline:
- keep durable events minimal;
- admit prompts durably, separately from model execution;
- make each step "one explicit `llm.stream` call that continues from reloaded history".
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `anomalyco/opencode@d898c048ae85:AGENTS.md#L1-L2` states the package dependency direction. `anomalyco/opencode@d898c048ae85:AGENTS.md#L176-L184` (Session Core) states:
  - "Keep durable events minimal";
  - `session.inbox.enqueued` precedes an advisory `SessionExecution.wake`;
  - a reused inbox item ID is idempotent ("the first admission wins");
  - "Each step is one explicit `llm.stream` call … Do not add an in-memory tool loop";
  - the write-ahead execution claim "is a recovery marker, not clustered ownership, fencing, or an exactly-once guarantee".
- In code, `SessionRunner.drain` "Runs one local continuation from already-recorded Session history" and returns `Complete | Moved | Reloaded` (`anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/index.ts#L21-L40`).
- `CHANGELOG.md` is now "Release notes for OpenCode V2". v2.1.0 (2026-10-20) carries breaking renames of the provider replay data to `native` (`anomalyco/opencode@d898c048ae85:CHANGELOG.md#L1-L22`, docs at pin).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** GitHub's latest release is still V1 `v1.19.3`. Users of the "stable" channel may run V1, which the 2026-08 dossier describes. The README installs V2 from `opencode.ai/v2/install` (`anomalyco/opencode@d898c048ae85:README.md#L50-L54`, docs at pin).
**Implication for the spec:** For opencode, OL-060 coverage and every hosting adapter (H1) must name the V2 surfaces, or pin explicitly to V1. "Durable admission → advisory wake → step from reloaded history" is the closest public match to Heniochos's ledger-first kernel (R1, K1), and it is evidence that a production harness can run it.
**Outline delta:** CORRECTS landscape §2.1 row "opencode" (the described client/server engine is now V2, with a different package graph and session core) and EXTENDS landscape §3.1 (engine/UI split behind a protocol seam).

### F2 — The loop has typed step outcomes, bounded retry with a hookable decision, and an optional step cap, but no token, cost or wall-clock budget

**Claim:**
- `runStep` matches typed outcomes: `Completed`, `Retry`, `Continue` (an incomplete stream), `OutputLimit` (it fails after three consecutive `length` finishes), `Compacted` and `RecoverFull`.
- Retry is exponential (2 s, capped at 10 s per gap, 10 recurrences, jittered). Provider retry-after is capped at 15 minutes, timeouts get at most 3 retries, and a plugin `retry` hook may veto or reschedule.
- `Agent.Info.steps` is optional. When it is reached, the final request keeps the tool definitions for the cache but sets `toolChoice: "none"` and appends a "MAXIMUM STEPS REACHED" assistant message.
- No session token, cost or wall-clock budget exists.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L220-L241` covers the step cap and the `toolChoice: "none"` final step. `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L267-L283`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L284-L323` covers the outcome match and output-limit exhaustion.
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/max-steps.ts#L1-L16` is the summary prompt.
- `anomalyco/opencode@d898c048ae85:packages/core/src/model-retry.ts#L11-L36`, `anomalyco/opencode@d898c048ae85:packages/core/src/model-retry.ts#L38-L60` is the schedule and its caps. `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/retry.ts#L34-L53` lets the hook override the decision.
- `anomalyco/opencode@d898c048ae85:packages/schema/src/agent.ts#L31-L35` declares `steps: PositiveInt.pipe(optional)`.
- `grep -rln -iE 'maxCost|costLimit|budget|tokenBudget'` over `core/src`, `schema/src` and `server/src` found only reasoning-effort `budget_tokens` and media sizing (`anomalyco/opencode@d898c048ae85:packages/core/src/variant.ts#L10-L20`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** none found after the grep above. Restart recovery has its own 10-attempt budget (F5), but that budget does not bound a live run.
**Implication for the spec:** Steal the outcome taxonomy, including "incomplete stream → continue" and "output limit → bounded continuation", along with the capped retry-after and the hookable retry decision. Also steal "tools off but keep tool definitions for the cache" as the graceful step-limit exit. The step cap must not be the only budget: K1 still owns token, cost and wall-clock ceilings (consistent with P2 REQ-POS-200).
**Outline delta:** EXTENDS meta-plan §5 row 4 (execution envelope) with a second competitor that lacks cost budgets.

### F3 — Tool calls start concurrently as they stream, each in its own fiber, after a durable `Tool.Called` publication, with a workspace snapshot captured in parallel

**Claim:**
- Each non-provider-executed tool call is forked as soon as its `tool-call` event is published. Execution starts only after `Tool.Called` is durable.
- Tool outcomes go through `ToolOutput.truncate` before settlement.
- A start snapshot is captured while the provider request is in flight. Interruption cancels the tool fibers, and the final events stay uninterruptible.
- There is no per-tool concurrency classifier.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/step.ts#L73-L101` captures the start snapshot in parallel and gates on `toolChoice: none`. `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/step.ts#L103-L138` forks each call in `uninterruptibleMask` after `publisher.publish(event)`. `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/step.ts#L140-L159` interrupts and joins the tools.
- The publisher's concurrency invariant is per-source ordering, so consumers fold by id rather than global position (`anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/publish-llm-event.ts#L92-L104`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** none. `grep -n concurrency` over the runner found no tool-level concurrency limit.
**Implication for the spec:** "Durable call record before execution" is the checkpoint-before-side-effect rule (P2 REQ-POS-208) done right: it lives in the runner, not in an optional component. Unbounded parallel execution of streamed calls is the opposite of P2 F3's default-exclusive classifier, so Heniochos keeps the classifier and adopts the publish-then-fork ordering. Per-source ordering with id-based folding is a ledger design rule for R1.
**Outline delta:** EXTENDS OL-001 (competitor mechanism detail).

### F4 — Compaction reserves max(15%, 16k) of the window, keeps 15k recent tokens verbatim, retries overflow at shrinking sizes, and can delegate to provider-native compaction

**Claim:**
- Auto compaction is due when free space falls below `buffer`, which by default is the larger of 15% of the window and 16 000 tokens.
- It keeps the newest 15 000 tokens verbatim, referenced by `keepID`, beside a templated summary.
- On a provider "too long" rejection it aims at 70%, 50% and then 35% of the rejected size.
- A model whose `compaction.type` is `native` gets provider-native compaction instead of a summary agent.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L41-L63` defines the settings and the trigger and outcome types.
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L93-L105` holds `SHRINK_STEPS`, `RESERVE_MIN`, `RESERVE_SHARE` and the unknown-window default. Its comment cites the p99 step growth of about 22k tokens.
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L198-L236` sets the default `{auto: true, keep: 15_000}`, the manual-only behaviour when auto is off, and the native-versus-summary choice.
- The runner tries compaction before every step and once more on overflow (`anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L210-L219`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** The summary template and the "what survives" rules (L107–L185) were read by grep only.
**Implication for the spec:**
- Steal the empirically justified reserve (a share with a floor, sized from observed p99 step growth) and the shrinking overflow retry.
- Steal the summary that references kept messages by id, so history can be rebuilt.
- Make provider-native compaction a first-class strategy in K2.
**Outline delta:** CORRECTS the 2026-08 study (see §7 row R6).

### F5 — Restart recovery is a write-ahead execution claim plus a boot sweep that is explicitly at-least-once and spends a durable 10-attempt resume budget

**Claim:**
- `SessionRestart.resumeSuspendedSessions` resumes every session whose claim was never released. A crash, SIGKILL, isolate eviction or graceful shutdown all leave the same durable signature.
- The resume count is written durably *before* the resume runs. Above 10 attempts the session is terminalised with `Execution.Failed`.
- Otherwise a synthetic "continue after restart" message is appended.
- Interrupted tool parts are settled as `aborted` and carry an `executed` flag.
- The code states that recovery "is at-least-once: local coordination prevents concurrent drains, not repeated external side effects after a crash".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L33-L62`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L65-L99` (quotes at L46–L62; budget at L77–L91).
- `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L326-L354`, `anomalyco/opencode@d898c048ae85:packages/core/src/session/runner/llm.ts#L356-L379` settles stale compactions and tool calls.
- The workerd profile forces `events.persist: true` because "a runtime that dies without teardown cannot opt out of it" (`anomalyco/opencode@d898c048ae85:packages/server/src/workerd.ts#L54-L73`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** There are no idempotency keys on external effects (the authors' own disclaimer). Tests were not read.
**Implication for the spec:** This is direct evidence for REQ-POS-207 (P2): typed synthetic closers on resume. It adds two refinements: a durable resume budget counted before the attempt, and an explicit at-least-once statement that the effect seam (R3) must close with idempotency keys. Steal the `executed` flag on interrupted tool results.
**Outline delta:** EXTENDS landscape §3.2 (durability gap) with a production example of crash-consistent resume in a coding harness.

### F6 — The event log is per-aggregate sequenced, versioned, projected in-transaction and divergence-checked on replay

**Claim:**
- `event_sequence(aggregate_id, seq, owner_id)` and `event(id, aggregate_id, seq, type, data)` carry a unique `(aggregate_id, seq)` index.
- Publication runs the versioned projectors and the sequence bump in one SQLite transaction. Replaying an already-committed `seq` is a no-op only if id, versioned type, timestamp and upgraded payload all match; otherwise it dies with "Replay diverged".
- Out-of-order sequences and duplicate event ids are rejected.
- Event rows are stored only when `persist` is on, which the local server leaves unset by default. Projections are always written.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/event/sql.ts#L4-L26` defines the tables.
- `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L319-L341`, `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L342-L371` runs the transaction, the owner check and the replay-equality check. `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L372-L411` enforces the sequence and duplicate-id rules and runs the projectors.
- `anomalyco/opencode@d898c048ae85:packages/core/src/bus.ts#L200-L208` defaults `persist` to `?? false`, and the server option is `events.persist` (`anomalyco/opencode@d898c048ae85:packages/server/src/options.ts#L15-L25`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** With `persist` off, the authoritative record is the projection tables, not an event log. So "replay from the log" is not available locally by default.
**Implication for the spec:** R1 should adopt per-aggregate `seq`, versioned event types (`type.vN`), same-transaction projection and replay-equality checks. Heniochos should *not* make the event log optional: the ledger is the source of truth (A3), and projections are derived.
**Outline delta:** EXTENDS landscape §3.1 (convergence on event-sourced run records).

### F7 — Permissions are richer but still only in process: deny-first evaluation, project-scoped saved approvals, a plugin evaluate hook, and no OS sandbox

**Claim:**
- Rules are `{action, resource, effect}`, evaluated last-match-wins with default `ask`. A missing agent ruleset means deny everything.
- Configured (agent + session) denies are checked before saved approvals, so a saved "always" cannot override a deny.
- Saved approvals are project-scoped allow rules read from a store.
- A plugin `permission.evaluate` hook receives the computed effect and may change it for non-denied requests.
- The shell tool asserts one resource per parsed sub-command and authorises out-of-tree directories, then re-checks the working directory after approval.
- No Seatbelt, bubblewrap, Landlock or seccomp code exists in `core`, `server` or `cli`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L87-L97` is `findLast`, default `ask`. `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L148-L163`, `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L165-L189` covers saved rules, the configured merge, deny-first and the hook.
- `anomalyco/opencode@d898c048ae85:packages/core/src/permission.ts#L19` holds `missingAgentPermissions` (deny everything).
- `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/shell.ts#L117-L155` covers parse-derived resources, external authorisation and the post-approval re-check.
- `grep -rln -iE 'sandbox-exec|seatbelt|bwrap|bubblewrap|landlock|seccomp'` returned nothing.
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** The `Environment` seam can place execution in a remote workspace (F8), which could be a sandbox. No shipped driver was found.
**Implication for the spec:** Steal deny-before-saved and post-approval re-validation (S3). The hook that can flip `ask` to `allow` is a bypass path, so Heniochos's equivalent decision point must record who decided on the ledger. opencode remains a competitor without default OS enforcement.
**Outline delta:** CONFIRMS landscape §3.2 item 1 (only Codex has default OS isolation) and CORRECTS the 2026-08 study on approval scope (§7 row R2).

### F8 — The Workerd SDK runs the full opencode graph inside a Cloudflare Durable Object: DO SQLite storage, inert local services, precompiled plugins only, and a no-execution-plane spawner

**Claim:**
- `OpenCodeWorkerd.create` boots the embedded SDK on the `workerd` profile. The database runs on the injected `DurableObjectStorage` SQLite, and event persistence is forced on.
- The process spawner becomes `EnvironmentUnavailable`. Snapshot and Vcs are no-ops. FileSystem, FileSystemSearch and Pty die "until a remote sandbox backs them".
- Config arrives as a string, plugins are precompiled-only (no npm install or disk import), and stdio MCP fails like Shell.
- The typed SDK is served over an in-process fetch transport.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/sdk/src/workerd.ts#L15-L32`: "Suspended Sessions resume on boot … because a Durable Object can be evicted mid-turn with no teardown".
- `anomalyco/opencode@d898c048ae85:packages/server/src/workerd.ts#L19-L37` documents the profile. `anomalyco/opencode@d898c048ae85:packages/server/src/workerd.ts#L76-L89` is the replacement graph. `anomalyco/opencode@d898c048ae85:packages/server/src/workerd.ts#L109-L126` holds the unavailable filesystem layers.
- The `Environment` service binds either a local driver or `workspace.connect(location.workspaceID)` (`anomalyco/opencode@d898c048ae85:packages/core/src/environment/environment.ts#L18-L35`).
- A workspace driver implements `create`, `connect` and `suspendForIdle` with a persisted provider binding (`anomalyco/opencode@d898c048ae85:packages/core/src/workspace/driver.ts#L26-L48`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** No shipped remote workspace driver was found (`grep` for Daytona, E2B, Modal and Cloudflare sandbox in package sources found none outside tests and scripts). In the Workerd profile the agent therefore has model calls, MCP over HTTP and the database, but no workspace until an embedder supplies a driver. Cloudflare's own hosting of OpenCode was not examined (out of scope; P-stream Cloudflare unit).
**Implication for the spec:** This validates A3's split: Compute (the sandbox driver) is a separate plane from the harness, and a harness can run in an edge isolate with the workspace remote. Heniochos should steal four things:
- the `create/connect/suspendForIdle` workspace-driver seam with a persisted binding (S2);
- "inert-by-profile" service replacement;
- precompiled-only plugins in hosted profiles (S6);
- forced durability where no teardown is guaranteed (R1).
**Outline delta:** CONFIRMS landscape §2.1 "OpenCode 2.0 has a Workerd SDK (runs in Cloudflare DOs)" and EXTENDS it: the SDK ships with no execution plane.

### F9 — The edit cascade shrank from nine replacers to three stages, and LSP diagnostics after edits are not implemented in V2

**Claim:**
- The V2 `edit` tool matches the LF view in three stages: exact, then typographic-quote, dash and space normalisation, then per-line trailing whitespace. It maps offsets back so CRLF and mixed endings are preserved, and requires a unique match unless `replaceAll`.
- The file carries `TODO: Add LSP notification and diagnostics after LSP runtime exists`, and the same TODO appears in `write.ts` and `file-mutation.ts`, also at tag `v2.1.1`.
- The LSP config schema survives, but no LSP runtime exists in `core`, `server` or `cli`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/edit.ts#L164-L188` is the three-stage match view. `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/edit.ts#L202-L206` holds the TODOs (snapshot or undo, watcher events, LSP).
- `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/edit.ts#L219-L224` is the model-facing description of the cascade.
- `anomalyco/opencode@d898c048ae85:packages/core/src/file-mutation.ts#L131` and `anomalyco/opencode@d898c048ae85:packages/core/src/tool/plugin/write.ts#L44` hold the same TODO.
- `git show v2.1.1:packages/core/src/tool/plugin/edit.ts` has the TODO at L205.
- The baseline had nine replacers, a disproportionate-match refusal and LSP feedback (`anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L694-L729`, `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L731-L737`, `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L196-L201`).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** V1 (v1.19.3, the GitHub latest release) presumably still ships LSP feedback; that line was not read. Docs at `packages/web/src/content/docs/lsp.mdx` were not read.
**Implication for the spec:** "LSP feedback" is no longer an opencode differentiator at the V2 pin, so K3 and K6 should not cite it as such. The smaller cascade suggests the authors judged most fuzzy stages unnecessary. That is weak evidence for a small, predictable edit algorithm with an explicit unique-match rule.
**Outline delta:** CORRECTS landscape §2.1 row "opencode" ("LSP feedback, fuzzy edit cascade" is true of V1, not of the V2 pin).

### F10 — The server is a managed loopback service with a generated credential, signed pairing tokens and optional tunnelled remote access

**Claim:**
- The CLI elects a background server bound to `127.0.0.1` by default. A 256-bit random password is persisted in a 0600 config file.
- Pairing issues HMAC-signed session tokens keyed from the password, so rotating the password revokes them all.
- Remote access is opt-in through OpenTunnel, on a random 64-bit subdomain route.
- The API is an Effect `HttpApi` (`protocol/openapi.json`, 144 operations). It covers sessions (prompt, fork, move, revert stage and commit, inbox list, cancel and update), permissions, MCP and the event feed `/api/event`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/cli/src/server-process.ts#L71` (hostname default) and `anomalyco/opencode@d898c048ae85:packages/cli/src/services/service-config.ts#L164-L186` (route and password generation, 0600 write).
- `anomalyco/opencode@d898c048ae85:packages/server/src/auth.ts#L32-L66` (signed sessions) and `anomalyco/opencode@d898c048ae85:packages/cli/src/services/remote-tunnel.ts#L7-L13` (tunnel route rationale).
- `anomalyco/opencode@d898c048ae85:packages/protocol/src/groups/session.ts#L117-L137`, `anomalyco/opencode@d898c048ae85:packages/protocol/src/groups/session.ts#L156-L160`, `anomalyco/opencode@d898c048ae85:packages/protocol/src/groups/session.ts#L321-L360` and `anomalyco/opencode@d898c048ae85:packages/protocol/src/groups/event.ts#L44` (endpoints).
- `anomalyco/opencode@d898c048ae85:V2_HTTP_API_AUDIT.md#L1-L5` is an endpoint review checklist (docs at pin).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** The checklist shows the V2 API is still under review (dispositions Keep, Change, Remove or Experimental-only), so endpoint stability is not promised.
**Implication for the spec:** U4 (server) should adopt loopback-by-default, a generated persisted credential, password-derived revocable tokens and explicit opt-in remote access. H1's opencode adapter should target `session.prompt` plus `/api/event`, or ACP (F12).
**Outline delta:** EXTENDS landscape §3.1 (engine/UI split behind a protocol seam).

### F11 — Model conditioning is now declared as removable internal plugins, but it is still substring-keyed; the model catalog is a bundled snapshot plus a periodic fetch

**Claim:**
- Per-family system prompts are internal plugins on the `context`, `compaction` and `generate` hooks: `opencode.prompt.openai` (`gpt`), `.anthropic` (`claude`, append mode), `.kimi`, `.arcee` (`trinity`) and `.meta` (`muse`). Each matches by substring on the model id, and none applies to agents with a custom system prompt.
- The plugins that strip tools per family are defined but "disabled intentionally".
- The model registry decodes a bundled snapshot of `https://models.opencode.ai/api.json` as the boot floor and refreshes on top, with a digest check. Its URL, file, fetch and snapshot inputs are configurable.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/optimize.ts#L16-L30`, `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/optimize.ts#L32-L62` (matchers, the disabled tool plugins at L32–L49, the `Plugins` list at L62) and `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/optimize.ts#L64-L93` (hook wiring and the custom-prompt skip).
- `anomalyco/opencode@d898c048ae85:packages/core/src/models-dev.ts#L255-L292` (options, digest, default source, snapshot).
- Baseline: `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/system.ts#L27-L42` (substring chain in core, including `gemini-` and `codex` prompts).
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** none.
**Implication for the spec:** Moving the conditioning into named, removable plugins is a step toward "declare model-conditioned behaviour" (landscape §3.1 per-model profiles). Heniochos profiles (K4, I3) should go further. Matching should use catalog metadata, not id substrings. The applied profile id should be recorded on the ledger so evals can control for it.
**Outline delta:** CONFIRMS landscape §3.1 (per-model harness profiles).

### F12 — Protocol roles at the pin: ACP agent (v1, SDK 1.6.0), MCP client with selectable 2026-07-28 negotiation, AGENTS.md only, Agent Skills

**Claim:**
- `opencode acp` answers `initialize` with `protocolVersion: 1`, `loadSession` and session `close/delete/fork/list/resume`, HTTP MCP passthrough (no SSE) and a child-session-updates `_meta` capability, using `@agentclientprotocol/sdk` 1.6.0.
- The MCP client (`@modelcontextprotocol/client` 2.0.0) takes a `protocol` setting:
  - `legacy` (default): the initialize handshake, speaking revisions up to 2025-11-25;
  - `auto`: probes 2026-07-28 and falls back;
  - `2026-07-28`: required, or fail.
  It always advertises `roots` (deprecated in 2026-07-28, kept for legacy servers) and advertises elicitation when a handler exists.
- Instruction discovery walks up for `AGENTS.md` only (no `CLAUDE.md`). Skills are `SKILL.md` directories.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `anomalyco/opencode@d898c048ae85:packages/cli/src/acp/service.ts#L119-L131` and `anomalyco/opencode@d898c048ae85:packages/cli/package.json#L27`.
- `anomalyco/opencode@d898c048ae85:packages/schema/src/mcp.ts#L20-L24`, `anomalyco/opencode@d898c048ae85:packages/core/src/mcp/client.ts#L184-L199` and `anomalyco/opencode@d898c048ae85:packages/core/src/mcp/client.ts#L420-L425`.
- `anomalyco/opencode@d898c048ae85:packages/core/src/config/plugin/instruction.ts#L84-L92` and `anomalyco/opencode@d898c048ae85:packages/core/src/config/plugin/skill-scan.ts#L29`.
- `grep -rln 'CLAUDE.md'` over `core/src` found nothing.
**Retrieved:** 2026-10-20T23:21:04Z–2026-10-20T23:29:59Z
**Counter-evidence:** none. No A2A or AG-UI code was found in a grep over `packages/*/src`.
**Implication for the spec:** opencode's configurable negotiation is the best pattern seen so far for the MCP `2026-07-28` transition. Heniochos's MCP client (K3) should copy the three modes and record the negotiated revision on the ledger (P2 REQ-POS-222). H1 hosts opencode over ACP v1.
**Outline delta:** EXTENDS landscape §1 standards delta (MCP 2026-07-28 adoption is opt-in in a major client).

## 3. Kilo CLI dossier

### 3.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `Kilo-Org/kilocode@5cc65d1212b0` (A2 PIN-008; branch `main`; commit 2026-10-19T23:38:59Z). The pin *is* the tag `v7.8.15` (`git describe --tags` → `v7.8.15`), so pinned and shipped code are the same tree |
| Lineage | "Kilo CLI is a fork of opencode". All products (TUI, `kilo run`, `kilo serve`, VS Code, JetBrains) are clients of `packages/opencode` over HTTP and SSE (`Kilo-Org/kilocode@5cc65d1212b0:AGENTS.md#L45-L52`, docs at pin). The engine is the upstream **V1-line** loop (`while (true)` at `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1555`). It is partly merged with an earlier snapshot of upstream's V2 `packages/core`, `schema`, `protocol` and `server` as `@opencode-ai/*` workspace dependencies (`Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L37`) |
| Licence boundary | MIT, with copyrights for Kilo Code (2026) and opencode (2025) (`LICENSE`). No source-available tree was seen |
| Kilo-specific packages | `kilo-sandbox`, `kilo-gateway`, `kilo-telemetry`, `kilo-memory`, `kilo-indexing` (LanceDB), `kilo-vscode` (Agent Manager), `kilo-jetbrains`, `kilo-docs` |
| Built or run | No. Static reading only |

### 3.2 Slice table

Kilo inherits most slices from the upstream V1-line engine that the 2026-08 study audited at `anomalyco/opencode@66fdd51f0d6d`. Under the §8.4 box, this audit read only Kilo's deltas in those slices and spent its time on the sandbox, which is the unit question.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | partial(timebox: inherited V1 `SessionPrompt` loop not re-read; only the fork point was located) | Upstream V1 `while (true)` prompt loop | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1555` | as V1 | kernel · n/a | n/r |
| context/compaction | partial(timebox: `kilo-memory`, `kilo-indexing` and the V2-core system-context registry were not read) | Adds memory and semantic indexing packages. Carries upstream's design doc for a "System Context Registry" with context epochs and mid-conversation system messages | `Kilo-Org/kilocode@5cc65d1212b0:CONTEXT.md#L1-L40` (docs at pin) | not examined | context · discovery for K2 | n/r |
| tools/ACI | partial(timebox: tool set inherited; only the sandbox decorations were read) | Every tool runs through `SandboxPolicy.executeTool` or `executeMcp`. The file tools' writes go through a sandboxed worker | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L601-L640`, `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/filesystem.ts#L107-L132` | — | tools, sandbox · steal | n/r |
| permissions/sandbox | examined | Opt-in OS sandbox (Seatbelt on macOS, bubblewrap on Linux, none on Windows) that fails closed. It confines writes, makes `.git` and Kilo's own policy and config read-only, and denies network by default, with an authenticated SNI-checked allowlist proxy. Reads are not confined. Escalation needs an interactive human | see F14–F16 | `sandbox.enabled` false; when enabled, network `deny` | sandbox, egress, authority · steal | n/r |
| persistence/events | partial(timebox: inherited; not re-read) | Upstream V1 storage plus Kilo session import and export, cloud sessions and resume overlays | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L37` | as V1 | ledger · n/a | n/r |
| extension surface | partial(timebox: plugin loader not re-read) | Upstream plugin hooks. Kilo marketplace and skills directories exist under `src/kilocode/` | `Kilo-Org/kilocode@5cc65d1212b0:AGENTS.md#L72` | as V1 | trust · n/a | n/r |
| observability/eval hooks | examined | PostHog product analytics, **on by default** unless `experimental.openTelemetry: false` or `KILO_TELEMETRY_LEVEL` is set to something other than `all` | `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-telemetry/src/client.ts#L9-L13`, `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-telemetry/src/telemetry.ts#L91-L94`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/cli/setup.ts#L97-L103` | on | trace · avoid | n/r |
| multi-agent | partial(timebox: Agent Manager not read) | Upstream task subagents. The VS Code "Agent Manager" orchestrates multiple sessions in git worktrees. Sandbox policy is inherited by children by intersection | `Kilo-Org/kilocode@5cc65d1212b0:AGENTS.md#L52`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L466-L490` | — | subagents, sandbox · steal intersecting inheritance | n/r |
| protocols | partial(timebox: ACP and MCP code inherited) | ACP agent (`protocolVersion: 1`, SDK 0.21.0); MCP client SDK 1.31.0 | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/acp/service.ts#L115`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L72`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L109` | — | hosting · integrate via ACP | n/r |

Minutes: `n/r` per slice. The Kilo read window was 23:27:32Z–23:34:01Z (heartbeat), about 6 minutes, almost all of it on the sandbox.

### 3.3 Findings

### F13 — Kilo is a V1-line opencode fork with a mechanical overlay discipline, so its non-sandbox slices track upstream V1, not V2

**Claim:**
- Kilo keeps upstream's `packages/opencode` engine: the V1 `SessionPrompt` loop, `@modelcontextprotocol/sdk` 1.31.0 and `@agentclientprotocol/sdk` 0.21.0.
- It adds Kilo code under `kilocode`-named paths and marks every edit to a shared upstream file with `kilocode_change` markers, which CI checks.
- It also consumes a July-2026 snapshot of upstream's V2 core packages.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:AGENTS.md#L45-L52` (products are clients of `packages/opencode`, "Fork of upstream OpenCode").
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L72` (ACP SDK 0.21.0) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/package.json#L109` (MCP SDK 1.31.0).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1555` (V1 loop).
- `kilocode_change` markers in shared files, for example `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/permission/index.ts#L146-L155`.
- `git log -1 -- CONTEXT.md` gives 2026-07-30 for the V2 design doc carried in-tree.
**Retrieved:** 2026-10-20T23:27:32Z–2026-10-20T23:34:01Z
**Counter-evidence:** The V2 core packages are partly wired in (session import and resume, sandbox state), so the "V1-line" label is approximate.
**Implication for the spec:** For hosting (H1), opencode and Kilo are two adapters with diverging protocol stacks. Kilo's ACP SDK 0.21.0 and opencode's 1.6.0 both answer ACP v1. The fork-overlay discipline (named overlay directories plus CI-checked markers) is a useful pattern for Heniochos's own downstream compositions (U5).
**Outline delta:** CONFIRMS landscape §2.1 "Kilo CLI (opencode fork)". EXTENDS it: the fork tracks the V1 engine.

### F14 — The sandbox confines writes and network, not reads, through generated Seatbelt or bubblewrap policies, and fails closed

**Claim:**
- With the sandbox enabled, every tool execution runs under a `Profile`:
  - writes are allowed only to the project directory or worktree, Kilo's own data, cache, config, state, tmp, bin, log and repos roots, and configured extra paths;
  - writes are always denied to Kilo's sandbox store, preference and global config roots, and to any path component named `.git`;
  - network mode is `deny`, `proxy` or `allow`;
  - an environment denylist removes only Kilo's own config and server credentials (`KILO_*`) and points `TMPDIR` at Kilo's tmp.
- macOS generates an SBPL policy for `/usr/bin/sandbox-exec` with `(allow file-read*)` ("reads are not confined"). Linux runs bubblewrap with `--ro-bind / /`, writable `--bind`s, read-only binds over protected paths, `--unshare-user --disable-userns --unshare-pid`, and `--unshare-net` unless the network is `allow`.
- An unavailable backend (Windows, or a missing binary) is a `PermissionDenied` failure, not a fallback.
- In-process file tools check the path in-process and then perform the mutation in a child worker confined by the same backend with the network off.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/profile.ts#L1-L29` (profile shape) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L228-L250`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L251-L279` (profile construction: allow, deny, `.git`, environment denylist).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/seatbelt.ts#L34-L60` (SBPL; L55 is the read-allow comment) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/seatbelt-network.ts#L4-L21`.
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L163-L199` (bwrap argv).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/backend.ts#L39-L61`, `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/backend.ts#L63-L95` (platform selection, fail-closed `unsupported`, environment filter) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L601-L628` (per-tool gate, fail if unsupported).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/context.ts#L40-L64` (in-process deny-then-allow check) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/mutation.ts#L142-L152` (confined, offline mutation worker).
- The docs at pin say the same. The sandbox is "disabled by default" and "does not restrict filesystem reads". Windows is unsupported, and an unenforceable policy is refused, not silently relaxed (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L8-L13`). `.git` is always read-only, and the global config root is read-only "so a sandboxed command cannot widen network or write authority for a later session" (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L117-L123`).
**Retrieved:** 2026-10-20T23:27:32Z–2026-10-20T23:34:01Z
**Counter-evidence:**
- Derivation: `environment()` forwards the launch environment minus the `KILO_*` denylist (`backend.ts#L54-L61`). Provider API keys present in the parent environment therefore reach sandboxed commands, and a command that can read them can exfiltrate them whenever the network is `allow` or an allowlisted host accepts data. The docs concede the general point: the sandbox "is not a provider privacy control" (`sandboxing.md#L65-L68`).
- Not run: whether Seatbelt resolves symlinked or firmlinked paths as the policy assumes.
**Implication for the spec:** This is the most complete *opt-in* local sandbox among the P4 products, and a near-template for S1. Five properties to keep:
- the profile vocabulary (allowWrite, denyWrite, denyNames, network mode, environment);
- fail-closed refusal;
- protecting the harness's own policy and config from the sandboxed process, so authority cannot be widened for a later session;
- `.git` read-only, with escalation for git mutations;
- routing in-process file mutations through a confined worker, so in-process tools cannot bypass the OS boundary.

Heniochos must add what Kilo lacks: read scoping (or at least a secrets denylist), an allowlist environment, and a default-on mode (P2 REQ-POS-209, REQ-POS-211).
**Outline delta:** CORRECTS landscape §2.1 row "Kilo CLI". "Workspace-only writes" is wrong: Kilo's own data, cache, state, tmp, bin, log and repos roots are writable too. When enabled, network is denied by default, not optionally. Reads are unconfined, Windows is unsupported, and the mode is off by default. CONFIRMS landscape §3.2 item 1 (opt-in only).

### F15 — Allowlisted egress is an authenticated loopback proxy that checks the exact authority, TLS SNI and public-only DNS resolution, and project config can only tighten it

**Claim:**
- When `allowed_hosts` is non-empty under network restriction, Kilo keeps direct sockets blocked:
  - Seatbelt permits only `localhost:<proxyPort>`;
  - Linux uses an unshared network namespace with a relay and a seccomp filter vendored from `@anthropic-ai/sandbox-runtime`.
- Egress goes through a proxy that:
  - requires a per-start random token;
  - accepts `CONNECT` only for an exact allowlisted `host:port`;
  - requires the TLS ClientHello's SNI to match the host before tunnelling;
  - rejects any destination whose DNS answers include a non-public address.
- Project-local config may only enable the sandbox or set the network to `deny`. Hosts and writable paths come from global config only.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/proxy.ts#L90-L127` (token, 407 and 403 responses, ClientHello gate) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/proxy.ts#L143-L164` (dial after SNI inspection).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/destination.ts#L54-L76` (public-unicast-only resolution).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/seatbelt-network.ts#L8-L15` and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/src/bubblewrap.ts#L172-L185` (proxy-mode relay and seccomp).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-sandbox/package.json#L21-L24` (dependency on `@anthropic-ai/sandbox-runtime`; root catalogue pins 0.0.63, `Kilo-Org/kilocode@5cc65d1212b0:package.json#L37`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/config.ts#L19-L37`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/config.ts#L39-L60` (defaults, mode resolution, `scope()` tightening rule).
- The docs say an allowlisted destination "is an egress route, not tenant, organization, … or data-loss-prevention isolation" (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L152-L157`).
**Retrieved:** 2026-10-20T23:27:32Z–2026-10-20T23:34:01Z
**Counter-evidence:** The docs list unblocked paths: provider inference traffic, MCP prompt retrieval and filesystem reads (`sandboxing.md#L142-L150`). Plain-HTTP forwarding (proxy.ts L190–L210) was read by grep only.
**Implication for the spec:** S4 (egress) should adopt this design almost verbatim:
- default deny;
- an authenticated local proxy as the only route;
- an exact `host:port` allowlist;
- SNI binding for `CONNECT`;
- public-only resolution against rebinding and SSRF.

Layered config should "only tighten" (project config cannot widen global grants), which belongs in the I3 and S3 profile-merge rules.
**Outline delta:** EXTENDS landscape §2.1 row "Kilo CLI" (the egress mechanism) and landscape L10 (Kilo reuses Anthropic's `sandbox-runtime` seccomp helper).

### F16 — "Auto mode" auto-approves everything not denied, but sandbox escalation and skill-shell batches can be approved only by an interactive human, and the server enforces this

**Claim:**
- `kilo run --auto` replies `once` to every `permission.asked` for tracked sessions.
- It explicitly rejects requests marked `sandboxEscalation` or `skillShell`, because "the server ignores non-interactive approvals".
- The server's `reply` refuses any non-reject answer to those requests unless `interactive === true`. Saved or session rules never "cover" them, and they always force an ask.
- A shell call with `escalate` that mutates git raises a `sandbox_escalation` ask. An approved escalation runs that one call unrestricted.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/cli/cmd/run.ts#L256-L260` (`--auto`, "dangerous!") and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/cli/cmd/run.ts#L944-L962` (reject escalations, approve the rest once).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/permission/index.ts#L146-L155` (never covered), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/permission/index.ts#L216-L223` (force ask, hard-ruleset veto) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/permission/index.ts#L293-L304` (refuse non-interactive approval).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/shell.ts#L437-L449` (git-mutation escalation ask) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L634-L636` (`executeEscalated`).
- The docs say the sandbox "can reduce the risk of auto-approving selected routine commands" but "does **not** make **Allow Everything** safe" (`Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-docs/pages/getting-started/settings/sandboxing.md#L59-L63`).
**Retrieved:** 2026-10-20T23:27:32Z–2026-10-20T23:34:01Z
**Counter-evidence:** `interactive` is a client-asserted flag on the reply. A malicious or buggy client that sets it can still approve. This is not attested human presence.
**Implication for the spec:** Authority (S3) and the decision point (A3 F5) should carry an approval class. "Widening beyond the sandbox" approvals are a class that an unattended policy or an auto-approver can never satisfy, and the gate is enforced server-side, not in the client. The approval record should say whether a human or a policy decided. Stronger presence attestation (for example a local OS prompt) is an open question for S7.
**Outline delta:** CORRECTS landscape §2.1 row "Kilo CLI" ("OS-sandboxed auto mode"). The sandbox and auto-approval are separate switches, both off by default. Their coupling is that auto mode cannot escalate out of the sandbox.

### F17 — Kilo ships default-on PostHog product analytics

**Claim:** `Telemetry.init` enables the PostHog client (`https://us.i.posthog.com`) unless `KILO_TELEMETRY_LEVEL` is set to something other than `all`, or the global config sets `experimental.openTelemetry: false`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-telemetry/src/client.ts#L9-L13` (host; `enabled = true`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-telemetry/src/telemetry.ts#L91-L94` (level override).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/cli/setup.ts#L97-L103` (`enabled: cfg.experimental?.openTelemetry !== false`).
**Retrieved:** 2026-10-20T23:27:32Z–2026-10-20T23:34:01Z
**Counter-evidence:** Event content was not read (`events.ts`). Whether prompts or code are sent is UNVERIFIED.
**Implication for the spec:** A hosting adapter for Kilo (H1, H3) must set `KILO_TELEMETRY_LEVEL` to a non-`all` value in the child environment. This supports P2 REQ-POS-215 (no default off-machine telemetry).
**Outline delta:** EXTENDS landscape §2.1 row "Kilo CLI".

## 4. Qwen Code dossier

### 4.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `QwenLM/qwen-code@82bd240ad0d3` (A2 PIN-009; branch `main`; commit 2026-10-20T18:16:16Z) |
| Release against pin | The manifest's "latest release" (`sdk-typescript-v0.1.21`) is a per-package tag. The newest stable CLI tag is `v0.25.3` (2026-10-19T05:52:53Z), an ancestor of the pin. Newer are `v0.25.4-preview.0` and `v0.25.4-preview.1`. Packages at the pin say `0.25.3`. Shipped-behaviour claims were not re-checked at the tag (`unreleased at pin` risk is small: about one day) |
| Lineage | Gemini CLI fork (Apache-2.0 headers, a `geminiChat.ts` and `geminiContentGenerator` in `packages/core/src/core`), now heavily diverged |
| Layout | `packages/cli` (TUI, `--acp`, `serve`), `core`, `acp-bridge`, `channels/*` (DingTalk, Feishu, Telegram, WeChat, WeCom, QQ bot, email, GitHub, GitLab), `sdk-typescript`, `sdk-python`, `sdk-java`, `web-shell`, `vscode-ide-companion`, `zed-extension`, `managed-agent-server`, `desktop`, `browser-use`, `cua-driver` |
| Licence boundary | Apache-2.0 (`LICENSE`) |
| Provenance caution | Several code comments attribute constants to another product's source files, for example "Matches claude-code's AUTOCOMPACT_BUFFER_TOKENS (autoCompact.ts:62)" (`QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatCompressionService.ts#L118-L124`) and "Matches claude-code's fork cap of 200" (`QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L39-L42`). P4 did not and will not examine where these came from (CONVENTIONS §8.6). Heniochos must not adopt those constants on the strength of these comments |
| Built or run | No. Static reading only |

### 4.2 Slice table

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | partial(timebox: `client.ts` is 6 168 lines; only the budget and exit paths were read) | Gemini-lineage `sendMessageStream` recursion, capped at `MAX_TURNS` 100 per send, plus an optional max-session-turns and session-token limit with typed events. Turn budgets come from a user directive (`+500k`) | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/client.ts#L223`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/client.ts#L4480-L4505`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/client.ts#L4545-L4567`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/turn-budget.ts#L7-L20` | session limits off (0) | kernel, budget · steal the user-sized turn budget shared with workflows | n/r |
| context/compaction | examined | Three-tier ladder (warn, auto, hard). Auto at the lower of 85% and window − 13k − 20k reserve. Summary output is capped at 20k and clamped to the window. A circuit breaker handles consecutive failures. Microcompaction exists | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatCompressionService.ts#L49-L69`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatCompressionService.ts#L71-L98`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatCompressionService.ts#L103-L138` | auto on | context · steal the window-clamped summary budget | n/r |
| tools/ACI | examined | Concurrency-safe kinds run in parallel batches, and unknown tools run sequentially, failing closed. The edit tool does exact replace with line-ending and line-based normalisation and `replace_all`. Truncation at 25 000 characters or 1 000 lines, with a 200 000 batch budget | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/coreToolScheduler.ts#L1608-L1638`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/core/coreToolScheduler.ts#L1639-L1654`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/edit.ts#L321-L348`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/config/config.ts#L988-L995` | — | tools · steal a classifier keyed by kind and args | n/r |
| permissions/sandbox | examined | Rule-based permission manager plus an AUTO mode: an acceptEdits fast path, a safe-tool allowlist, then a two-stage LLM classifier that fails closed, with denial tracking. A Linux-only per-tool execution sandbox (bwrap or Landlock, read-only or workspace-write, network open or closed, enforcement `full` or `partial`), settable only from operator scopes. The legacy whole-CLI sandbox uses Docker, Podman or `sandbox-exec` | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/autoMode.ts#L6-L18`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/classifier.ts#L9-L18`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L32-L53`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/config/settingsSchema.ts#L2940-L2950` | execution sandbox unset (off) | authority, sandbox · steal operator-only scope and the enforcement report; evaluate the classifier as a decision provider | n/r |
| persistence/events | examined | Append-only JSONL chat records under `~/.qwen/tmp/<project_id>/chats/`, as a `uuid`/`parentUuid` tree with a per-record `provenance`. A writer lease exists. The daemon event bus has monotonic ids, a bounded replay ring and `Last-Event-ID` resume | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatRecordingService.ts#L278-L296`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/services/chatRecordingService.ts#L1144-L1157`, `QwenLM/qwen-code@82bd240ad0d3:packages/acp-bridge/src/eventBus.ts#L12-L13` | — | ledger · steal record provenance | n/r |
| extension surface | partial(timebox: extension loader and skills not read) | 24 hook events, Claude-Code-style names plus extras (`PostToolBatch`, `PermissionDenied`, `InstructionsLoaded`, `PostWrite`, …), with cgroup-confined hook commands. Extensions, skills, MCP | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/hooks/types.ts#L20-L50`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/hooks/types.ts#L51-L80` | — | instructions, compose · integrate hook-name compatibility | n/r |
| observability/eval hooks | examined | OTel with GenAI semconv attributes (`gen_ai.input.messages`, `gen_ai.tool.definitions`, `gen_ai.request.*`) through an OTLP endpoint. Separately, usage statistics are **on by default**, sent to an Aliyun RUM host | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/detailed-span-attributes.ts#L104-L126`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/config.ts#L35-L43`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/qwen-logger/qwen-logger.ts#L82` | usage stats on | trace · steal semconv spans; avoid default usage upload | n/r |
| multi-agent | examined | Subagents run in the background by default. A **fork** subagent inherits parent history and the parent's exact rendered system instruction, with byte-identical tool declarations for cache sharing. Execution is narrowed by an allowlist rather than by removing declarations. There is an ALS recursive-fork guard and a 200-turn cap for detached forks | `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L14-L42`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L44-L63`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/runtime/agent-core.ts#L596-L612`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/agent.ts#L1040-L1044` | fork turn cap 200 | subagents, context · steal | n/r |
| protocols | examined | ACP agent (`qwen --acp`, SDK ^0.14.1). `qwen serve` is an HTTP/SSE daemon that multiplexes clients onto `qwen --acp` children per workspace through `acp-bridge`, with multi-client permission mediation. A2A inbound (Agent Card, `POST /a2a/v1`, version `1.0`). MCP SDK ^1.30.0. Channels. `QWEN.md` default, with `AGENTS.md` configurable | `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/00-index.md#L65-L81`, `QwenLM/qwen-code@82bd240ad0d3:packages/acp-bridge/src/spawnChannel.ts#L553-L556`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L8-L17`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/package.json#L44-L48` | loopback `127.0.0.1:4170`, token optional on loopback | expose, hosting, interop · steal | n/r |

Minutes: `n/r` per slice. The Qwen read window was 23:34:06Z–23:38:32Z (heartbeat), about 4 minutes, including writing the section.

### 4.3 Findings

### F18 — `qwen serve` is an HTTP/SSE daemon over ACP: it spawns one `qwen --acp` child per workspace and multiplexes many clients through an ACP bridge

**Claim:**
- `qwen serve` listens on `http://127.0.0.1:4170` by default. Clients speak HTTP and SSE to it.
- The daemon's `@qwen-code/acp-bridge` speaks ACP JSON-RPC over stdio to a `qwen --acp` child that hosts one workspace's agent runtime. The default channel factory spawns `process.execPath <cli> --acp`; an in-memory channel serves tests.
- The bridge owns:
  - session multiplexing, with scope `single` (default) or `thread`;
  - a per-session `EventBus` with monotonic ids, a bounded replay ring and per-subscriber backpressure, so `Last-Event-ID` reconnects resume;
  - a workspace-scoped MCP transport pool, which shares one transport per server and config fingerprint, with budget guardrails.
- Zed bypasses the daemon and launches `qwen --acp` directly.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L1-L11` (stage 1 of the daemon design; default base URL; typed event schema; `v1` protocol).
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/00-index.md#L65-L81` (ACP between the bridge and the child, "not the HTTP protocol that clients use"; channel factory; EventBus; MCP pool; session scope).
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/00-index.md#L107-L108` (Zed bypass; `--no-http-bridge` still falls back).
- `QwenLM/qwen-code@82bd240ad0d3:packages/acp-bridge/src/spawnChannel.ts#L553-L556` (spawn `--acp`) and `QwenLM/qwen-code@82bd240ad0d3:packages/acp-bridge/src/eventBus.ts#L12-L13` (bounded ring for `Last-Event-ID`).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** The protocol reference is 4 492 lines. Only its head, the authentication section and the route index were read. The event schema (`daemon/09-event-schema.md`) was not read.
**Implication for the spec:** This is a production instance of the A3 pattern "host a harness as an ACP participant and front it with your own HTTP/SSE session API". It is the same seam H1 and H2 need, built by the harness vendor itself. H1 can host Qwen either at the ACP child (`qwen --acp`, a simple stdio adapter) or at the daemon (multi-client, with replay). Steal the bridge's per-session bounded replay ring with `Last-Event-ID` (U4) and the workspace-scoped MCP transport pool (K3).
**Outline delta:** CONFIRMS landscape §2.1 row "Qwen Code" ("`qwen serve` HTTP/SSE daemon over ACP") and EXTENDS it with the per-workspace child topology.

### F19 — The daemon's authentication is loopback-trusting by default, with careful hardening switches; permission prompts are mediated across clients by policy

**Claim:**
- On the loopback default with no token, the bearer header is optional and the primary listener has "full operator API authority".
- A non-loopback bind with no configured token generates an ephemeral bearer. `--require-auth` extends the token requirement to loopback and `/health`.
- Browser `Origin` requests are refused by default. `--allow-origin '*'` refuses to boot without a resolved token.
- Channel webhooks use their own shared secret.
- Pending tool approvals are resolved across connected clients by a mediator policy: `first-responder`, `designated`, `consensus` or `local-only`, each with a timeout outcome.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L13-L31` (token rules, loopback authority, `--require-auth`, `/health` exemption) and `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L33-L36` (Origin wall, `*` boot refusal).
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/00-index.md#L76` (mediator policies) and `QwenLM/qwen-code@82bd240ad0d3:packages/acp-bridge/src/permissionMediator.ts#L92-L123` (resolution types: `first-responder`, `designated-originator`, `consensus-quorum`, `local-only-loopback`, `timeout`).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** Any local process can drive a token-less loopback daemon with operator authority, which includes code execution as the daemon user. The docs say so for the cross-origin case (L36).
**Implication for the spec:** U4 should prefer opencode's default (a generated credential even on loopback, F10) over Qwen's (token optional on loopback). The multi-client approval mediator is a real requirement once several surfaces (TUI, web, chat channel) watch one run. Heniochos's decision point (S3) should define first-responder, designated, quorum and local-only policies with a typed timeout outcome, and record the resolver identity on the ledger.
**Outline delta:** EXTENDS landscape §3.1 (engine/UI split) with multi-client approval semantics.

### F20 — Fork subagents share the parent's prompt cache by reusing its exact rendered system instruction, history and tool declarations, and restrict execution separately

**Claim:**
- `subagent_type: "fork"` creates a child with these properties:
  - its system instruction is the parent's exact rendered `systemInstruction` (`renderedSystemPrompt`);
  - it is seeded from the parent's conversation history, with a bounded window that skips synthetic prefixes;
  - its tool declarations stay byte-identical to the parent's, so the provider prompt cache is reused.
- What a fork may *execute* is narrowed by a separate allowlist (`fork_tools`). It fails closed to deny-all when a main-session-only tool must be stripped from an "unrestricted" set.
- Nested forks are refused through an `AsyncLocalStorage` marker, because the `agent` tool stays declared for cache parity.
- Detached forks are capped at 200 turns.
- The tool description tells the model "Forks are cheap because they share your prompt cache. Don't set `model` on a fork".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L14-L42`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L44-L63` (explicit selection, bubble approval mode, turn cap, recursive-fork guard and its rationale).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/fork-subagent.ts#L65-L99` (cache-identical declarations versus a fail-closed execution allowlist).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/runtime/agent-core.ts#L596-L612` (`renderedSystemPrompt` → "byte-identical cache prefix").
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/agent.ts#L270-L280` (`fork_tools` keeps declarations unchanged) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/tools/agent/agent.ts#L1040-L1044` (model-facing guidance).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** No measurement of cache-hit rates was found or run. The claim that forks are "cheap" is the vendor's (`vendor-claim` for the cost effect).
**Implication for the spec:** This is the key pattern for W1 (subagents) and K2 (context). Two things are separated:
- *advertised* capability (part of the cache key, so kept identical);
- *granted* capability (enforced at execution).

The authority broker (S3) must therefore enforce tool grants at execution time, never by editing the declared schema. This matches P2 REQ-POS-210 ("checked at execution rather than in tool schemas"). Fork-versus-fresh is a declared spawn mode with different cost and isolation properties, and the ledger should record which was used.
**Outline delta:** CONFIRMS landscape §2.1 row "Qwen Code" ("fork-subagents sharing prompt cache") and EXTENDS it with the declared-versus-granted split.

### F21 — AUTO approval is a three-layer filter ending in a two-stage LLM classifier that fails closed, with denial-tracking caps

**Claim:**
- AUTO mode applies only when the rule-based PermissionManager returned `default` (no rule matched):
  - (1) edits and writes inside the workspace are auto-allowed;
  - (2) an allowlist of built-in read-only tools is auto-allowed (MCP tools are excluded);
  - (3) otherwise an LLM classifier decides.
- The classifier has two stages: a fast `shouldBlock` with `max_tokens` 32 and a 10 s timeout, then an optional 30 s review.
- Any non-abort failure, such as an API error, timeout, schema failure or context overflow, yields `shouldBlock=true, unavailable=true`.
- Consecutive and total denial or unavailable counts escalate to the user.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/autoMode.ts#L6-L18` (layers and precedence) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/autoMode.ts#L66-L75` (safe-tool allowlist, MCP excluded).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/classifier.ts#L9-L18` (stages, fail-closed) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/classifier.ts#L43-L46` (timeouts).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/permissions/denialTracking.ts#L11-L35` (consecutive and total caps).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** The classifier's prompts and its accuracy were not examined. An LLM judge is itself injectable from transcript content (`classifier-transcript.ts` not read).
**Implication for the spec:** A model-judged approval is a legitimate *decision provider* behind S3's decision point, provided four conditions hold:
- it runs only where no explicit rule matched;
- it fails closed;
- denials escalate to a human after caps;
- the ledger records "decided by classifier <model>, stage n".

The classifier must never satisfy a widening-beyond-sandbox approval (Kilo F16). E-stream evals should measure its false-allow rate.
**Outline delta:** EXTENDS landscape §3.2 item 1 (permissions as prompts) with an automated-judgment variant.

### F22 — Qwen's per-tool execution sandbox is Linux-only (bwrap or Landlock), reports full or partial enforcement, is off by default, and only operator scopes can set it

**Claim:**
- The execution-sandbox policy has these fields: `filesystem` (`read-only | workspace-write`), `network` (`open | closed`), backend `auto | bwrap | landlock`, an `enforcement` of `full | partial` on the resolved policy, masked paths, and a Landlock ABI.
- Relay and file-worker assets back it.
- The setting defaults to `undefined` (off). It is described as "Linux tool execution confinement. Operator scopes only; workspace settings cannot override it. Model/auth/session traffic stays on the host".
- Separately, the Gemini-lineage whole-process sandbox selects `sandbox-exec`, Docker or Podman.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L32-L53` (policy types) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/sandbox/sandbox-execution.ts#L65-L88` (relay and file-worker assets).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/config/settingsSchema.ts#L2940-L2950` (default `undefined`; operator scopes only).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/config/sandboxConfig.ts#L181-L188` (Seatbelt, Docker, Podman candidate order).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** The bwrap and Landlock argument construction (`bwrap-execution.ts`, `landlock-execution.ts`) was not read, so what `workspace-write` permits beyond the workspace is UNVERIFIED.
**Implication for the spec:** This is the second public instance (after Kilo F14) of a confined in-process file worker, and Qwen's `full | partial` enforcement report matches P2's sandbox finding. S1 should standardise the enforcement-level report. "Operator scope only" is the same tightening rule as Kilo's: workspace config must not relax the sandbox (S3, I3).
**Outline delta:** EXTENDS landscape L10 (Qwen joins Kilo with an opt-in OS sandbox).

### F23 — Qwen exposes an inbound A2A endpoint (v1.0) from the daemon, keeps tool approvals with the workspace owner, and ships chat-platform "channels" as ACP clients

**Claim:**
- When agent collaboration is enabled for a workspace, the daemon mounts a public Agent Card and `POST /a2a/v1` (JSON-RPC, `A2A-Version: 1.0`).
- A task is one agent run in a daemon-created chat session, and `contextId` is that session.
- The caller cannot answer tool approvals: the run reports `INPUT_REQUIRED`, and the workspace owner answers in Web Shell.
- Channels are adapters with these properties:
  - each is a subclass of `ChannelBase` for a chat platform;
  - each runs either standalone over `AcpBridge` to a `qwen-code --acp` child or, experimentally, as a daemon-managed worker per workspace;
  - inbound messages pass a group gate, then a sender gate (`disabled | allowlist | pairing | open`), then the session router.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L8-L17` (mount conditions, task and contextId semantics, approvals) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L37` (`A2A_PROTOCOL_VERSION = '1.0'`).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/package.json#L44` (`@a2a-js/sdk` ^1.1.0).
- `QwenLM/qwen-code@82bd240ad0d3:packages/channels/base/README.md#L70-L96` (runtime modes, pipeline) and `QwenLM/qwen-code@82bd240ad0d3:packages/channels/base/README.md#L106-L125` (SenderGate, PairingStore, policies, session scopes).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** A2A message handling (L40–L715) and the binding's conformance to A2A v1.0.1 (standards pin) were not read.
**Implication for the spec:** H2 (expose) has a precedent for A2A inbound in which a remote caller *cannot* answer approvals. Heniochos should make that the default: approvals for an A2A-originated run route to the owning principal, never to the remote peer. Channels are a "surface" in A3 terms. Sender gating with pairing is a reusable authority pattern for chat ingress (S3, U4), and in A3 terms the channel adapters are simply ACP clients.
**Outline delta:** CONFIRMS landscape §2.1 row "Qwen Code" ("channels") and EXTENDS it with A2A inbound.

### F24 — Qwen emits OTel spans with GenAI semantic-convention attributes, and separately uploads usage statistics to an Aliyun RUM endpoint by default

**Claim:**
- Telemetry writes `gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.system_instructions` and `gen_ai.tool.definitions` (when detailed attributes are enabled), plus `gen_ai.request.*` attributes, and exports through OTLP endpoints.
- Usage statistics default to `true` (env, then settings, then true) and are sent to `gb4w8c3ygj-default-sea.rum.aliyuncs.com`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/detailed-span-attributes.ts#L104-L126`.
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/config.ts#L199-L209` (OTLP endpoint resolution) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/config.ts#L35-L43` (usage-statistics default true).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/telemetry/qwen-logger/qwen-logger.ts#L82` (host).
**Retrieved:** 2026-10-20T23:34:06Z–2026-10-20T23:38:32Z
**Counter-evidence:** The semconv revision Qwen targets was not checked against the A2 OTel pin (`semantic-conventions-genai@547934afa90a`). The RUM payload contents were not read.
**Implication for the spec:** Qwen is the only P4 product already emitting GenAI semconv span attributes, which makes it a T1 interop test target. Hosting it (H1, H3) requires `QWEN_USAGE_STATISTICS_ENABLED=false` in the child environment (P2 REQ-POS-215).
**Outline delta:** EXTENDS landscape §2.1 row "Qwen Code".

## 5. Gemini CLI dossier

### 5.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `google-gemini/gemini-cli@b041de017114` (A2 PIN-010; branch `main`; commit 2026-10-20T18:46:00Z). Packages at the pin are `0.66.0-nightly.20261013.g204db94ae` |
| Release against pin | Releases are cut on release branches. Neither `v0.64.0` (the manifest's latest, 2026-10-13) nor `v0.65.0` (published 2026-10-20T21:17:57Z, *after* the A2 probe; `gh api …/releases/latest` at 2026-10-20T23:38:37Z) is an ancestor of the pin. Every claim below is about `main` and may be `unreleased at pin` |
| Product status | The README at the pin says: "Unpaid tier and Google One users: Gemini CLI was replaced by Antigravity CLI on June 18th, 2026", and "Gemini CLI has not been optimized for Gemini 4 Argon" (`google-gemini/gemini-cli@b041de017114:README.md#L1-L8`, docs at pin) |
| Layout | `packages/cli`, `core`, `a2a-server` ("All code in this package is experimental"), `sdk`, `devtools`, `vscode-ide-companion`; `evals/` (behavioural evals) |
| Licence boundary | Apache-2.0 (`LICENSE`) |
| Built or run | No. Static reading plus three official web pages |

### 5.2 Slice table

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | partial(timebox: `client.ts` turn loop and loop detection not read) | `MAX_TURNS` 100 per send (the same lineage Qwen inherits) | `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L79` | — | kernel · n/a | n/r |
| context/compaction | partial(timebox: summary prompt not read) | Compression triggers at 50% of the window and preserves the newest 30% | `google-gemini/gemini-cli@b041de017114:packages/core/src/context/chatCompressionService.ts#L45`, `google-gemini/gemini-cli@b041de017114:packages/core/src/context/chatCompressionService.ts#L269` | 0.5 / 0.3 | context · note an early trigger | n/r |
| tools/ACI | partial(timebox: edit and shell tools not read) | Inherited tool set; per-subagent tool registries are cloned from the parent's | `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L201-L217` | — | tools · n/a | n/r |
| permissions/sandbox | examined | A priority-ordered policy engine (TOML) whose default decision is `ASK_USER` interactively and `DENY` non-interactively. Opt-in whole-process sandbox: `docker`, `podman`, `sandbox-exec`, `runsc` (gVisor), `lxc`, `windows-native` | `google-gemini/gemini-cli@b041de017114:packages/core/src/policy/policy-engine.ts#L246-L262`, `google-gemini/gemini-cli@b041de017114:packages/core/src/policy/policy-engine.ts#L299-L301`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/sandboxConfig.ts#L27-L32`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/sandboxConfig.ts#L53-L61` | sandbox off unless `GEMINI_SANDBOX` or `--sandbox` | authority · steal deny-when-non-interactive | n/r |
| persistence/events | n/a(timebox: Gemini CLI's chat recording is the lineage Qwen extended, F18 and the Qwen persistence row; not re-read) | — | — | — | — | n/r |
| extension surface | partial(timebox: extension loader not read) | Project-level agents load only in trusted folders, and each is hash-pinned and must be acknowledged again when its hash changes. Remote-agent auth values may be `!command` shell strings | `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/registry.ts#L173-L197`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/registry.ts#L199-L214`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/auth-provider/value-resolver.ts#L48-L62` | folder trust as configured | trust · steal hash-pinned acknowledgement; avoid shell-valued config | n/r |
| observability/eval hooks | examined | OTel (semconv package 1.39.0). Clearcut usage statistics are **on by default**. A behavioural eval suite (`evals/*.eval.ts`) tests model *choices*, not system function | `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1106`, `google-gemini/gemini-cli@b041de017114:packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts#L244`, `google-gemini/gemini-cli@b041de017114:evals/README.md#L1-L20` | usage stats on | evals · steal behavioural evals; trace · avoid default upload | n/r |
| multi-agent | examined | Subagents are tools with an isolated context loop, a mandatory `complete_task`, typed terminate modes and defaults of 30 turns and 10 minutes with a 1-minute grace period. Agent tools are removed from child registries, so no recursion. Omitting `tools` inherits **all** parent tools | `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/types.ts#L24-L31`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/types.ts#L51-L56`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L258-L277`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L373-L412` | 30 turns, 10 min | subagents · steal typed terminate modes and explicit completion | n/r |
| protocols | examined | ACP agent (`--acp`, SDK 0.16.1); MCP SDK 1.23.0. An A2A *client* for remote subagents (`@a2a-js/sdk` 0.3.11; REST, JSON-RPC and gRPC transports; normalises v1.0 card field names) and an experimental A2A *server* advertising `protocolVersion: '0.3.0'`. `GEMINI.md` context | `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L46-L78`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L141-L164`, `google-gemini/gemini-cli@b041de017114:packages/a2a-server/src/http/app.ts#L54`, `google-gemini/gemini-cli@b041de017114:packages/core/package.json#L26` | A2A timeout 30 min | interop, hosting · integrate A2A client semantics; note the version lag | n/r |

Minutes: `n/r` per slice. The Gemini read window, including three web fetches and one forge query, was 23:38:32Z–23:41:49Z (heartbeat), about 3 minutes.

### 5.3 Findings

### F25 — Gemini CLI shipped context-isolated subagents with explicit completion and typed termination, but omitting `tools` grants every parent tool, which contradicts the docs' "isolated tools" wording

**Claim:**
- Local subagents run in their own loop with a cloned tool registry. Agent-kind tools are skipped, so subagents cannot call subagents.
- A subagent must call `complete_task`. Stopping without it is the typed terminate mode `ERROR_NO_COMPLETE_TASK_CALL`, and the other modes are `ERROR | TIMEOUT | GOAL | MAX_TURNS | ABORTED`.
- Defaults are 30 turns and 10 minutes, and a final-warning grace period of 1 minute is defined.
- With no `toolConfig`, the child registers every parent tool name. The docs say "Isolated tools: The subagent only has access to the tools you explicitly grant it", while their own schema table says that if `tools` is omitted, the agent "inherits all tools from the parent session".
**Status:** CONTRADICTED (the docs' "isolated tools" bullet versus code and the docs' own schema table); the rest VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L201-L217` (skip `Kind.Agent`, clone tools).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L258-L277` ("If no tools are explicitly configured, default to all available tools").
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/local-executor.ts#L373-L412` (protocol violation without `complete_task`; `GOAL` on completion).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/types.ts#L24-L31` and `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/types.ts#L51-L56`.
- https://geminicli.com/docs/core/subagents/ (fetched 2026-10-20T23:38:48Z): the configuration schema says `tools` "If omitted, it inherits all tools from the parent session", and `max_turns` "Defaults to `30`". "Isolation and recursion protection" says "only has access to the tools you explicitly grant" and "subagents **cannot** call other subagents". Built-in agents are `codebase_investigator`, the CLI help agent, `generalist` and a browser agent (disabled by default).
**Retrieved:** 2026-10-20T23:38:32Z–2026-10-20T23:41:49Z (code); 2026-10-20T23:38:48Z (web)
**Counter-evidence:** none. Code outranks docs (CONVENTIONS §8.2).
**Implication for the spec:**
- Steal the explicit-completion protocol: a child must return through a typed `complete_task`-style call, and silence is a typed error, not success. Steal the typed terminate set as well (W1, K1).
- Make the opposite default from Gemini: an omitted grant means *no* tools, or an explicit attenuation of the parent's grant (the P2 REQ-POS-216 attenuation).
- Docs and code disagreeing on authority defaults is a recurring field failure. Heniochos's own authority defaults need a conformance test that checks the docs' statement.
**Outline delta:** EXTENDS OL-001 (Gemini CLI subagents) and CORRECTS the vendor docs' isolation claim.

### F26 — Remote subagents are A2A clients on a pre-1.0 SDK, with three transports, card-field normalisation, project-file definitions, and auth values that can execute shell commands

**Claim:**
- `kind: remote` agents are Markdown files in `.gemini/agents/` or `~/.gemini/agents/`, each pointing at an Agent Card (`agent_card_url` or `agent_card_json`).
- `A2AClientManager` builds an `@a2a-js/sdk` 0.3.11 client with these properties:
  - REST, JSON-RPC and gRPC transports;
  - a 30-minute header and body timeout;
  - an unauthenticated card fetch that retries with auth on 401 or 403;
  - a `normalizeAgentCard` shim mapping v1.0 proto names (`supportedInterfaces → additionalInterfaces`, `protocolBinding → transport`) onto the 0.3 SDK.
- Secret-valued auth fields accept `$ENV`, literals or `!command`, which runs a shell command with a timeout.
- Project-level agent files load only in trusted folders and must be re-acknowledged whenever their content hash changes. Remote agents are enabled by default.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L46-L78` (timeout, proxy) and `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L96-L120`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L122-L144`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/a2a-client-manager.ts#L146-L164` (card fetch, normalisation TODO, transports).
- `google-gemini/gemini-cli@b041de017114:packages/core/package.json#L26` (`@a2a-js/sdk` 0.3.11).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/auth-provider/value-resolver.ts#L48-L62` (`!` shell execution).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/registry.ts#L173-L197`, `google-gemini/gemini-cli@b041de017114:packages/core/src/agents/registry.ts#L199-L214` (trusted-folder gate, hash acknowledgement).
- https://geminicli.com/docs/core/remote-agents/ (fetched 2026-10-20T23:39:02Z): it describes the file locations, the `agent_card_url` and `agent_card_json` fields, the auth types `apiKey`, `http`, `google-credentials` and `oauth` (PKCE), and the dynamic values `$ENV_VAR` and `!command`. It advises "Prefer `$ENV_VAR` or `!command` over embedding secrets directly". "Remote subagents are enabled by default", disabled via `experimental.enableAgents: false`.
**Retrieved:** 2026-10-20T23:38:32Z–2026-10-20T23:41:49Z (code); 2026-10-20T23:39:02Z (web)
**Counter-evidence:** The trusted-folder gate applies only when folder trust is enabled (`!folderTrustEnabled || isTrustedFolder`), and agents without a hash skip acknowledgement (registry.ts L194–L197). Whether local agents always carry a hash was not read.
**Implication for the spec:**
- A2A *client* support in a shipping harness targets the 0.3 line while the standard is at v1.0.1 (A2 standards pin). Heniochos's interop part (L2, H2) must speak v1.0 and accept 0.3 peers through a declared compatibility shim, recording the negotiated version (P2 REQ-POS-222).
- Heniochos should never let declarative definitions execute shell code to resolve secrets (P2 REQ-POS-214). Credential resolution goes through a named secret provider.
- Steal hash-pinned acknowledgement of repository-supplied agent definitions (S6).
**Outline delta:** CONFIRMS landscape §8 sources ("Gemini CLI subagents / A2A remote agents") and EXTENDS landscape §1 standards delta (A2A version lag in a major client).

### F27 — The Antigravity transition moves Google's consumer CLI to a closed-source Go harness shared with a desktop app; Gemini CLI continues as an Apache-2.0 enterprise and API-key product

**Claim:**
- On 2026-05-19 Google announced that Gemini CLI and the Code Assist IDE extensions stop serving Google AI Pro and Ultra and free users on 2026-06-18, in favour of Antigravity CLI.
- Antigravity CLI is "Built in Go" and "shares the same agent harness as Antigravity 2.0" (desktop). It keeps "Agent Skills, Hooks, Subagents, and Extensions (now as Antigravity plugins)", without "1:1 feature parity".
- Enterprise (Code Assist Standard and Enterprise) and paid API-key users keep Gemini CLI.
- The public `google-antigravity/antigravity-cli` repository reports no licence and holds only `.github`, `CHANGELOG.md`, `README.md`, a demo GIF and `examples`: no source.
- Gemini CLI itself keeps shipping weekly on `main` (0.66 nightlies at the pin). Its README says it is not optimised for the latest Gemini models.
**Status:** VERIFIED
**Evidence class:** vendor-claim (blog), official-docs (docs at pin; forge metadata)
**Evidence:**
- https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli (fetched 2026-10-20T23:40:14Z; dated May 19, 2026): timeline, Go, shared harness, retained features, enterprise continuity.
- `google-gemini/gemini-cli@b041de017114:README.md#L1-L22` (docs at pin).
- `gh api repos/google-antigravity/antigravity-cli` (2026-10-20T23:40:20Z): `license: none`, root contents as listed, HEAD `fdfd4becaee2439086d71e34ee06d326e06f7346`.
**Retrieved:** 2026-10-20T23:40:14Z–2026-10-20T23:40:20Z
**Counter-evidence:** The Antigravity docs (`antigravity.google/docs/gcli-migration`) were not fetched. "Shares the same agent harness" is a vendor claim.
**Implication for the spec (field reading, `derivation`):**
- The largest vendor-backed open-source TS harness has been demoted to an enterprise and API-key channel. Its successor is closed, written in Go, and built on a server-side harness shared across surfaces. For Heniochos this means three things:
  - Antigravity is a `docs-only` competitor and, at best, a black-box hosted participant if it exposes ACP or A2A (not verified). Gemini CLI remains hostable over ACP.
  - It supports the A3 claim that vendors converge on "one harness, many surfaces". That strengthens Heniochos's open, library-shaped alternative (T4, T10) and weakens any assumption that vendor CLIs stay open.
  - The open Gemini-lineage line now lives mainly in forks (Qwen Code), so P4 recommends Qwen, not Gemini CLI, as the reference Gemini-lineage harness for hosting tests.
- Proposed coverage row: Antigravity CLI should get a `screen` (docs-only) entry under OL-060, owner P12. See open question 3.
**Outline delta:** CONFIRMS landscape §1 correction ("Gemini CLI's free tier moved to Antigravity CLI") and EXTENDS landscape §2 L4 ("Gemini CLI / Antigravity CLI"). Antigravity CLI is closed-source Go, and Gemini CLI continues for enterprise and API-key users.

### F28 — Gemini CLI ships default-on Clearcut usage statistics, and its policy engine denies by default when non-interactive

**Claim:**
- `usageStatisticsEnabled` defaults to `true`, and the Clearcut logger posts to `https://play.googleapis.com/log`.
- The policy engine sorts rules by priority. Its default decision is `DENY` in non-interactive mode and `ASK_USER` otherwise.
- The whole-process sandbox is off unless `GEMINI_SANDBOX` (or `--sandbox`) selects a backend.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1106` and `google-gemini/gemini-cli@b041de017114:packages/core/src/telemetry/clearcut-logger/clearcut-logger.ts#L244`.
- `google-gemini/gemini-cli@b041de017114:packages/core/src/policy/policy-engine.ts#L246-L262`, `google-gemini/gemini-cli@b041de017114:packages/core/src/policy/policy-engine.ts#L299-L301`.
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/sandboxConfig.ts#L53-L61` and `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/sandboxConfig.ts#L27-L32`.
**Retrieved:** 2026-10-20T23:38:32Z–2026-10-20T23:41:49Z
**Counter-evidence:** The Clearcut event contents were not read.
**Implication for the spec:** "Deny when nobody can answer" is the right non-interactive default for S3 and H1. When Heniochos hosts any harness unattended, the child's default should be overridden to deny, with approvals routed to Heniochos. Hosting Gemini CLI requires disabling usage statistics in the child (P2 REQ-POS-215).
**Outline delta:** EXTENDS landscape §2.1 (Gemini CLI row via L4).

## 6. Cross-product delta table

Each cell summarises the product's slice table and findings at its pin. "—" means not examined (see the slice status).

| Dimension | opencode V2 | Kilo CLI 7.8.15 | Qwen Code 0.25.x | Gemini CLI main (0.66 nightly) |
|---|---|---|---|---|
| Lineage | Rewrite of opencode V1 (F1) | opencode V1-line fork plus a V2-core snapshot (F13) | Gemini CLI fork, heavily diverged | Upstream of Qwen; consumer tier replaced by Antigravity CLI (F27) |
| Loop driver | Durable `drain`; one `llm.stream` per step from reloaded history (F1) | Upstream V1 `while (true)` prompt loop | `sendMessageStream` recursion, `MAX_TURNS` 100 | `MAX_TURNS` 100 |
| Budgets | Optional per-agent `steps`; no token or cost cap (F2) | as V1 | `MAX_TURNS`, optional max session turns and session token limit, user `+500k` turn budget | Subagents: 30 turns and 10 minutes (F25) |
| Retry | Bounded exponential, retry-after cap 15 min, timeout cap 3, hookable (F2) | as V1 | — | — |
| Parallel tools | All streamed calls start concurrently after a durable record (F3) | as V1 | Batches by concurrency-safe kind and args; unknown tools sequential | — |
| Compaction trigger | free < max(15%, 16k); keep 15k; native strategy (F4) | — | 85% or window − 13k − 20k; 3-tier ladder | 50% of window; keep newest 30% |
| Edit | 3-stage match (F9) | as V1 (not re-read; 9 replacers at the study baseline) | Exact plus normalisation, `replace_all` | — |
| LSP feedback | **No** (TODO) (F9) | as V1 (yes, per study) | LSP tool present (not read) | — |
| Default permission | `ask`; deny-first; project-saved allows (F7) | as V1 plus hard-ruleset veto (F16) | Rule manager plus AUTO classifier (F21) | Policy engine: `ASK_USER`, or `DENY` non-interactive (F28) |
| OS sandbox | None; `Environment` and workspace driver seam (F7, F8) | Opt-in Seatbelt or bwrap; writes and network; Windows none (F14) | Opt-in Linux bwrap or Landlock per tool, operator-only (F22); legacy Docker, Podman, Seatbelt | Opt-in Docker, Podman, Seatbelt, gVisor, LXC, Windows-native (F28) |
| Egress control | None | Deny, or allowlist proxy with SNI and public-only DNS (F15) | `network: closed` in execution sandbox (F22) | — |
| Escalation | — | `sandbox_escalation`, interactive human only (F16) | — | — |
| Persistence | SQLite event log plus projections; resume claim (F5, F6) | as V1 plus Kilo session import and export | JSONL tree (`uuid/parentUuid`) with provenance; writer lease | — |
| Restart recovery | At-least-once, 10-attempt durable budget (F5) | — | — | — |
| Subagents | Child sessions; depth 1; background; no attenuation (§2.2) | as V1; sandbox policy intersected for children | Background by default; **fork** with cache sharing (F20) | Isolated loop; `complete_task`; no recursion; omitted tools = all (F25) |
| ACP | Agent v1, SDK 1.6.0 (F12) | Agent v1, SDK 0.21.0 (F13) | Agent (SDK ^0.14.1); daemon fronts ACP children (F18) | Agent (SDK 0.16.1) |
| MCP client | SDK 2.0.0; legacy, auto or pinned `2026-07-28` (F12) | SDK 1.31.0 | SDK ^1.30.0; workspace transport pool (F18) | SDK 1.23.0 |
| A2A | No | No | Inbound server v1.0 (F23) | Client 0.3.11 SDK, three transports; experimental server 0.3.0 (F26) |
| HTTP server | Loopback managed service, generated credential (F10) | `kilo serve` (Hono, V1) | `qwen serve` `127.0.0.1:4170`; token optional on loopback (F19) | — (A2A server only) |
| Instruction files | `AGENTS.md` only (F12) | as V1 (not re-read; `AGENTS.md` plus `CLAUDE.md` at the study baseline) | `QWEN.md` default; `AGENTS.md` configurable | `GEMINI.md` |
| Off-machine telemetry by default | No (OTLP only if configured) | **PostHog on** (F17) | **Aliyun RUM on** (F24) | **Clearcut on** (F28) |
| GenAI semconv | No | — | Yes (F24) | `@opentelemetry/semantic-conventions` 1.39.0 dependency (use not read) |
| Edge or embedded profile | Workerd SDK in Durable Objects (F8) | — | In-memory ACP channel for tests | — |
| OL-060 verdict | compete + host (ACP v1 or HTTP) | compete + host (ACP v1); steal sandbox | compete + host (ACP or daemon); steal fork, mediator | compete + host (ACP); Antigravity: docs-only screen |

## 7. Refresh deltas against the 2026-08 opencode study

The study dossier is `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md` at baseline `anomalyco/opencode@66fdd51f0d6d`. Each row re-verifies a study claim this note relies on, at the new pin `anomalyco/opencode@d898c048ae85`.

| # | Study claim (study line) | Baseline evidence | At the new pin | Tag |
|---|---|---|---|---|
| R1 | One engine, `runLoop` `while (true)` in `SessionPrompt` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L27`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/prompt.ts#L1081-L1083` | Durable `drain`, one step per model call, no in-memory tool loop (F1) | CORRECTS |
| R2 | Permission rules last-match-wins, default ask; "always" adds session-scoped allows (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L33`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/permission/index.ts#L28-L38`, `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/permission/index.ts#L145-L151` | Same evaluation (`findLast`, default `ask`). Saved approvals are now **project-scoped** and cannot override configured denies (F7) | CONFIRMS evaluation; CORRECTS scope |
| R3 | Doom-loop guard: 3 identical calls force an ask (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L33`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/processor.ts#L29` | Only a V1 config migration key remains (`anomalyco/opencode@d898c048ae85:packages/core/src/v1/config/permission.ts#L27`); no guard in the V2 runner (grep `doom` over `core/src`) | CORRECTS (absent) |
| R4 | Edit: 9 cascading replacers plus disproportionate-match refusal (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L34`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L694-L729`, `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L731-L737` | 3-stage match view (F9) | CORRECTS |
| R5 | LSP diagnostics fed back after edits (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L64`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/tool/edit.ts#L196-L201` | TODO; no LSP runtime (F9) | CORRECTS |
| R6 | Compaction keeps the last ~2 turns within 2k–8k tokens; tool outputs truncated to 2 000 characters (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L37`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/compaction.ts#L28-L34` | Reserve max(15%, 16k), keep 15k, shrinking overflow retry, native strategy (F4) | CORRECTS |
| R7 | Family-keyed system prompts by substring in core (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L28`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/system.ts#L27-L42` | Still substring-keyed, but now removable internal plugins on hooks; no `gemini`, `codex` or `beast` prompts (F11) | CONFIRMS (substring), CORRECTS (form) |
| R8 | `AGENTS.md` plus `CLAUDE.md` interop (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L75`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/session/instruction.ts#L62-L66` | `AGENTS.md` only (F12) | CORRECTS |
| R9 | MCP client SDK 1.29.0, revision implicit (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L62`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/package.json#L83` | Client 2.0.0 with explicit legacy, auto or `2026-07-28` negotiation (F12) | CORRECTS |
| R10 | ACP agent `protocolVersion: 1`, SDK 0.21.0 (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L63`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/package.json#L57` | `protocolVersion: 1`, SDK 1.6.0 (F12) | CONFIRMS v1; CORRECTS SDK |
| R11 | Host exec only; no Seatbelt, Landlock or container (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L82`) | (absence claim in the study) | Still none in-tree; `Environment` and workspace seam added (F7, F8) | CONFIRMS |
| R12 | Optional HTTP Basic auth via `OPENCODE_SERVER_PASSWORD` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L16`) | `anomalyco/opencode@66fdd51f0d6d:packages/opencode/src/server/auth.ts#L18` | Managed service with a generated persisted password and signed pairing tokens (F10) | CORRECTS |
| R13 | Opt-in OTel tracing (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L108`) | (study citation not re-read) | OTLP traces and logs only when an endpoint is set (§2.2 observability row) | CONFIRMS |

Retrieved (baseline re-reads): 2026-10-20T23:26:40Z–2026-10-20T23:46:15Z. The study's broader verdict ("permissions are advisory prompts"; "complexity makes loop modification a fork-level task", `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L135-L138`) still holds for permissions. The loop is now more modular (hookable `session.context`, `retry` and `compaction`; F2, F11), but it is still not replaceable.

## 8. Assessment: steal / avoid / integrate

**OL-060 verdicts.**

| Product | Compete | Host | Integrate as dependency |
|---|---|---|---|
| opencode | yes | yes (ACP v1 or HTTP `session.prompt` plus `/api/event`) | no |
| Kilo CLI | yes | yes (ACP v1) | no |
| Qwen Code | yes | yes (`qwen --acp`, or the daemon) | no |
| Gemini CLI | yes | yes (ACP) | no |

Antigravity CLI is a docs-only competitor with no hosting route verified (F27).

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 1 | Durable admission → advisory wake → one step per model call from reloaded history | steal | kernel, ledger | F1 | K1, R1 |
| 2 | Typed step outcomes (incomplete stream, output limit, compacted, recover) and step-limit exit that keeps tool definitions with `toolChoice: none` | steal | kernel, budget | F2 | K1 |
| 3 | Bounded retry with capped retry-after and a timeout-retry cap; hookable decision | steal | model, kernel | F2 | K4, K1 |
| 4 | Step cap as the only budget | avoid | budget | F2 | K1 |
| 5 | Durable `Tool.Called` before execution; `executed` flag on interrupted results | steal | effects, ledger | F3, F5 | R3, R1 |
| 6 | Unbounded concurrent start of all streamed calls | avoid (keep a kind and args classifier) | tools | F3 | K3 |
| 7 | Write-ahead execution claim plus boot sweep plus durable resume budget; at-least-once stated | steal (add idempotency keys) | effects, scheduler | F5 | R3, R5 |
| 8 | Per-aggregate `seq`, versioned event types, in-transaction projection, replay-divergence check | steal | ledger | F6 | R1, R2 |
| 9 | Optional event log (`persist` off) | avoid | ledger | F6 | R1 |
| 10 | Compaction reserve as a share with a floor; shrinking overflow retry; kept-message ids; native strategy | steal | context | F4 | K2 |
| 11 | Workspace driver seam (`create`, `connect`, `suspendForIdle`, persisted binding) and inert-by-profile services | steal | sandbox, compose | F8 | S2, K7 |
| 12 | Precompiled-only plugins and forced durability in hosted profiles | steal | trust, ledger | F8 | S6, R1 |
| 13 | Deny-first evaluation before saved approvals; post-approval re-validation | steal | authority | F7 | S3 |
| 14 | Plugin hook that can flip `ask` to `allow` without a ledger record | avoid | authority | F7 | S3 |
| 15 | Configurable MCP negotiation (legacy, auto, pinned `2026-07-28`) | steal | tools, interop | F12 | K3 |
| 16 | Loopback service with generated credential, revocable derived tokens, opt-in remote | steal | server | F10 | U4 |
| 17 | Model conditioning as removable declared plugins | steal (match on metadata; record profile id) | profiles | F11 | K4, I3 |
| 18 | Kilo profile vocabulary; harness policy and config deny-write; `.git` read-only; fail-closed | steal | sandbox | F14 | S1 |
| 19 | In-process file tools mutate through an OS-confined worker | steal | sandbox, tools | F14, F22 | S1, K3 |
| 20 | Reads unconfined; environment denylist of only harness secrets | avoid | sandbox, egress | F14 | S1, S4 |
| 21 | Authenticated loopback egress proxy, exact `host:port`, SNI binding, public-only DNS | steal | egress | F15 | S4 |
| 22 | Layered config can only tighten sandbox and egress (project or workspace cannot widen) | steal | authority, profiles | F15, F22 | S3, I3 |
| 23 | Interactive-only approval class for sandbox widening, enforced server-side | steal (add attested presence) | authority | F16 | S3, S7 |
| 24 | Default-on product telemetry (PostHog, Aliyun RUM, Clearcut) | avoid; override in hosting | trace, hosting | F17, F24, F28 | T1, H1, H3 |
| 25 | ACP-fronting daemon: per-workspace ACP child, multi-client bridge, bounded replay ring, `Last-Event-ID` | steal (pattern); integrate (host Qwen) | hosting, server, expose | F18 | H1, H2, U4 |
| 26 | Token-optional loopback daemon | avoid | server | F19 | U4 |
| 27 | Multi-client approval mediator (first-responder, designated, quorum, local-only, timeout) | steal | authority | F19 | S3 |
| 28 | Fork subagents: identical rendered system, history and declarations for cache; grants enforced at execution | steal | subagents, context, authority | F20 | W1, K2, S3 |
| 29 | Fail-closed LLM approval classifier behind explicit rules with denial caps | integrate as an optional decision provider (measure) | authority, evals | F21 | S3, E-stream |
| 30 | Operator-only per-tool execution sandbox with `full | partial` enforcement report | steal | sandbox | F22 | S1 |
| 31 | A2A inbound with approvals kept at the owner (`INPUT_REQUIRED`) | steal | expose, interop | F23 | H2, L2 |
| 32 | Channel adapters with sender and group gates and pairing | steal (pattern for chat surfaces) | server, authority | F23 | U4, S3 |
| 33 | GenAI semconv span attributes | steal (pin revision) | trace | F24 | T1 |
| 34 | Subagent explicit completion (`complete_task`) and typed terminate modes | steal | subagents, kernel | F25 | W1, K1 |
| 35 | Omitted tool grant = all parent tools | avoid | subagents, authority | F25 | W1, S3 |
| 36 | A2A client on a pre-1.0 SDK with a card-name shim | integrate (Heniochos speaks v1.0, shims 0.3) | interop | F26 | L2, H2 |
| 37 | `!command` shell-valued secrets in repository agent files | avoid | trust, compose | F26 | S6, K7 |
| 38 | Hash-pinned acknowledgement of repository-supplied agent definitions | steal | trust | F26 | S6 |
| 39 | Behavioural evals of model *choices* (`evals/*.eval.ts`) | steal (pattern) | evals | §5.2 observability row | E1 |
| 40 | Fork-overlay discipline (named overlay dirs plus CI-checked change markers) | steal (for downstream compositions) | distribution | F13 | U5 |

## 9. Discovered projects (OL-013)

Discovery was bounded to projects met while reading. Each row was checked with `gh api` (repo and `commits/HEAD`) between 2026-10-20T23:40:20Z and 23:42:03Z. Self-descriptions are `vendor-claim`.

| repo@sha | reported licence | role (source) | suggested owner |
|---|---|---|---|
| `google-antigravity/antigravity-cli@fdfd4becaee2` | none (no source in repo) | Antigravity CLI public repo: README, CHANGELOG and examples only; the product is closed Go (F27; forge description) | P12 (docs-only screen; OL-060 coverage row) |
| `anomalyco/opentunnel@4fd40e57091b` | MIT | Tunnel SDK behind opencode's opt-in remote access (`@opentunnel/client` 0.4.0, `anomalyco/opencode@d898c048ae85:packages/cli/package.json#L40`; `npm view` repository URL) | P12 (U4 interest; not a harness) |
| `a2aproject/a2a-js@8f106473cc38` | Apache-2.0 | Official JS SDK for A2A ("Official JavaScript SDK for the Agent2Agent (A2A) Protocol"). Gemini CLI pins 0.3.11 and Qwen ^1.1.0 | L2, H2 (SDK version and protocol coverage) |
| `google/adk-recipes@be63596f7eae` | Apache-2.0 | ADK agent recipes and reference patterns. The request `google/adk-samples`, linked from the Gemini remote-agents docs, resolves here. A source of A2A test peers | L2 (interop fixtures) |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does each product implement each standard vertical slice, and what does that imply for Heniochos parts? | §2.2, §3.2, §4.2, §5.2, §6, §8 | partial. opencode: all nine slices examined. Qwen: seven examined, two partial (loop and extension, timebox). Kilo: sandbox and observability examined, the rest partial (inherited V1 engine not re-read). Gemini CLI: four examined, four partial, persistence n/a (lineage read in Qwen) |
| 2 | opencode's server, permission rules, edit cascade, LSP feedback, model registry and Workerd SDK now (deltas against 2026-08)? | F1, F7–F12, §7 | answered |
| 3 | What does Kilo's OS-sandboxed auto mode enforce, and how? | F14–F16 | answered (static; runtime reach is observation obligation OBS-P4-001) |
| 4 | How do Qwen's ACP bridge, `qwen serve`, fork subagents with cache sharing, and channels work? | F18–F20, F23 | answered (the protocol reference and event schema were read only in part) |
| 5 | What did Gemini CLI ship (subagents, A2A remote agents), and what does the Antigravity transition mean for the field? | F25–F27 | answered |

Acceptance checks:
- Pinned at the A2 SHAs; `check-citations` reports no FAIL.
- Every slice is covered for each product or marked `partial` or `n/a` with a reason.
- The steal / avoid / integrate list is mapped to A3 parts (§8).
- The refresh deltas cite both opencode SHAs (§7).

## What I did not examine

- **opencode.** Not read:
  - the TUI, web, desktop and console packages;
  - `packages/ai` provider internals beyond `cache-policy.ts`;
  - the compaction summary template's "what survives" rules (grep only);
  - the snapshot and revert implementation;
  - the CodeMode interpreter limits;
  - tests;
  - the V1 maintenance line (`v1.19.3`);
  - `packages/web` docs (for example `lsp.mdx`).

  Disposition: out of scope for the unit questions. K3 and K6 should re-check LSP at their start (OBS-P4-003).
- **Kilo.** Not re-read: the inherited V1 loop, tools, persistence, plugins, ACP and MCP. Also not read: `kilo-memory`, `kilo-indexing`, the Agent Manager (VS Code), `kilo-gateway`, and the content of telemetry events. Disposition: out of scope, because the study's V1 dossier covers the inherited engine. Memory and indexing go to K2 if needed.
- **Qwen.** Not read:
  - most of `client.ts` (6 168 lines);
  - the daemon event schema (`daemon/09-event-schema.md`) and most of `qwen-serve-protocol.md`;
  - A2A message handling beyond the header;
  - bwrap and Landlock argument construction;
  - classifier prompts;
  - `managed-agent-server` (Java), `desktop`, `browser-use`, `cua-driver`;
  - the extension loader.

  Disposition: observation obligation OBS-P4-004 for the event schema, A2A and sandbox argv. The rest is out of scope.
- **Gemini CLI.** Not read:
  - the core turn loop and loop detection;
  - the edit and shell tools;
  - the chat recording and checkpointing code;
  - the hooks list;
  - the a2a-server persistence;
  - ACP session handling;
  - the Antigravity migration docs (`antigravity.google/docs/gcli-migration`).

  Disposition: out of scope. The Gemini lineage's open continuation is Qwen (F27).
- **Runtime behaviour.** Nothing was built or run. Disposition: OBS-P4-001 (Kilo sandbox reach, $0 local spike) and OBS-P4-002 (fork cache-hit rate, paid, after Q-24).
- **Shipped-tag checks.** Only one opencode claim was checked at `v2.1.1` (F9). Gemini claims are about unreleased `main`. Disposition: H1 re-pins at its start.
- **Discovery** stayed within projects met while reading, not a broader search. Disposition: P12.

## Open questions

1. Which opencode line should H1 host first, V2 (pin) or V1 (`v1.19.3`, GitHub "latest")? Does V2 regain LSP feedback before H1 starts? Resolver: H1, by re-pinning at its start (OBS-P4-003).
2. Does the Kilo sandbox, as run, confine what F14 says on macOS (Seatbelt with firmlinks and symlinks) and Linux (bwrap)? Can a sandboxed command read and exfiltrate provider keys in network `deny` mode? Resolver: S1 local spike (OBS-P4-001, $0).
3. Should Antigravity CLI get an OL-060 coverage row as a `docs-only` screen, and under which owner? Resolver: coordinator, with P12 as the suggested owner. This needs a registry edit, not an operator decision.
4. Does Qwen's fork mode actually achieve provider cache hits, and at what cost delta compared with fresh subagents? Resolver: W1 or K2 measurement (OBS-P4-002; paid, needs Q-24).
5. Should Heniochos ship an LLM-classifier decision provider (Qwen F21) at C1 or leave it to extensions? Resolver: S3, with an E-stream false-allow eval.
6. Is A2A 0.3 compatibility (Gemini CLI) worth a shim in L2, or should Heniochos require v1.0 peers? Resolver: L2 or H2.

No operator decision is required. No §Q row is proposed.

## Spec requirements emitted

All are proposed until synthesis dispositions them.

- REQ-POS-400 — Prompt admission is a ledger event with an idempotent item id (the first admission wins). Execution is woken advisorily and continues from recorded history, with no in-memory tool loop · fixture-verified · C0 · F1
- REQ-POS-401 — A step-limit exit forces a tools-disabled final step that keeps the cached tool definitions, and it records a typed `step-limit` outcome. The step limit supplements and never replaces the K1 token, cost and wall-clock ceilings · fixture-verified · C0 · F2
- REQ-POS-402 — The default model-retry policy caps provider retry-after (default ≤ 15 minutes), caps timeout retries separately from other retries, and records each hook-modified decision on the ledger · fixture-verified · C0 · F2
- REQ-POS-403 — A tool call is recorded durably before execution starts. A call interrupted by abort or crash is settled with a typed `aborted` result carrying whether execution began · fixture-verified · C0 · F3, F5
- REQ-POS-404 — Streamed tool calls start concurrently only when the concurrency classifier marks them safe from tool kind and arguments, and unknown or unresolvable tools run sequentially · fixture-verified · C0 · F3
- REQ-POS-405 — Restart recovery has five parts:
  - a durable execution claim is written at run start;
  - a boot sweep resumes claimed runs;
  - a resume-attempt counter is persisted before each attempt;
  - the run fails terminally after a configurable maximum (default 10);
  - recovery is documented as at-least-once, with effects reconciled by idempotency key.

  Acceptance: fixture-verified · C0 · F5
- REQ-POS-406 — Ledger events carry a per-aggregate monotonic sequence and a versioned type. Projections apply in the same transaction as the append. Replaying a committed sequence must match exactly or fail with a typed divergence error. The event log is never optional · fixture-verified · C0 · F6
- REQ-POS-407 — Automatic compaction triggers when free context falls below max(share, floor), both configurable. Overflow retries shrink the target geometrically. Summaries reference retained messages by id. Provider-native compaction is a selectable strategy · fixture-verified · C0 · F4
- REQ-POS-408 — The sandbox profile expresses write allow and deny paths, denied path names, network mode (`deny`, `proxy` or `allow`) and the environment. Harness policy, configuration and credential stores, and `.git`, are read-only to sandboxed processes by default · live-executed · C0 · F14
- REQ-POS-409 — Built-in file-mutating tools perform writes through an OS-confined worker under the active sandbox profile, so in-process tools cannot bypass the OS boundary · live-executed · C1 · F14, F22
- REQ-POS-410 — Allowlisted egress goes only through an authenticated local proxy, which enforces:
  - an exact `host:port` match;
  - TLS SNI equal to the host for `CONNECT`;
  - public-only resolved addresses;
  - blocked direct sockets.

  Acceptance: live-executed · C1 · F15
- REQ-POS-411 — Layered configuration can only tighten sandbox and egress policy. Project and workspace scopes cannot add writable paths or hosts, or relax network mode · fixture-verified · C0 · F15, F22
- REQ-POS-412 — Approvals carry a class. Sandbox-widening approvals can be satisfied only by an interactive principal, never by an auto-approver, classifier or remote peer. This is enforced by the authority service, not the client, and the ledger records the decider kind · fixture-verified · C0 · F16, F21, F23
- REQ-POS-413 — When several clients observe a run, the decision point resolves pending approvals by a declared mediation policy (first-responder, designated, quorum or local-only) with a typed timeout outcome, and records the resolver identity · fixture-verified · C1 · F19
- REQ-POS-414 — A model-judged approval provider runs only where no explicit rule matched. It fails closed on any error, escalates to a human after consecutive or total denial caps, and records model and stage on the ledger · fixture-verified · C1 · F21
- REQ-POS-415 — Subagent spawn declares a mode, `fresh` or `fork`. A fork reuses the parent's rendered system prompt, history and declared tools byte-identically. Tool grants are enforced at execution and never by editing declarations. The ledger records the mode · fixture-verified · C1 · F20
- REQ-POS-416 — A subagent finishes only through an explicit typed completion call. Stopping without it is a typed error. Terminate modes are goal, max-turns, timeout, aborted, error and no-completion, with default turn and time caps. An omitted tool grant means no tools or an explicit attenuation of the parent's grant, never all parent tools · fixture-verified · C1 · F25
- REQ-POS-417 — The Compute plane exposes a workspace-driver seam (`create`, `connect`, `suspendForIdle`) with a persisted provider binding. Harness services that need an absent execution plane fail with a typed `unavailable` error · engineered · C1 · F8
- REQ-POS-418 — Hosted or isolate profiles load only precompiled, provenance-recorded extensions and cannot disable ledger persistence · engineered · C2 · F8
- REQ-POS-419 — The MCP client offers `legacy`, `auto` (probe, then fall back) and pinned `2026-07-28` negotiation, and records the negotiated revision per connection · fixture-verified · C0 · F12
- REQ-POS-420 — A2A support speaks v1.0 and accepts 0.3 peers only through a declared compatibility shim, recording the negotiated version. Approvals for an A2A-originated run go to the owning principal as `input-required`, never to the remote peer · fixture-verified · C1 · F23, F26
- REQ-POS-421 — The local server defaults to four properties:
  - a loopback bind;
  - a generated, persisted credential even on loopback;
  - revocable tokens derived from that credential;
  - refusal of cross-origin requests, with remote access only by explicit opt-in.

  Acceptance: fixture-verified · C1 · F10, F19
- REQ-POS-422 — Server event streams carry per-run monotonic event ids and a bounded replay window, resume from `Last-Event-ID`, and emit a typed resync when the requested id is outside the window · fixture-verified · C1 · F18
- REQ-POS-423 — Model-conditioned prompt overlays and tool curation are declared profiles matched on catalogue metadata, not on id substrings. They are removable, and the applied profile id is recorded per model call · fixture-verified · C1 · F11
- REQ-POS-424 — Hosting adapters for opencode, Kilo, Qwen Code and Gemini CLI disable vendor telemetry in the child environment and set the child's non-interactive decision default to deny, routing approvals to Heniochos authority · live-executed · C1 · F17, F24, F28
- REQ-POS-425 — Repository-supplied agent and extension definitions load only in trusted workspaces, are hash-pinned and need re-acknowledgement on change, and cannot execute shell commands to resolve configuration or secret values · fixture-verified · C1 · F26

## Proposed register entries

sources.csv:
```csv
SRC-P4-001,https://geminicli.com/docs/core/subagents/,Gemini CLI docs: Subagents,Google,2026-10-20T23:38:48Z,unversioned web page (site banner: Antigravity notice),official-docs,"Read schema table, isolation and recursion sections and built-ins; isolation bullet contradicted by code (F25)"
SRC-P4-002,https://geminicli.com/docs/core/remote-agents/,Gemini CLI docs: Remote Subagents (A2A),Google,2026-10-20T23:39:02Z,unversioned web page,official-docs,"Read file locations, card fields, auth types, dynamic values and disable switch"
SRC-P4-003,https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli,An important update: Transitioning Gemini CLI to Antigravity CLI,Google for Developers Blog,2026-10-20T23:40:14Z,post dated 2026-05-19,vendor-claim,"Timeline, Go implementation, shared harness and retained features are vendor statements"
SRC-P4-004,https://github.com/google-antigravity/antigravity-cli/tree/fdfd4becaee2439086d71e34ee06d326e06f7346,google-antigravity/antigravity-cli forge metadata,Google,2026-10-20T23:40:20Z,google-antigravity/antigravity-cli@fdfd4becaee2439086d71e34ee06d326e06f7346,official-docs,"Metadata and root listing only; no licence, no source; docs-only product"
SRC-P4-005,https://github.com/anomalyco/opentunnel/tree/4fd40e57091b5594a35bc2c4168ebef2accd90b9,anomalyco/opentunnel forge metadata,Anomaly,2026-10-20T23:42:03Z,anomalyco/opentunnel@4fd40e57091b5594a35bc2c4168ebef2accd90b9,official-docs,Discovery lead; metadata only (MIT)
SRC-P4-006,https://github.com/a2aproject/a2a-js/tree/8f106473cc3845e5860e4bfce89d6c38d7575fa8,a2aproject/a2a-js forge metadata,A2A Project,2026-10-20T23:41:56Z,a2aproject/a2a-js@8f106473cc3845e5860e4bfce89d6c38d7575fa8,official-docs,Discovery lead; metadata only (Apache-2.0); protocol coverage per SDK version not examined
SRC-P4-007,https://github.com/google/adk-recipes/tree/be63596f7eaeae0858c6a0746f48ed22429d1124,google/adk-recipes forge metadata (requested as google/adk-samples),Google,2026-10-20T23:41:56Z,google/adk-recipes@be63596f7eaeae0858c6a0746f48ed22429d1124,official-docs,Discovery lead; metadata only (Apache-2.0); repo name redirect
SRC-P4-008,https://api.github.com/repos/anomalyco/opencode/releases/latest,opencode latest GitHub release (V1 line) and V2 tag state,Anomaly,2026-10-20T23:21:04Z,v1.19.3 (latest release); tag v2.1.1 ba546ec1598a70db2570e9c6258028d955ba8f58 (no release object),official-docs,"Pin d898c048ae85 is V2 (merge-base of v2.1.1 is 11 commits behind pin); v1.19.3 not an ancestor"
SRC-P4-009,https://api.github.com/repos/google-gemini/gemini-cli/releases/latest,Gemini CLI latest GitHub release,Google,2026-10-20T23:38:37Z,v0.65.0 published 2026-10-20T21:17:57Z (after A2 probe),official-docs,"Release tags are on release branches; neither v0.64.0 nor v0.65.0 is an ancestor of pin b041de017114"
```

findings.csv:
```csv
FND-P4-001,P4,major,"opencode V2 is a rewrite; the 2026-08 dossier and any V1-based hosting adapter assumptions are stale",open,"F1; §7 R1-R12",H1; A1 named-project-coverage (REQ-POS-400),docs/research/P4_opencode_kilo_qwen_gemini.md#F1
FND-P4-002,P4,major,"Landscape row 'Kilo CLI' overstates the sandbox: writes also allowed to Kilo data roots, reads unconfined, Windows unsupported, off by default; auto mode and sandbox are separate switches",open,"F14, F16",Landscape addendum (coordinator); S1 (REQ-POS-408),docs/research/P4_opencode_kilo_qwen_gemini.md#F14
FND-P4-003,P4,minor,"Landscape row 'opencode' cites LSP feedback and fuzzy edit cascade; at the V2 pin LSP feedback is a TODO and the cascade has 3 stages",open,"F9; §7 R4-R5",Landscape addendum (coordinator); K3; K6,docs/research/P4_opencode_kilo_qwen_gemini.md#F9
FND-P4-004,P4,major,"Kilo, Qwen Code and Gemini CLI send product telemetry off-machine by default; hosting adapters must disable it",open,"F17, F24, F28",H1; H3; T1 (REQ-POS-424),docs/research/P4_opencode_kilo_qwen_gemini.md#F17
FND-P4-005,P4,major,"Sandbox-widening approvals need an approval class that auto-approvers, classifiers and remote peers cannot satisfy (Kilo enforces server-side)",open,"F16, F21, F23",S3; S7 (REQ-POS-412),docs/research/P4_opencode_kilo_qwen_gemini.md#F16
FND-P4-006,P4,major,"Gemini CLI subagents with omitted tools inherit all parent tools, contradicting its docs; Heniochos omitted grant must mean none or attenuated",open,"F25 CONTRADICTED",W1; S3 (REQ-POS-416),docs/research/P4_opencode_kilo_qwen_gemini.md#F25
FND-P4-007,P4,minor,"Gemini CLI A2A client and server are on the 0.3 line while the A2A pin is v1.0.1; interop must shim and record versions",open,"F26",L2; H2 (REQ-POS-420),docs/research/P4_opencode_kilo_qwen_gemini.md#F26
FND-P4-008,P4,minor,"Antigravity CLI (successor for Gemini CLI consumer users) is closed-source Go; OL-060 coverage needs a docs-only screen row",open,"F27",A1 named-project-coverage; P12,docs/research/P4_opencode_kilo_qwen_gemini.md#F27
FND-P4-009,P4,major,"opencode restart recovery is explicitly at-least-once with no effect idempotency; Heniochos effect seam must close the gap",open,"F5",R3; R5 (REQ-POS-405),docs/research/P4_opencode_kilo_qwen_gemini.md#F5
FND-P4-010,P4,minor,"Qwen Code comments attribute several constants to another product's source files; Heniochos must not adopt those constants on that basis",open,"§4.1 provenance caution (CONVENTIONS §8.6)",K2; W1,docs/research/P4_opencode_kilo_qwen_gemini.md#41-dossier-header
FND-P4-011,P4,info,"OL-060 verdicts: opencode, Kilo CLI, Qwen Code, Gemini CLI = compete + host (ACP; HTTP or daemon where available); none integrated as dependency",open,"§8",A1 named-project-coverage; P12; H1,docs/research/P4_opencode_kilo_qwen_gemini.md#8-assessment-steal--avoid--integrate
```

observation-obligations.csv:
```csv
OBS-P4-001,"Does Kilo's sandbox (v7.8.15) confine as F14-F15 state on macOS and Linux, and can a sandboxed command read and exfiltrate provider API keys under network deny or allowlist?",S1 (local spike; $0),S1 start,"Spike sheet: kilo at the pinned tag in a VM; attempt write outside allowWrite, write under .git, read of ~/.ssh, env dump, direct socket, proxy CONNECT with mismatched SNI and to a private IP",none (F14-F16 VERIFIED statically),S1 note,open
OBS-P4-002,"Do Qwen fork subagents achieve provider prompt-cache hits as claimed, and what is the cost delta versus fresh subagents?",W1 with K2 (paid; needs Q-24 provided: yes),After Q-24 credentials,"Measured cache read/write token counts for N fork vs fresh spawns on one provider, with variance and cost",none (F20 mechanism VERIFIED; cost effect vendor-claim),W1 note,open
OBS-P4-003,"At H1 start, which opencode line is the supported stable channel (V1 v1.19.x vs V2 v2.x), and has V2 regained LSP diagnostics?",H1,H1 start,"gh api releases/latest and tag list; re-read edit.ts TODO lines at the new pin",H1 adapter target choice,H1 note,open
OBS-P4-004,"What do Qwen's daemon event schema, A2A message handling and bwrap/Landlock argv actually define (resync reasons, task states, workspace-write reach)?",H2 with S1,H2 start,"Read docs/developers/daemon/09-event-schema.md, packages/cli/src/serve/routes/a2a.ts L40-L715 and packages/core/src/sandbox/bwrap-execution.ts at the then-current pin",none,H2 note,open
```

resource-log.csv:
```csv
P4,elapsed_minutes,28,,actual,"Single P4 worker from 2026-10-20T23:19:34Z (start heartbeat) to 2026-10-20T23:46:57Z (checks passed) per progress.md and date -u; static reading of four repos, 3 web fetches, forge metadata; no builds; no fan-out",2026-10-20T23:46:57Z
P4,inference_usd,,USD,not-measured,"Agent session for P4; no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-20T23:46:57Z
```
