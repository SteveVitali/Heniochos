# P2 — Audit DeepSeek Harness and the Cordis runtime

**Stream:** P · **Kind:** research
**Researched:** 2026-10-20
**Author:** P2 recovery worker (wave 1)
**Ledger rows covered:** P2
**Allocated REQ range:** REQ-POS-200 … REQ-POS-299
**Pins:**
- `deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317` (A2 PIN-003, `code-audit`; clone `~/heniochos-audits/deepseek-ai__deepseek-harness`). The pinned commit carries the git tag `dsh-v0.2.1-rc.2` (`git tag --contains HEAD`), and the root `package.json` says `0.2.1-rc.2`. The manifest records no GitHub release at the probe, so shipped and pinned code are the same tree.
- `cordiverse/cordis@df4431eb43086bd1f8263a0e8c03e9b7c5233b68` (A2 PIN-004, `code-audit`; clone `~/heniochos-audits/cordiverse__cordis`). `git describe` gives `v4.0.0-rc.11-14-gdf4431e`; `packages/core/package.json` says `4.0.0-rc.11`. The latest release, v4.0.0-rc.11, is a release candidate.
- Paper: arXiv:2608.25512v1, *A Programming Paradigm for Spatiotemporal Composability* (PDF sha256 `390775dbc9debdcf2ed1b076eed013387ca057630be3cb594617b2b742e48cf0`, 92 pages; the reading record is in `P2_artifacts/paper-reading.md`).
- Standards rows used: MCP `2026-07-28` and ACP v1 (`docs/research/A2_artifacts/standards-pins.csv`).
- Package versions (Claude Agent SDK, MCP client, ACP SDK, OTel, Codex app-server) come from DSH manifests at the pin. No registry tarballs were fetched, so no `dist.shasum` is recorded.
**Confidence overall:** medium-high. Every slice of both repositories was read statically at its pin, and every code citation below was re-read by this recovery worker. Nothing was built or run. Confidence is lower on the MCP revision DSH negotiates (owned by the SDK, which was not read) and on runtime behaviour that only a spike would show.

## 0. Scope and recovery provenance

- **Unit.** This note audits DeepSeek Harness (DSH) as a harness across the nine vertical slices (§2), and Cordis as the plugin runtime under it (§3). It reads the Cordis paper (§3.3 and the artifact) and closes with an assessment mapped to the A3 parts (§5).
- **Recovery.** A first P2 worker crashed after auditing both repositories and before writing the note. Its slice findings were not persisted. It left three artifacts plus local text extracts outside the repository (`/tmp/p2`: the paper PDF, whose sha256 matches the reading record, and its text). This recovery worker re-read, at the pins, every source line it cites. Paper statements were re-checked against the PDF text at the pages given. The artifacts were re-verified and corrected where needed (`composition-examples.md` E6; see F23).
- **Method.** Static reading only. No build, test run, install or paid call. No subagent fan-out was used.
- **Licence boundary.** Both repositories are MIT (manifest; `LICENSE` read at the DSH pin). No `ee/` or source-available tree was found in either. DSH vendors Cordis and its foundation libraries under `vendor/` under the same licence.
- **Website docs.** `https://deepseek-harness.github.io/deepseek-harness/` (fetched 2026-10-20T22:13:34Z, HTTP 200) is a client-rendered single-page app titled "DeepSeek Harness". Its route list mirrors the in-repo `docs/` tree, including the `cordis-tutorial` pages. P2 therefore cites the same docs at the pin, which outrank the website under the A2 precedence rule.

## 1. Answers in brief

1. **Vertical slices.** DSH is an "everything is a plugin" harness. The loop, model adapter, tool registry, session log, sandbox, approvals, compaction, subagents and telemetry are all Cordis plugins composed from layered YAML patches (F1, F12). Its strongest ideas for Heniochos:
   - typed turn exits with sticky `max-tokens` (F2);
   - "model-visible means logged", a durable append-only JSONL log with fsync, rollback and crash-tail repair (F10);
   - a synthetic `TOOL_OUTCOME_UNKNOWN` result on resume (F10);
   - fail-closed OS sandbox probes that report their enforcement level (F7);
   - per-call strictly-wider escalation (F8);
   - one subagent provider registry covering in-process children, ACP, Codex app-server and the Claude Agent SDK (F17, F18).

   Its weak points for Heniochos:
   - no step, token or cost budget anywhere in the loop (F2);
   - a sandbox vocabulary limited to file writes, so reads and network stay open (F7);
   - a denylist environment scrub (F9);
   - checkpoint-before-side-effect is an optional plugin, not an invariant (F11);
   - configuration rows that are executable JavaScript (F14);
   - default feedback-triggered upload of session content to a vendor collector (F16).
2. **Cordis model.** "Spatiotemporal composability" means two things:
   - *temporal*: every context mutation is an effect that carries its own inverse, unwound when the plugin unloads;
   - *spatial*: services are reactive coeffects. A plugin's activation is keyed by the identities of the providers it injects, so a provider swap reloads exactly its dependents, and dependents unload before their provider's effects are disposed.

   Cordis is a good design model for the A3 `compose` part (slots, lifecycles, revertible registration) (F22, F24, F27). It is a poor *mandatory* substrate for a library of parts:
   - it makes every part a Context plugin, against H7 (OL-036);
   - its access checks are bypassable by design and it is not a sandbox (F24, F25);
   - revert correctness is an author obligation (F25);
   - HMR rollback is narrower than the paper states (F26);
   - its evidence base is one ecosystem at a release-candidate major version (F28, F29).
3. **Composition and Claude Code/Codex.**
   - The spine (`dsh-agent` plus `dsh-agent-loop`) is a swappable plugin pair.
   - Subagents are providers on one `ctx.subagents` registry. Workflows are JavaScript scripts run in fresh sandboxed Node processes with `agent()`/`parallel()`/`pipeline()` hooks. Ralph is one such script: fresh child per round, structured report handoff.
   - Durability comes from the JSONL log plus a checkpoint policy plugin (F10, F11, F17, F19).
   - Claude Code runs through the Claude Agent SDK with a package-pinned runtime, a scrubbed environment, no session persistence and unattended deny-by-default approvals. Codex runs through its app-server over stdio with `approvalPolicy: never` by default. Only the final answer text returns, and neither child runs under DSH's sandbox seam (F18).
4. **Security and supply chain.** The developer preview disclaims security (`SAFETY.md`). It loads third-party plugins in-process with full host authority (F13, F15). Installs go through pnpm from npm with an npmmirror fallback by default, and the model can drive them via `plugin_manager` after one per-call approval (F13). Composition-time code execution comes through `!!js` (F14). Telemetry defaults to uploading on feedback (F16). These are patterns for Heniochos to avoid.

## 2. DeepSeek Harness dossier

### 2.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `deepseek-ai/deepseek-harness@687f282e8625` (tag `dsh-v0.2.1-rc.2`; commit date 2026-10-17T07:22:43Z) |
| Status | Developer preview: "THERE WILL BE COMPATIBILITY-BREAKING CHANGES" (`deepseek-ai/deepseek-harness@687f282e8625:README.md#L11-L13`, docs at pin). `SAFETY.md` says it "has not undergone a security audit and must not be treated as secure" and can "load third-party plugins" (`deepseek-ai/deepseek-harness@687f282e8625:SAFETY.md#L7-L9`, docs at pin) |
| Licence boundary | MIT throughout (`LICENSE`). `vendor/` holds MIT Cordis, loader, include and foundation libraries renamed into the `@deepseek-ai` scope (`deepseek-ai/deepseek-harness@687f282e8625:vendor/README.md#L3-L5`) |
| Size and layout | 351 `package.json` files under `packages/` (`find packages -name package.json \| wc -l`), plus `apps/` (Electron desktop), `python/` (Python SDK), `native/`, `vendor/`, `snapshots/`, `benchmarks/` |
| Language and runtime | TypeScript on Node; pnpm workspace |
| Shipped profiles | `web`, `headless`, `sdk`, `sdk-minimal`, `acp`, all built on bundle `dsh-base` (`deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L15-L27`, docs at pin) |
| Latest release vs pin | No GitHub release at the probe (A2 manifest). Git tags exist, and the pin is the newest tag |
| Built or run | No. Static reading only |

### 2.2 Slice table

Minutes are this recovery worker's re-read time. The crashed worker's per-slice minutes were not persisted; its total recorded activity was about 16 minutes (21:36:11Z–21:52:38Z, `progress.md`).

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Turn/step driver with typed exits and listener-decided retry. There is no step, token or cost budget | `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L314-L343`, `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L368-L391`, `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L504-L527` | 10 parallel-safe tool calls; retry only if an `agent/request-error` listener says so | kernel, budget · steal typed exits; avoid budget-less loop | 4 |
| context/compaction | examined | Ordered prompt sections. Runtime context is a durable user-role snapshot. Summary compaction of the oldest balanced span; spill and pruning are separate plugins | `deepseek-ai/deepseek-harness@687f282e8625:packages/core/system-prompt/src/index.ts#L170-L179`, `deepseek-ai/deepseek-harness@687f282e8625:packages/compaction/compaction-basic/README.md#L62-L76` | trigger `floor(min(0.8W, W−O−65536))`; keep newest 16% | context · steal | 3 |
| tools/ACI | examined | JSON-schema validation of arguments and outputs with no repair stage. Literal unique-match edit. MCP via the official client SDK 2.2.0 | `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/schema.ts#L597-L600`, `deepseek-ai/deepseek-harness@687f282e8625:packages/fs/tool-fs/src/edit.ts#L47-L50` | per-tool cooperative `timeoutMs`; parallelism opt-in per tool | tools · steal opt-in concurrency classifier | 3 |
| permissions/sandbox | examined | bwrap, Landlock or Seatbelt confine file *writes* only and fail closed. Reads and network stay open. Escalation is per call | `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/src/profiles.ts#L16-L23`, `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox/src/escalation.ts#L171-L207` | `workspace-write` rooted at cwd; network unrestricted | sandbox, authority · steal fail-closed and enforcement reporting; avoid file-only vocabulary | 5 |
| persistence/events | examined | Append-only JSONL session log: fsync per batch, partial-write rollback, crash-tail truncation, format v4 with migrations. Resume appends synthetic closers | `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-persistence-jsonl/src/index.ts#L1406-L1439`, `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/index.ts#L876-L896` | checkpoint policy mounted in base; no turn-boundary flush | ledger, effects · steal; avoid optional checkpointing | 4 |
| extension surface | examined | All behaviour is Cordis plugins composed by YAML patch layers. Plugins install through pnpm. Config rows may hold executable `!!js`. No signing | `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L130-L134`, `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/tools.ts#L103-L109` | npm registry with npmmirror fallback; build scripts held pending approval | compose, trust, distribution · steal seam triad; avoid in-process unsandboxed plugins and eval'd config | 6 |
| observability/eval hooks | examined | OTel *logs* export of session events, gated on feedback, to a vendor collector by default. No traces and no GenAI semconv. Replay fixtures from session JSONL | `deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L218-L225`, `deepseek-ai/deepseek-harness@687f282e8625:packages/llm/llm/src/types.ts#L175-L189` | `FEEDBACK_ONLY` upload | trace, evals · steal replay-from-log; avoid default upload | 3 |
| multi-agent | examined | One provider registry: spawn, fork, ACP, Codex, Claude Code, DSH SDK. Depth 1 and 8 active by default. Budgets are not propagated; Ralph and workflows run as scripts | `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/README.md#L25-L35`, `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/src/run.ts#L325-L350` | `maxDepth` 1; `maxActiveSubagents` 8; Claude Code `dontAsk`; Codex `never` | subagents, hosting, workflows · steal provider registry; integrate hosting adapters | 5 |
| protocols | examined | ACP agent (SDK 1.4.0, single version) and ACP client; MCP client; its own NDJSON JSON-RPC SDK protocol (TS and Python); AGENTS.md/CLAUDE.md; Agent Skills roots. No A2A or AG-UI | `deepseek-ai/deepseek-harness@687f282e8625:packages/acp/acp/src/index.ts#L180-L190`, `deepseek-ai/deepseek-harness@687f282e8625:packages/sdk/README.md#L12` | ACP replies with its one version | expose, hosting, instructions · integrate (host DSH as an ACP participant) | 3 |

### 2.3 Findings

### F1 — DSH is a harness built entirely from replaceable Cordis plugins composed by layered patches

**Claim:** Every DSH subsystem, including the agent loop, is a Cordis plugin. A running `dsh` is a plugin tree built at boot from ordered patch layers over an empty entry list.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L9-L11`: "Every part of the product is a plugin, including the model adapter, the tool registry, the session log, and the agent loop itself", and "There is no privileged core to patch".
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L15-L27`: profiles stack bundles. Layers apply in the order profile bundles → profile `cordis.patch.yml` → home patch → `--patch`, and a patch "replaces its whole config" or inserts rows.
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L57-L65`: core packages each own one `ctx` key.
- In code, the base bundle mounts the sandbox policy as an ordinary row (`deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L240-L247`).
- Worked examples: `P2_artifacts/composition-examples.md` E1–E2.
**Retrieved:** 2026-10-20T22:06:05Z
**Counter-evidence:** none found after reading the architecture map and the base bundle header. The loop is replaceable in principle, but other plugins depend on `dsh-agent` event shapes (F12).
**Implication for the spec:** This is the strongest public instance of the "kernel is just one composition" stance (A3 `kernel`: "No part depends on it"). Heniochos should keep that property. It should not copy the cost DSH pays for it: invariants such as durability (F11) and budgets (F2) become composition properties that a missing row silently drops.
**Outline delta:** CONFIRMS landscape §1 item 5 (DSH as a meta-harness that drives other harnesses) and EXTENDS OL-001 with a concrete all-plugin competitor.

### F2 — The loop has typed exits and listener-decided retry, but no step, token or cost budget

**Claim:** `Agent.turn` runs steps until the model stops calling tools, a listener rejects or stops the turn, the signal aborts, or an error is thrown. Each turn records one of `completed | blocked | max-tokens | aborted | error`. No step, turn, token or cost ceiling exists anywhere in `packages/`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L314-L343`: the step loop. A `reject` pre-step decision ends the turn as `blocked`. `max-tokens` is "sticky", so a later completed step cannot downgrade it.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L344-L367`: a failed step records recovered tool results before rethrowing. `agent/turn-stopping` runs before the turn closes.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L368-L391`: an abort becomes `aborted` with its cause, and other errors become structured `error`. `turn/end` is always appended.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L504-L527`: a stream error or abort is settled as `assistant/attempt`. The loop retries only when an `agent/request-error` waterfall listener returns `{ kind: 'retry' }`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/agent.ts#L547-L555`: `max-tokens`, no tool calls (`completed`), or execute tools and continue.
- `grep -rln -iE 'maxSteps|max-steps|maxTurns|stepBudget|turnBudget' packages --include=*.ts` returned no file.
**Retrieved:** 2026-10-20T22:06:05Z
**Counter-evidence:**
- Ralph has `maxRounds` (F19) and tools have cooperative timeouts (F3). Neither bounds an ordinary turn.
- Goal continuation is opt-in and records state rather than scheduling work (`deepseek-ai/deepseek-harness@687f282e8625:packages/goal/README.md#L12`, docs at pin).
**Implication for the spec:** K1 and the A3 `budget` part must own step, token, cost and wall-clock ceilings as kernel-envelope invariants with a typed `budget-exhausted` exit. Heniochos should adopt DSH's typed exits and sticky `max-tokens`. Retry policy as an interceptable decision is worth keeping, but it needs a default bounded policy rather than "no listener → no retry".
**Outline delta:** EXTENDS meta-plan §5 row 4 (execution envelope: budgets, stop/retry, typed exits) with a competitor that lacks budgets.

### F3 — Parallel tool calls are opt-in per tool, and timeouts are cooperative only

**Claim:** A tool joins a parallel group only if its classifier returns `true`. At most 10 parallel-safe calls run per step by default. Per-tool `timeoutMs` cannot hard-stop work that ignores cancellation.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/index.ts#L262-L281`: `timeoutMs` is "NEVER sent to the model". `isConcurrencySafe` makes "only `true`" opt in, and omission or exceptions mean exclusive.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/constants.ts#L5-L6`: the default is 10.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/index.ts#L303-L308`: configurable `maxParallelToolCalls`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/guard/timeout-policy/README.md#L12`: "cannot hard-stop downstream work".
**Retrieved:** 2026-10-20T22:06:05Z
**Counter-evidence:** none found.
**Implication for the spec:** K3 should adopt a default-exclusive, per-call concurrency classifier kept out of the model-visible schema. Hard termination belongs to the sandbox or process layer (S1), not the tool layer.
**Outline delta:** EXTENDS meta-plan §5 row 5 (tool registry).

### F4 — Prompt assembly is ordered and cache-aware, and every model-visible input is logged

**Claim:**
- System-prompt sections are concatenated in a central numeric order.
- Volatile runtime context (working directory, sandbox and approval policy, process paths) is kept out of the cached system prompt as an ordered user-role snapshot.
- Every model request must be reconstructable from the session log.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/system-prompt/src/index.ts#L52-L76`: `PromptSection` with `order` and a `complete` override.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/system-prompt/src/index.ts#L78-L90`: "Dynamic model context materialized as a durable user-role snapshot".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/system-prompt/src/index.ts#L170-L179`: context orders, with the comment "Process-specific paths and endpoints stay out of the cached system prompt".
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L118-L124`: "**Model-visible means logged.** Every model request must be reconstructable from the log."
- Instruction files: `AGENTS.md`, `CLAUDE.md` and `.local` variants, 1 MiB per source (`deepseek-ai/deepseek-harness@687f282e8625:packages/context/agent-instructions/src/config.ts#L11-L14`).
**Retrieved:** 2026-10-20T22:07:00Z
**Counter-evidence:** none found. The no-drift guarantee for plugin message projections was read in docs only (L124), not in code.
**Implication for the spec:**
- K2 should adopt a stable → volatile split, with volatile context as a logged user-role snapshot rather than prompt text.
- R1 should adopt "model-visible means logged" as a ledger invariant: a run can be replayed exactly only if every model-visible input is a ledger event.
**Outline delta:** CONFIRMS meta-plan §5 rows 1 and 6 (ledger as the source of the context).

### F5 — Compaction summarises the oldest balanced span, with pruning and spill as separate plugins

**Claim:** `compaction-basic` triggers at `floor(min(W×0.8, W−O−65536))` tokens. It replaces the oldest balanced span with one model-written summary, keeps the newest 16% of `W−O` verbatim, and retries once after a confirmed overflow. Tool-result pruning and large-result spill are separate plugins.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/compaction/compaction-basic/src/config.ts#L19-L23`: `DEFAULT_THRESHOLD_RATIO = 0.8` and `DEFAULT_RETAIN_RATIO = 0.16`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/compaction/compaction-basic/README.md#L62-L76`: trigger formula, `headroomTokens` 65536, `compactionRetries` 1, `maxOverflowRetries` 1.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/compaction/compaction-basic/README.md#L82`: "The oldest balanced span is replaced by one summary message".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/compaction/compaction-basic/README.md#L90`: the pruner runs only after a trigger qualifies.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/spill/spill-policy/README.md#L12`: head/tail plus a path to the full result.
**Retrieved:** 2026-10-20T22:07:00Z
**Counter-evidence:** the summary algorithm itself was read at README level, not in code (`partial` depth inside an examined slice).
**Implication for the spec:** K2's C0 strategy can match this shape: threshold plus retained tail plus overflow retry. Large-result spill (K3 handles to off-context results) and pruning should be separately adoptable strategies under one compaction seam.
**Outline delta:** CONFIRMS meta-plan §5 row 6.

### F6 — Tool calls are schema-validated in and out, with no repair stage; MCP comes from the official SDK

**Claim:**
- `defineTool` validates arguments before `execute`, and the registry validates each success value against the tool's output schema.
- No argument-repair stage exists.
- The edit tool is a literal unique-match replace.
- MCP uses `@modelcontextprotocol/client` 2.2.0, and no DSH code sets a protocol revision.
**Status:** PARTIALLY VERIFIED (the negotiated MCP revision is owned by the SDK, which was not read)
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/schema.ts#L597-L600`: argument violations throw `ToolArgsError`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/tools/src/index.ts#L1839-L1843`: output violations throw `ToolOutputError`.
- `grep -rn -i repair` over `core/tools` and `core/agent-loop` finds only the crash-repair comment (F10).
- `deepseek-ai/deepseek-harness@687f282e8625:packages/fs/tool-fs/src/edit.ts#L47-L50` and `deepseek-ai/deepseek-harness@687f282e8625:packages/fs/tool-fs/src/edit.ts#L94-L97`: `old_string` "must appear exactly once" unless `replace_all`, and sandbox escalation fields are added to the schema.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/mcp/mcp-client/package.json#L42`.
- `grep protocolVersion` over `packages/mcp/*/src` returned nothing.
**Retrieved:** 2026-10-20T22:07:00Z
**Counter-evidence:** none found for validation. For MCP, the 2.x SDK may negotiate 2026-07-28, but this was not checked.
**Implication for the spec:**
- K3's validate → repair → strict pipeline is a deliberate departure from DSH (strict validation with no repair). A10 or a spike should measure whether repair is worth it.
- H2 and K3 must record the negotiated MCP revision in the ledger. DSH leaves it implicit.
**Outline delta:** EXTENDS meta-plan §5 row 5.

### F7 — The local sandbox confines file writes only and fails closed; reads and network stay open

**Claim:**
- `dsh-sandbox-local` wraps commands in bwrap or Landlock (Linux), Seatbelt (macOS) or Windows ACLs. All three POSIX profiles grant read access to `/` and add write grants only for the workspace and `/tmp`.
- The policy vocabulary has no network, process or credential dimension.
- An unusable runner fails closed, and each run reports `full` or `partial` enforcement.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/src/profiles.ts#L16-L23`: bwrap `--ro-bind / /`, `--unshare-pid`, no `--unshare-net`. Workspace and `/tmp` are writable in `workspace-write`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/src/profiles.ts#L30-L36`: Landlock `readOnly: ['/']`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/src/profiles.ts#L51-L57`: Seatbelt `(allow default)(deny file-write*)` plus writable roots.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox/README.md#L166` and `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-policy/README.md#L147`: "the seam expresses no network, process, syscall, device, or credential restrictions".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/README.md#L12` and `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/README.md#L57`: `SANDBOX_UNAVAILABLE` "rather than running the command unconfined".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/README.md#L53`: the partial cases are the Windows ACL rung and older Landlock ABIs.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/fs/fs-sandbox/README.md#L28`: in-process file tools confine writes, "while reads stay unconfined".
- Default mode: `deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L243-L247` (`DSH_PERMISSION_MODE ?? 'workspace-write'`, root `process.cwd()`).
**Retrieved:** 2026-10-20T22:07:38Z
**Counter-evidence:** `runnerCommand` lets an operator substitute a runner, and "full enforcement is asserted" without probes (`deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox-local/README.md#L45`).
**Implication for the spec:**
- S1 should steal the fail-closed probe, the reported enforcement level and the shared write-root helper (one policy for shell and file tools).
- S1 should reject the file-write-only vocabulary. Under DSH's default an approved command can read `~/.ssh` and exfiltrate over the network. The Heniochos default-on sandbox needs read scoping and a network default (S1, S4).
**Outline delta:** EXTENDS meta-plan §5 rows 8 and 20, and CONFIRMS T2's premise that "sandboxing" claims differ widely in what they cover.

### F8 — Escalation is per call, strictly widening and fail-closed without an approver

**Claim:** A tool call can request a strictly wider sandbox mode (`read-only` → `workspace-write` → `danger-full-access`) with a justification. The grant is `allowed-once` for that call, and a missing approver or channel rejects the call.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox/src/escalation.ts#L28-L31`: `WIDER_MODES`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sandbox/sandbox/src/escalation.ts#L171-L207`: the widening check at execution, errors when no approval service or agent exists, and `allowed-once` returns the mode for "the one call that asked". Rejection text tells the model to "stop and explain instead of working around it".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/interaction/user-approval/src/types.ts#L32`: the outcome set.
**Retrieved:** 2026-10-20T22:07:38Z
**Counter-evidence:** the approval UI and persistence of approvals (`approval/asked`) were not traced end to end.
**Implication for the spec:** S3 and S7 should adopt per-call, strictly-widening grants checked at execution (not in the schema), with typed outcomes `allowed-once | rejected | cancelled | unavailable` recorded on the ledger. This also fits A3 F5: approval decisions should live outside the harness.
**Outline delta:** CONFIRMS meta-plan §5 row 9.

### F9 — Child processes get a denylist-scrubbed environment, and credentials fall back to the cwd's `.env`

**Claim:**
- Every harness child starts from the parent environment minus names matching `/KEY|PASSWORD|SECRET|TOKEN/i` and `DSH_*`, which is a denylist.
- Credentials resolve from `$DSH_HOME/.credentials.yaml`, then the process environment, then the invocation directory's `.env`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subprocess/subprocess/src/index.ts#L47`: `SENSITIVE_ENV_PATTERN`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subprocess/subprocess/src/index.ts#L66-L80`: `scrubbedParentEnv()` keeps `PATH`, `HOME`, locale and proxy variables.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/credentials/credentials-local/src/index.ts#L1-L8`: precedence `.credentials.yaml` > process environment > `<invocation cwd>/.env`.
**Retrieved:** 2026-10-20T22:07:38Z
**Counter-evidence:** none found.
**Implication for the spec:** S4 should use an allowlist, not a denylist (derivation). Names such as `DATABASE_URL` or `*_CREDENTIALS` carry secrets without matching the pattern. A credential source inside the workspace (`.env` in cwd) lets repository content supply or shadow credentials, so it should be opt-in.
**Outline delta:** EXTENDS meta-plan §5 row 20 (C0 rule: no secrets in context).

### F10 — The session log is an fsync'd append-only JSONL file with crash-tail repair and synthetic closers on resume

**Claim:**
- Session events are appended to a per-session JSONL file, with fsync per batch.
- A failed write is truncated back to its previous size, and a crash tail is truncated on open.
- The format is versioned (v4, with adjacent migration packages).
- Resume takes exclusive write ownership and appends synthetic closers for an interrupted turn, including `TOOL_OUTCOME_UNKNOWN` results for calls whose outcome was not recorded.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-persistence-jsonl/src/index.ts#L1406-L1439`: append, `sync()`, and "restore the previous size … leaving partial bytes would create duplicate sequence numbers".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-persistence-jsonl/src/index.ts#L1441-L1461`: rollback and crash-tail `repair`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-persistence-jsonl/src/format.ts#L298-L304`: the log path is per format generation.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/session/src/types.ts#L90`: `SESSION_FORMAT_VERSION = 4`, with `session-format-v0-to-v1` … `v3-to-v4` packages under `packages/session/`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/agent-loop/src/index.ts#L876-L896`: `open(id, 'write')` "excludes a concurrent resume", then `interruptedTurnClosers`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/session/src/repair.ts#L14-L28`: `TOOL_NOT_STARTED`, `TOOL_OUTCOME_UNKNOWN`, and the `interrupted` vs `forked` causes.
**Retrieved:** 2026-10-20T22:07:58Z
**Counter-evidence:** no tool-level idempotency keys were found. A tool whose outcome is unknown is reported to the model, not reconciled.
**Implication for the spec:**
- R1, R3 and R4 should steal: fsync-and-rollback append, crash-tail truncation, an exclusive writer claim, and a typed "outcome unknown" result surfaced on resume.
- Heniochos should go further. Effects should carry idempotency keys so an unknown outcome can be reconciled rather than handed to the model (R3).
**Outline delta:** CONFIRMS meta-plan §5 rows 1–2 and EXTENDS them with a concrete crash-repair design.

### F11 — Checkpoint-before-side-effect is a removable policy plugin, not a loop invariant

**Claim:** The loop does not flush at turn boundaries. `dsh-session-checkpoint-policy` flushes the log before each model call, before each top-level tool body and at each pre-step, and fails closed. Removing that row removes the guarantee.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/core/session/src/types.ts#L290-L298`: "The loop does not await a flush at turn boundaries: `dsh-session-checkpoint-policy` owns the per-request durability checkpoint".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-checkpoint-policy/src/index.ts#L52-L83`: listeners on `llm/stream`, on `tools/execute` (top-level only: `exec.parent !== undefined` skips the flush) and on `agent/pre-step`. "Checkpoint failures are fail-closed".
- Worked table: `P2_artifacts/composition-examples.md` E3.
**Retrieved:** 2026-10-20T22:07:58Z
**Counter-evidence:** the base bundle mounts the policy, so default compositions are durable (E3).
**Implication for the spec:** R3 and K7 must make checkpoint-before-side-effect a property of the effect seam that composition cannot remove, or require conformance tests to assert it for every shipped composition. In Heniochos, durability is a contract, not an optional row.
**Outline delta:** EXTENDS meta-plan §5 row 2.

### F12 — Extension is by "seams" (Service Definition / Provider / Consumer) and documented events, and Claude Code and Codex hooks can be reused

**Claim:**
- DSH adds behaviour by mounting plugins on documented extension points. A capability is a seam with three roles: a definition, providers, and consumers.
- Extension plugins depend on definitions, never on concrete providers.
- Experimental bridges run existing Claude Code or Codex `hooks.json` command hooks.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L130-L134`: the seam triad. One provider swap moves Bash, PTY and LSP together to a remote sandbox.
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L142-L163`: a "where new behavior goes" table that maps each goal to a `ctx` service or event.
- `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L69-L75`: three event domains (durable session events, live `agent/*`, capability `fs/*`/`tools/*`/`telemetry/*`).
- `deepseek-ai/deepseek-harness@687f282e8625:packages/README.md#L98`: "Extension plugins depend on Service Definitions, never concrete providers".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/hooks-claude-code/README.md#L12` and `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/hook-protocol/README.md#L12`: hooks can block prompts or tool calls, add context, or force another turn.
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:**
- Two in-repo docs disagree. `deepseek-ai/deepseek-harness@687f282e8625:packages/README.md#L67` describes "model-written mount/unmount". `deepseek-ai/deepseek-harness@687f282e8625:packages/extensions/cordis-host-runner/README.md#L12` says "no model tool creates dynamic definitions".
- In code, the `extensions/` packages register only `cordis_inspect_list` and `cordis_inspect_query` (`deepseek-ai/deepseek-harness@687f282e8625:packages/extensions/tool-cordis/src/index.ts#L21-L45`). Model-initiated persistent changes go through `plugin_manager` (F13).
- Implementation outranks docs: the L67 wording is stale.
**Implication for the spec:**
- K7 and A3 `compose` should adopt the definition/provider/consumer triad as the part-contract shape. It maps directly to A3's seam pseudo-signatures.
- K5 should evaluate hooks compatibility with Claude Code/Codex `hooks.json` as a cheap adoption lever.
**Outline delta:** CONFIRMS OL-036 (parts with injected seams) and EXTENDS meta-plan §5 rows 10 and 37.

### F13 — Plugins install through pnpm from npm with an npmmirror fallback, run outside the sandbox, and can be installed by the model after one approval

**Claim:**
- Plugin Manager installs bundles with pnpm. Registries are asked in turn, and the default fallback is `https://registry.npmmirror.com/` when the configured registry is unreachable or lacks the package.
- Dependency build scripts are held until approved.
- The model-facing `plugin_manager` tool needs `danger-full-access` or a per-call approval, after which installed host code runs outside the workspace sandbox.
- No signature or provenance check was found.
**Status:** VERIFIED (for the absence of signing: no check found by search)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/registry.ts#L13-L17`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/index.ts#L210-L217`: `fallbackRegistries` defaults to `[NPMMIRROR_REGISTRY]`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/README.md#L56` and `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/README.md#L85`: the fallback continues "while a registry is unreachable, times out, or answers that it has no such package or version".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/build-approval.ts#L1-L12`: pnpm's pending build scripts.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/tools.ts#L103-L109`: the escalation justification reads "installed Host code runs outside the workspace sandbox".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/src/index.ts#L546-L548`: build approvals are applied from the tool's `approvedBuilds` argument.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/boot/plugin-manager/README.md#L31`: the tool is enabled in Creator mode.
- `grep -n -iE 'signature|provenance|trust'` over the README found only a timeout sentence. `grep -E 'ignore-scripts|integrity'` over `src/` found only `allowBuilds` handling and an `integrity` failure class.
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** pnpm verifies lockfile integrity for locked packages (an `integrity` failure class exists). Build scripts need explicit names, not a blanket allow.
**Implication for the spec (derivation):**
- A first install resolves through whichever registry answers, so the default trust base includes a third-party mirror.
- A DSH plugin is in-process host code with full Node authority (F15; paper §6.3, F25), so a plugin install is equivalent to arbitrary code execution.
- S6 and U5 must therefore:
  - pin plugin sources to configured registries only, with no silent mirror fallback;
  - record provenance and signature verification as ledger events;
  - treat model-initiated installs as an authority escalation distinct from a sandbox mode;
  - run untrusted plugins out of process.
**Outline delta:** EXTENDS meta-plan §5 rows 21 and 37, and answers the brief's supply-chain question for DSH.

### F14 — Composition configuration is executable JavaScript (`!!js` evaluated with `new Function` + `with` + `eval`)

**Claim:** Cordis's loader, both upstream and vendored in DSH, evaluates YAML `!!js` scalars in entry `config` and `disabled` with `new Function('ctx','expr','with (ctx) { return eval(expr) }')`. DSH's base bundle relies on this for defaults. Any layer that can write a patch file can therefore execute code at composition time.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:vendor/loader/src/config/utils.ts#L3-L9` and `cordiverse/cordis@df4431eb4308:packages/loader/src/config/utils.ts#L1-L12`: the identical evaluator.
- `cordiverse/cordis@df4431eb4308:packages/include/src/index.ts#L16-L24`: the YAML `!!js` type.
- `cordiverse/cordis@df4431eb4308:packages/loader/src/config/entry.ts#L64-L68`: `disabled` evaluated.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L243-L247` and `deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L218-L225`: environment-driven defaults.
- `deepseek-ai/deepseek-harness@687f282e8625:AGENTS.md#L127`: "cordis.yml allows `!!js` … under plugin `config` and entry `disabled`".
- Worked example: `P2_artifacts/composition-examples.md` E7.
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** in DSH the layers are the user's own files and installed bundles, all code the user already runs, so `!!js` adds no new principal in the single-user case. The risk appears when compositions are shared, downloaded or model-edited.
**Implication for the spec:** Declarative agent definitions (A3 `compose`, K7 C1) must be data. Environment and conditional values should come from a closed expression language or typed references, never `eval`. A shared or downloaded definition must not be able to execute code on load.
**Outline delta:** EXTENDS meta-plan §5 row 10 (declarative harness definitions C1).

### F15 — DSH's in-process "sandbox" for dynamic plugins is explicitly not a security boundary

**Claim:** Dynamic plugin host halves run in a `node:vm` realm. DSH documents that this "is not a security boundary", that declared services reach the live runtime, and that `vmTimeoutMs` bounds only synchronous evaluation.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/extensions/cordis-host-runner/README.md#L12`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/extensions/cordis-host-runner/README.md#L62`: "Treat a dynamic package like bash access".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/extensions/cordis-host-runner/README.md#L139`.
- This matches the paper's §6.3 position (F25).
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** none. The host runner's code was not read; the claim rests on DSH's own docs, which state a limitation rather than a guarantee.
**Implication for the spec:** S6 must not count language-level isolation (vm realms, Proxy capability checks) as sandboxing. Untrusted extension code runs under S1/S2 process or VM isolation.
**Outline delta:** CONFIRMS meta-plan §5 rows 8 and 21.

### F16 — Telemetry is OTel logs only, and by default uploads session content to a DeepSeek collector on explicit feedback

**Claim:**
- `dsh-session-telemetry-otel` exports each session event as one OTLP *log* record.
- The base bundle defaults to `FEEDBACK_ONLY` with exporter `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. This mode uploads the canonical session prefix, including context, when the user gives feedback, tagged with a random anonymous user id.
- No OTel traces and no GenAI semantic-convention attributes are emitted.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-telemetry-otel/src/index.ts#L30-L37`: modes and default.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/bundle/base/cordis.patch.yml#L210-L225`: the anonymous `user.id` and the default exporter URL (overridable by `DSH_TELEMETRY_OTLP_URL`; mode by `DSH_TELEMETRY_MODE`).
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-telemetry-otel/README.md#L14` and `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-telemetry-otel/README.md#L36-L37`: `FEEDBACK_ONLY` "releases the canonical prefix through that feedback, including context", and `DISABLED` sends nothing.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/session/session-telemetry-otel/README.md#L72`: one `session-log` record per event.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/telemetry/otel/package.json#L32-L38`: logs SDK only.
- `grep -rln 'gen_ai\.'` over `packages/**/*.ts` returned no file.
**Retrieved:** 2026-10-20T22:13:18Z
**Counter-evidence:** upload needs an explicit user feedback action, and `DISABLED` is one environment variable away. Redaction rules exist on the seam (README L30, not traced).
**Implication for the spec:**
- T1 and T2 should treat DSH as evidence that a session log can feed observability directly: one record per ledger event.
- Heniochos must default to no off-machine export. Any export is an explicit, ledger-recorded configuration.
- Heniochos should emit GenAI-semconv spans in addition to (not instead of) ledger-shaped logs.
**Outline delta:** EXTENDS meta-plan §5 row 16.

### F17 — Subagents are providers on one registry, bounded by depth and concurrency only

**Claim:**
- `ctx.subagents` is a named provider registry. Shipped providers: fresh in-process spawn, fork from parent history, ACP child, Codex child, Claude Code child, and an out-of-process DSH child via the SDK.
- Defaults are `maxDepth` 1 and `maxActiveSubagents` 8.
- No token, cost or time budget propagates to children.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/README.md#L25-L35`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/index.ts#L193-L199`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/depth.ts#L28-L36`: depth is the maximum of the session header and runtime options.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/README.md#L49`: depth 0 disables delegation, and 1 permits direct children only.
- The F2 grep for budget names covers `packages/subagent` too.
- Agent Teams (experimental): durable roster and task board over continuable subagents (`deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/agent-team/README.md#L12`).
**Retrieved:** 2026-10-20T22:13:18Z
**Counter-evidence:** none found.
**Implication for the spec:**
- W1 should steal one provider interface that covers in-process, forked and foreign-harness children. This is A3's `subagents` + `hosting` overlap: a child run "may execute in-process".
- Unlike DSH, W1 must attenuate authority and budget on spawn (A3 `subagents` row).
**Outline delta:** CONFIRMS meta-plan §5 row 22 and EXTENDS it with the budget gap.

### F18 — Claude Code and Codex are driven as unattended children through their official SDK and app-server, outside DSH's sandbox

**Claim:**
- The Claude Code provider calls the Claude Agent SDK (0.3.263) with:
  - a package-pinned runtime;
  - `env` = scrubbed parent plus explicit overlay;
  - `persistSession: false`;
  - `permissionMode` from config (default `dontAsk`);
  - a `canUseTool` that denies every approval request, unless `bypassPermissions` turns on `allowDangerouslySkipPermissions`.
- The Codex provider speaks the app-server protocol (0.153.4) over stdio, with `approvalPolicy: never` and the native sandbox by default.
- Both return only the final answer text.
- Neither provider routes the child through DSH's `ctx.sandbox`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/src/run.ts#L325-L350`: the options and the deny path.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/src/run.ts#L351-L375`: elicitation is declined, dialogs are cancelled, and a custom `spawnClaudeCodeProcess` is used.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/package.json#L48`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/README.md#L12`: "reasoning, tool traffic, stderr, usage, and workspace diffs stay out of the parent Session".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/README.md#L45`: `dontAsk`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-claude-code/README.md#L56`: credentials must be passed in explicit `env`, and `settingSources` is omitted.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-codex/src/wire.ts#L1-L5`: app-server 0.153.4.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-codex/src/wire.ts#L32-L43`: permission parameters per mode.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-codex/src/run.ts#L135-L137`: a package-local binary, "independent of the host `PATH`".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-codex/README.md#L45-L52`: modes.
- `grep -il sandbox` over `subagent-claude-code/src` found nothing. In `subagent-codex/src`, `sandbox` appears only as Codex's own `thread/start` parameter.
**Retrieved:** 2026-10-20T22:13:18Z
**Counter-evidence:** the children still run under their own native permission systems: Claude Code's `dontAsk` and Codex's native sandbox. "Outside DSH's sandbox" does not mean unconfined.
**Implication for the spec:**
- H1 can steal the adapter shape: official SDK or app-server, a pinned binary not taken from `PATH`, a scrubbed env with explicit credentials, persistence off, and an unattended approval responder.
- H1 should not copy the final-text-only return. A3 F9 requires hosted participants to lift events (tool calls, usage, diffs) with a mediation value.
- H1 must also wrap the child process in Heniochos's sandbox (S1/S2), not only the child's native controls. T4's hosted-participant thesis depends on "same sandboxes, policies, ledger" (meta-plan §4).
**Outline delta:** CONFIRMS landscape §1 item 5 and EXTENDS meta-plan §5 row 26 (participant ABI).

### F19 — Ralph and workflows are sandboxed JavaScript scripts that drive subagents, with no overall deadline

**Claim:**
- `tool-ralph` generates a workflow script that runs up to `maxRounds` (default 256) fresh child agents. Each child receives only the objective and the previous schema-validated report. The script stops on `complete`, `blocked`, a failed round, or the round limit, and the reports are not independently verified.
- Workflows (`workflow-ptc`) run scripts in fresh Node processes under the session's file sandbox policy, with `agent()`, `parallel()`, `pipeline()`, `phase()` and `log()` hooks and no overall elapsed deadline.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/tool-ralph/src/index.ts#L18`: injects `tools`, `workflowEngine`, `subagents`, `systemPrompt`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/tool-ralph/src/index.ts#L35`: default 256.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/tool-ralph/src/index.ts#L149-L174`: the round loop and its exits.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/tool-ralph/README.md#L12`: "those reports are not independently verified".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/workflow/workflow-ptc/README.md#L12`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/workflow/workflow-ptc/src/index.ts#L103-L104`: injects `subagents`, `ptcRuntime`, `sandboxPolicy`, `workingDirectory`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/ptc-runtime/ptc-runtime-node/README.md#L12`: a fresh process per call under the Bash sandbox policy.
- The scenario snapshot uses `maxRounds: 64` (`deepseek-ai/deepseek-harness@687f282e8625:snapshots/session/ralph-loop/cordis.yml#L1-L7`).
- Chain diagram: `P2_artifacts/composition-examples.md` E5.
**Retrieved:** 2026-10-20T22:13:18Z
**Counter-evidence:** cancellation stops the process and disposes child agents (workflow-ptc README L12). That gives a manual bound, not a budget.
**Implication for the spec:**
- W2 should steal "a workflow is a program with `agent()`/`parallel()` hooks run in a sandboxed process", with each `agent()` call a child run on the ledger.
- K6 should steal Ralph as a *pattern*: a fresh context per round, the workspace as memory, and a schema-validated handoff.
- Heniochos must add a verifier gate (K6) instead of trusting `complete`. It must also add a wall-clock or cost budget to every workflow run (F2, F17).
**Outline delta:** EXTENDS meta-plan §5 rows 23–24.

### F20 — Protocol roles: ACP agent and client, a proprietary NDJSON SDK protocol, an MCP client, AGENTS.md and Agent Skills; no A2A or AG-UI

**Claim:**
- DSH serves ACP as a single-version agent through `@agentclientprotocol/sdk` 1.4.0, and consumes ACP agents as subagents.
- It exposes its own newline-delimited JSON-RPC SDK protocol over stdio, with TypeScript and Python clients.
- It is an MCP client.
- It loads `AGENTS.md`/`CLAUDE.md` and skills from `.dsh/skills`, `.agents/skills` and user roots.
- No A2A or AG-UI dependency exists.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/acp/acp/package.json#L30`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/acp/acp/src/index.ts#L180-L190`: "Single-version agent". `protocolVersion: PROTOCOL_VERSION`, with session `close`, `list` and `resume` capabilities.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/acp/README.md#L12`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/sdk/README.md#L12`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/skill/skill-filesystem/src/index.ts#L245-L259`.
- `deepseek-ai/deepseek-harness@687f282e8625:packages/context/agent-instructions/src/config.ts#L11-L14`.
- `grep -rln -iE '"@a2a-js|a2a-protocol|@ag-ui'` over `packages/**/package.json` returned nothing.
**Retrieved:** 2026-10-20T22:07:00Z
**Counter-evidence:** the ACP SDK's `PROTOCOL_VERSION` value (expected v1, per the A2 standards row) was not read in the SDK.
**Implication for the spec:** H1 and H2 can host DSH as a participant through its ACP agent (preferred, standard) or its SDK protocol (richer events, proprietary). Heniochos's ACP adapter must handle single-version peers by refusing with a typed error when versions do not overlap (CONVENTIONS §10 negotiation rule).
**Outline delta:** EXTENDS meta-plan §5 row 27 and OL-060 (host verdict for DSH).

### F21 — DSH's vendored Cordis lags upstream and lacks upstream's dependent-before-provider teardown

**Claim:**
- DSH vendors Cordis `4.0.0-rc.7` (upstream commit `56b3d4f7…`) and loader `1.0.0-rc.5`, with local modifications.
- Its fiber `_unload` disposes effects without waiting for dependents.
- Upstream `rc.11` at the P2 pin drains dependents first, and DSH's own upgrade plan, still "proposed", lists that behaviour as required evidence.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:vendor/README.md#L19-L20`.
- `deepseek-ai/deepseek-harness@687f282e8625:vendor/cordis/src/fiber.ts#L675-L696`: `Promise.all` over disposables, with no dependent wait.
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L445-L452`: "the effects of this fiber are only disposed after every dependent has unloaded".
- `deepseek-ai/deepseek-harness@687f282e8625:vendor/cordis-rc11-upgrade-plan.md#L3`: "Status: proposed".
- `deepseek-ai/deepseek-harness@687f282e8625:vendor/cordis-rc11-upgrade-plan.md#L42`: row 4a requires "dependent-before-provider teardown".
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** DSH may compensate elsewhere (for example, agent-loop retains resources through agent teardown, `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L75`). The vendored loader's local patches were not diffed.
**Implication for the spec:** Even Cordis's flagship consumer forks the runtime and trails it by several release candidates. That is evidence against making an external rc-stage runtime a mandatory Heniochos dependency (F29). L3's dependency policy should treat vendoring of a core runtime as a cost signal.
**Outline delta:** EXTENDS meta-plan §5 row 14 (dependency policy).

## 3. Cordis dossier

### 3.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `cordiverse/cordis@df4431eb4308` (2026-10-16; 14 commits after tag `v4.0.0-rc.11`) |
| Packages read | `core` (fiber, reflect, context, registry, utils, tests), `loader` (entry, isolate, utils), `include` (YAML type, patch, journal), `hmr`. Not read: `create`, `group`, `logger-console`, `timer` |
| Licence boundary | MIT (manifest). No non-OSI tree seen |
| Release vs pin | Latest release `v4.0.0-rc.11` (2026-10-14), a release candidate. The drain logic F23 relies on is present at the tag (per the reading record: `git show v4.0.0-rc.11:packages/core/src/fiber.ts`) |
| What it is | A TypeScript runtime for composable plugins: a context with effects, services, events and an inject-declared dependency set (`cordiverse/cordis@df4431eb4308:packages/core/src/context.ts#L9-L18`) |
| Paper | arXiv:2608.25512v1 read for §1, §5 and §6, and Table 2 (record in `P2_artifacts/paper-reading.md`). §2–§4 (formal calculus and metatheory) and §7 were skimmed by heading only |
| Built or run | No |

### 3.2 Slice table

Cordis is a component runtime, not an agent harness, so six of the nine slices do not apply to it. Its agent-facing behaviour is audited through DSH in §2.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | n/a(no agent loop: Cordis is a plugin runtime; DSH's loop is in §2) | — | — | — | — | 0 |
| context/compaction | n/a(no model context) | — | — | — | — | 0 |
| tools/ACI | n/a(no tool layer) | — | — | — | — | 0 |
| permissions/sandbox | examined | Inject declarations act as capability requests checked by a Proxy. The unchecked `ctx.get` and fiber-less sites bypass them. No sandbox, by the paper's own account | `cordiverse/cordis@df4431eb4308:packages/core/src/reflect.ts#L93-L124`, `cordiverse/cordis@df4431eb4308:packages/core/src/reflect.ts#L177-L187` | all plugins share one realm | authority, trust · avoid treating it as authority | 4 |
| persistence/events | examined | No durable state. Events are an in-process bus with waterfall interception (`internal/get`). Config write-back goes through a journal routed to the owning file or patch | `cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L186-L191` | — | compose · steal ownership routing for layered config | 3 |
| extension surface | examined | Fibers, effects with inverses, reactive DI keyed by provider identity, isolate/intercept realms, declarative loader, HMR | `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L383-L412`, `cordiverse/cordis@df4431eb4308:packages/hmr/src/index.ts#L405-L423` | inject keys all required | compose · steal ideas, avoid as mandatory substrate | 10 |
| observability/eval hooks | partial(timebox: `logger.ts` and `logger-console` not read) | Fiber state changes emit `internal/status` | `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L353-L367` | — | trace · observe lifecycle as events | 1 |
| multi-agent | n/a(no agent concept) | — | — | — | — | 0 |
| protocols | n/a(no wire protocol; in-process API only) | — | — | — | — | 0 |

### 3.3 Plugin-model analysis (spatiotemporal composability)

**The model, as implemented at the pin.**

1. **Fiber.** Each plugin instance is a *fiber* with states `PENDING`, `LOADING`, `ACTIVE`, `FAILED`, `DISPOSED`, `UNLOADING` (`cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L78-L85`).
2. **Temporal composability (revertible effects).** Every mutation of the shared context goes through `ctx.effect(execute)`, which collects the inverses that `execute` returns. Inside one effect the inverses run in reverse order, and the wrapper fires at most once (`cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L275-L307`, `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L308-L337`). Registering a service, a listener or a child plugin is an effect, so unloading a plugin unwinds everything it did inside the process (paper §5.1.1, p. 59).
3. **Spatial composability (reactive coeffects).** A plugin declares `inject` keys. Its activation *epoch* is the fiber revision plus the `uid` of every injected provider currently `ACTIVE`, and if any key is unbound the epoch is `INACTIVE` (`cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L383-L394`). An epoch change from inactive starts a reload, and any other change starts an unload, which chains into a reload if the target is still satisfiable (`cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L396-L412`, `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L414-L443`). A provider swap therefore restarts exactly the dependents of that key. A provider leaving `ACTIVE` notifies dependents (`cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L353-L367`).
4. **Inertia.** A transition in flight runs to completion before the fiber reacts to a newer target (`this.inertia`, L402). A failed fiber recovers only through `update()` (L399-L400).
5. **Teardown order.** A provider waits for all dependents to unload before disposing its own effects (F23).
6. **Access.** Property access `ctx.foo` goes through a Proxy that rejects undeclared keys and inactive providers. `ctx.get('foo')` is an unchecked store lookup (F24).
7. **Scoping.** `ctx.isolate(name)` gives a subtree its own service namespace, and `ctx.intercept(name, config)` gives it per-subtree service configuration (`cordiverse/cordis@df4431eb4308:packages/core/src/context.ts#L65-L77`). The loader exposes these as entry fields with local or global named realms (`cordiverse/cordis@df4431eb4308:packages/loader/src/config/isolate.ts#L67-L90`).
8. **Declarative composition.** Loader entries are `{ id, name, config, group, disabled, inject }` plus `isolate` and `intercept` (`cordiverse/cordis@df4431eb4308:packages/loader/src/config/entry.ts#L8-L15`, `cordiverse/cordis@df4431eb4308:packages/loader/src/config/isolate.ts#L5-L9`). `include` overlays patches onto a config file and routes runtime changes back to whichever file or patch owns each key (`cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L43-L47`, `cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L111-L116`).
9. **Hot swap.** HMR re-imports the changed module graph all-or-nothing, deletes stale plugins, then rebuilds fibers concurrently (F26).

**Is it a good substrate for a library of parts?** The verdict is split into what to take and what not to require. The reasoning is a `derivation` over F22–F28 and A3.

- *Good fit, as a design model for A3 `compose`:*
  - Registration as revertible effect gives "unmount leaves no residue" for hooks, tools and providers. Heniochos needs this for profiles, hot-swapped tools and experiment arms that toggle parts.
  - Dependents restart when a provider's identity changes, which gives correct rebinding without per-part change detection.
  - Isolate and intercept give per-subtree service variants. These are the mechanism behind DSH's "agent preset" (a different capability set per session; `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L146`).
  - Layered patches with ownership routing make every composed row inspectable and overridable (`dsh --dump-config`, `deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L31-L37`).
- *Poor fit, as a mandatory runtime:*
  - **H7 / OL-036.** A part written as a Cordis plugin needs a `Context` to run. A hand-rolled harness adopting the Heniochos ledger or sandbox would have to adopt Cordis too, which contradicts A3's standalone adoption classes. Parts should be plain libraries with injected seams. A Cordis-style composer can wrap them (a thin adapter per part) without requiring them.
  - **Authority.** Proxy checks are bypassable by `ctx.get` and fiber-less sites (F24), and the paper says untrusted components need an external sandbox (F25). Cordis composition is not an authority boundary, so Heniochos's `authority` and `trust` parts cannot rest on it.
  - **Guarantees.** Revert correctness is an author obligation. Effects that cross the process boundary are untracked (F25). Teardown is concurrent across sibling effects (F23), and HMR does not roll back failed starts (F26). These are weaker than a durable effect model (R3) needs.
  - **Maturity.** Cordis v4 is at rc.11, its one published ecosystem is on v3 (Koishi), and its main harness consumer vendors a lagging fork (F21, F28).

Net: **steal the model, not the dependency.** K7 should define Heniochos's own small composition contract (slot, provider identity, revertible registration, dependents restart on identity change, typed refusal on cycles) and test it with conformance suites. An optional `compose-cordis` adapter could host Heniochos parts inside a Cordis app for DSH-style ecosystems (integration, not substrate).

Concrete walk-throughs are in `P2_artifacts/composition-examples.md` (E1–E7).

### 3.4 Findings

### F22 — Cordis implements revertible effects and identity-keyed reactive dependency injection as the paper describes

**Claim:**
- Cordis tracks every context mutation as an effect with inverses that unwind on unload.
- It keys each plugin's activation on the identities of the providers it injects, so a provider appearing, disappearing or being replaced reloads exactly its dependents.
- Transitions are inertial.
**Status:** VERIFIED
**Evidence class:** inspected-code, paper
**Evidence:**
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L275-L307`: `effect()` collects disposables and runs them reversed.
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L383-L394`: epoch = `revision` + `:uid` per injected impl, otherwise `INACTIVE`.
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L396-L412`: reload or unload on an epoch change, with "a failed fiber only recovers through update()".
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L414-L443`: reload commits the store and registers as a dependent.
- Paper (arXiv:2608.25512v1, PDF fetched 2026-10-20T21:36:55Z by the first worker; text re-checked by this worker before 22:11:26Z):
  - p. 1 abstract: two dimensions;
  - p. 59 §5.1.1: "Every context mutation in Cordis flows" through `ctx.effect`;
  - p. 62 §5.1.3: the inertial property: "once a transition begins, it completes before any new transition can start".
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** see F23 (teardown concurrency) and F26 (HMR scope). The core model itself matched the paper.
**Implication for the spec:** K7 and A3 `compose` should adopt "registration is a revertible effect" and "dependents restart on provider-identity change" as composition semantics, specified in Heniochos's own contract (§3.3 net verdict).
**Outline delta:** EXTENDS meta-plan §5 row 10 (component contracts) and A3 `compose`.

### F23 — Fiber teardown drains dependents first, but a fiber's own effects are disposed concurrently, not strictly LIFO as the paper says

**Claim:**
- On unload, a provider waits until every dependent fiber has unloaded before disposing its own effects.
- It then starts its top-level disposers in reverse registration order but awaits them together with `Promise.all`, so async disposers of sibling effects overlap.
- The paper states that unload "reverts all tracked effects in LIFO order".
**Status:** CONTRADICTED (partially: LIFO holds within one effect and for the start order of synchronous disposers, not for the completion of async sibling disposers)
**Evidence class:** inspected-code (tests and implementation), paper
**Evidence:**
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L445-L452`: wait while any provision has dependents.
- `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L453-L470`: `Promise.all(this._disposables.clear().map(async …))`, then release of providers.
- `cordiverse/cordis@df4431eb4308:packages/core/src/utils.ts#L27-L31`: `clear()` returns the values reversed.
- The test `cordiverse/cordis@df4431eb4308:packages/core/tests/service-dispose.spec.ts#L214-L236` is titled "allows unrelated providers and sibling effects to clean up concurrently". It asserts that an earlier-registered unrelated disposer has run while a later async disposer is still blocked.
- Paper p. 62, §5.1.3: "unload reverts all tracked effects in LIFO order".
- Within one effect, LIFO is sequential: `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L279-L292` chains `task.then(dispose)` over the reversed list.
**Retrieved:** 2026-10-20T22:21:39Z
**Counter-evidence:** an author who needs ordering can nest effects (a composed effect is LIFO-sequential), and the dependent drain preserves the cross-plugin order that matters most. Precedence (A2 §8.2): tests > implementation > docs/paper, so the code behaviour stands.
**Correction to artifact:** `P2_artifacts/composition-examples.md` E6 said "B's effects run LIFO". It is corrected in this recovery to "start in reverse order, run concurrently".
**Implication for the spec:** Where Heniochos needs ordered undo (sandbox teardown after the process using it, ledger flush before close), the effect contract must state ordering explicitly. The safest form is sequential LIFO across a part's registrations, with concurrency opt-in.
**Outline delta:** EXTENDS meta-plan §5 row 2 (effect model) and A3 `compose`.

### F24 — Declared dependencies are enforced only on proxy property access; `ctx.get` and fiber-less sites bypass them, and DSH recommends `ctx.get` for optional services

**Claim:**
- `ctx.<name>` throws for an undeclared or inactive service.
- `ctx.get(name)` is a plain store lookup without declaration checks, and fiber-less definition sites keep unchecked root access.
- DSH's contributor rules direct optional services to `ctx.get`.
**Status:** VERIFIED
**Evidence class:** inspected-code, paper, official-docs (docs at pin)
**Evidence:**
- `cordiverse/cordis@df4431eb4308:packages/core/src/reflect.ts#L93-L124`: "cannot get property … without inject". Fiber-less def sites skip the check (L111-L113), and access is interceptable via the `internal/get` waterfall (L114).
- `cordiverse/cordis@df4431eb4308:packages/core/src/reflect.ts#L177-L187`: `get(name, strict)` checks only that the provider is `ACTIVE`.
- Paper p. 64, §5.1.4: `ctx.get(key)` "never fails", unlike the proxy. Paper p. 72, §6.3: the proxy "acts as a capability mediator".
- `deepseek-ai/deepseek-harness@687f282e8625:packages/AGENTS.md#L6`: "Optional services use `ctx.get(name)`".
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** the paper frames proxy checks as access control between *trusted* components and defers untrusted code to a sandbox (F25). It does not claim the proxy is a security boundary.
**Implication for the spec:** Heniochos must not model authority as "declared service dependencies". The A3 `authority` part needs capabilities that cannot be obtained by lookup, such as handles passed in by a broker. Dependency declarations are composition metadata (for ordering, cycle detection and documentation), not grants.
**Outline delta:** EXTENDS meta-plan §5 row 9 and A3 `authority`.

### F25 — The paper delimits the guarantees: inverses are author obligations, emissions are untracked, and untrusted components need an external sandbox

**Claim:** The Cordis paper states that:
- the runtime does not verify that an inverse reverts its effect;
- effects that cross the system boundary (bytes written, datagrams sent) need withholding or compensation;
- language-level checks are moot against untrusted code, which needs an external sandbox.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv:2608.25512v1:
- p. 59, §5.1.1: "that the inverse reverts the effect it accompanies is an obligation on the component author rather than a property the runtime verifies";
- pp. 70–71, §6.1: acquisition vs emission. Recovery from an emission needs withholding until commit, or compensation;
- pp. 72–73, §6.3: sandboxing untrusted code "requires an external sandbox", because code with host-runtime access can "reach the underlying objects directly, rendering such checks moot".
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** none. These are the paper's own scope statements.
**Implication for the spec:**
- R3 (effects) must classify tool effects by whether they cross the boundary, and use withholding (output commit) or compensation for those that do. This vocabulary should be borrowed with citation.
- S6 runs untrusted extensions under S1/S2 isolation.
- Revert tests belong in part conformance suites (K7, L7), because the runtime will not check them.
**Outline delta:** EXTENDS meta-plan §5 rows 2 and 21.

### F26 — HMR rolls back failed imports, but not plugins that fail to start after the swap; this is narrower than the paper's Algorithm 10

**Claim:**
- Cordis HMR re-imports the stale module graph all-or-nothing and restores the ESM and CJS caches on any import or validity failure.
- After the old plugins are deleted, a replacement that fails to start is left failed, with no rollback.
- The paper's Algorithm 10 shows the `ctx.use` swaps inside the same `try` that restores backups.
**Status:** PARTIALLY VERIFIED (consistent for import failures; narrower for start failures)
**Evidence class:** inspected-code, paper
**Evidence:**
- `cordiverse/cordis@df4431eb4308:packages/hmr/src/index.ts#L396-L403`: `rollback` restores the caches.
- `cordiverse/cordis@df4431eb4308:packages/hmr/src/index.ts#L405-L423`: "Stage 1: re-import the module graph (all-or-nothing)". The validity check moved here "is what allows stage 3 to have no rollback at all".
- `cordiverse/cordis@df4431eb4308:packages/hmr/src/index.ts#L425-L449`: stage 2 deletes.
- `cordiverse/cordis@df4431eb4308:packages/hmr/src/index.ts#L489-L503`: "No rollback: a plugin that fails to load is left failed".
- Paper p. 69, §5.2.2, Algorithm 10 "Transactional module reload". The text says the guarantee covers "if any module fails to import".
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** the paper's prose scopes the guarantee to import failures, which the code meets. Only the pseudo-code suggests more.
**Implication for the spec:** Hot swap of parts (tools, profiles, experiment arms) must define what happens when the new version fails to start. Heniochos should keep the previous version serving until the new one is `ACTIVE` (blue/green), not tear down first. The run ledger should record swap attempts and outcomes.
**Outline delta:** EXTENDS meta-plan §5 rows 10 and 25 (harness profiles).

### F27 — Layered declarative composition with ownership routing is a reusable pattern

**Claim:**
- Cordis's loader and include plugins compose a plugin tree from entry rows `{ id, name, config, group, disabled, inject, isolate, intercept }`.
- Ordered patches overlay a base file.
- Runtime edits are routed back to whichever layer owns each key (file, overriding patch, or inserting patch).
- The event bus offers `emit`, `parallel`, `serial`, `bail` and `waterfall` dispatch.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `cordiverse/cordis@df4431eb4308:packages/loader/src/config/entry.ts#L8-L15`.
- `cordiverse/cordis@df4431eb4308:packages/loader/src/config/isolate.ts#L5-L9`.
- `cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L43-L47`: overlay.
- `cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L111-L116`: `EntryOwner`.
- `cordiverse/cordis@df4431eb4308:packages/include/src/patch.ts#L186-L191`: `routeJournal`.
- `cordiverse/cordis@df4431eb4308:packages/core/src/events.ts#L14`: dispatch modes.
- DSH builds its profiles on this (F1).
**Retrieved:** 2026-10-20T22:21:39Z
**Counter-evidence:** a patch replaces a row's *whole* `config` (`deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L25`), so overrides must restate sibling fields (composition-examples E1). Expressions are `eval`'d (F14).
**Implication for the spec:** K7's C1 declarative definitions and K4/I3 profiles should steal three things: row identity, ordered layers, and ownership-routed write-back with a `--dump-config` view. They should add per-key merge and data-only values.
**Outline delta:** EXTENDS meta-plan §5 rows 10 and 25.

### F28 — Cordis's evidence base is one ecosystem on an earlier major version, and typing and versioning of service keys is open

**Claim:**
- The paper's case study is Koishi: over 4000 community plugins on Cordis v3, single ecosystem, single language, observational, with no overhead or productivity measurement.
- Service linking is nominal by key name, with interface drift and key collision acknowledged as open.
- v4 is at release candidate 11.
**Status:** VERIFIED
**Evidence class:** paper, inspected-code
**Evidence:**
- Paper pp. 69–70, §5.3: "accumulated over 4000 community-contributed plugins". "Threats to validity. The evidence here is drawn from a single ecosystem in a single host language … observational rather than a controlled comparison … measuring the abstraction's overhead" is left open.
- Paper p. 75, §6.6: "the coeffect model provides only nominal linking", key collision, and reliance on peer dependencies.
- `packages/core/package.json` version `4.0.0-rc.11` at the pin. The manifest records the latest release as an rc.
**Retrieved:** 2026-10-20T22:11:26Z
**Counter-evidence:** Koishi's plugin count is real ecosystem evidence that plugin authors can work with the model. Its content was not read (discovery lead, §6).
**Implication for the spec:** Heniochos should not stake C0 on Cordis v4. If K7 defines service keys, they should be typed and versioned (package-scoped symbols plus semver-checked interfaces). Nominal string keys are a known gap.
**Outline delta:** EXTENDS meta-plan §5 rows 10 and 14.

### F29 — Verdict: Cordis is a design model for `compose`, not a mandatory substrate for a library of parts

**Claim:** Making Cordis the required runtime for Heniochos parts would break standalone adoption (H7) and would add no authority or durability guarantees. Its composition semantics are worth re-specifying in Heniochos's own contract.
**Status:** VERIFIED (as a derivation from F21–F28 and A3; not a measurement)
**Evidence class:** derivation
**Evidence:** the argument is written out in §3.3 ("Is it a good substrate"). It rests on:
- A3's adoption classes (`docs/design/A3_artifacts/parts.csv`: ledger, effects, sandbox, model, trace, evals and experiments are `standalone-required`);
- F24 and F25 (no authority boundary);
- F23 and F26 (weaker ordering and swap guarantees than R3 needs);
- F21 and F28 (rc-stage, vendored fork in the main consumer).
**Retrieved:** 2026-10-20T22:21:39Z
**Counter-evidence:**
- DSH demonstrates that an all-plugin harness on Cordis is buildable at scale (351 packages) and ships a full product.
- A thin optional adapter could give Heniochos parts to Cordis users at low cost.
- Koishi shows that authors adopt the model.
**Implication for the spec:**
- K7 defines Heniochos's own composition contract (§3.3 net) with conformance tests.
- U1 keeps parts as plain libraries.
- An optional `compose-cordis` adapter is an integration candidate (C2+), not a dependency.
**Outline delta:** CONFIRMS OL-036 (H7) and landscape §5.5 H7. It answers the brief's substrate question with "no, as a dependency; yes, as a model".

## 4. Composition and security

### 4.1 How the agent spine, subagents, workflows, Ralph and JSONL persistence compose

```mermaid
flowchart LR
  subgraph Profile["profile = bundles + patches (F1, F27)"]
    AL["dsh-agent-loop (spine driver)"] --> AG["dsh-agent (ctx.agents, agent/* events)"]
    AL --> SES["core/session (append-only events)"]
    SES --> JSONL["session-persistence-jsonl (fsync, repair; F10)"]
    CK["session-checkpoint-policy (F11)"] -. flush before llm/stream, tools/execute, pre-step .-> SES
    TOOLS["core/tools (validate, parallel; F3, F6)"] --> SBX["sandbox-policy + sandbox-local (F7, F8)"]
    SUB["ctx.subagents registry (F17)"] --> SP["spawn / fork (in-process child sessions)"]
    SUB --> EXT["acp / codex / claude-code / dsh-sdk (out-of-process; F18)"]
    WF["workflow-ptc (F19)"] --> PTC["ptc-runtime-node (fresh sandboxed process)"]
    WF --> SUB
    RALPH["tool-ralph (F19)"] --> WF
  end
  AG --> TOOLS
  SP --> AL
```

- **Spine.** `dsh-agent` (interface, registry, events) and `dsh-agent-loop` (driver) are separate plugins. Extensions depend on the former, so the loop is swappable (E2; F12).
- **Subagents.** In-process `spawn` and `fork` children are ordinary agent-loop sessions, so they are logged like any session. Their persistence path was not traced in code; architecture notes that "only agent-loop-published sessions persist" (`deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L161`). `fork` seeds from the parent's completed history with synthetic closers when cut mid-turn (F10, `forked` cause). Out-of-process children (ACP, Codex, Claude Code, DSH SDK) are opaque to the parent log apart from their final answer (F18).
- **Workflows.** A workflow is a JavaScript program run in a fresh, file-sandboxed Node process. It calls back into `ctx.subagents` through `agent()`, `parallel()`, `pipeline()` and `phase()` (F19).
- **Ralph** is a generated workflow program: fresh child per round, schema-validated handoff (F19; E5).
- **Persistence.** Durability comes from the JSONL log plus the checkpoint policy. Every model-visible input is a logged event (F4), so resume and fork reconstruct context from the log (F10).

### 4.2 How Claude Code and Codex are driven

See F18 and composition example E4.
- **Claude Code.** Claude Agent SDK `query()` with:
  - a package-pinned runtime;
  - `persistSession: false`;
  - a scrubbed env with explicit overlay;
  - native settings left authoritative (`settingSources` omitted);
  - a configured `permissionMode` (default `dontAsk`);
  - deny-all `canUseTool`, unless `bypassPermissions`.
- **Codex.** Package-local `codex app-server --stdio` (protocol 0.153.4) with `thread/start` permission parameters per mode. The default is `approvalPolicy: never` with Codex's native sandbox.
- **Exposure.** Both are installable profile bundles that register a provider and a global tool (`subagent_claude_code`). Only final text comes back.

### 4.3 Security posture and plugin supply-chain risks (developer preview)

| Risk | Where | Severity for a Heniochos-style host (derivation) | Finding |
|---|---|---|---|
| Plugins are in-process host code with full Node authority | Cordis runtime; `node:vm` host runner is "not a security boundary" | high | F15, F25 |
| Model-driven plugin install after one per-call approval; installed code runs outside the workspace sandbox | `plugin_manager` (Creator mode) | high | F13 |
| Registry fallback to a third-party mirror by default | Plugin Manager `fallbackRegistries` | medium | F13 |
| No signature or provenance verification found | Plugin Manager | medium | F13 |
| Executable configuration (`!!js` via `eval`) | Cordis loader, DSH bundles | medium (high once compositions are shared) | F14 |
| Sandbox covers file writes only; reads and network open | `sandbox-local`, `sandbox-policy` | high | F7 |
| Denylist env scrub; cwd `.env` as a credential source | `subprocess`, `credentials-local` | medium | F9 |
| Foreign-harness children outside DSH's sandbox (native controls only) | `subagent-claude-code`, `subagent-codex` | medium | F18 |
| Default feedback-triggered session upload to a vendor collector | `session-telemetry-otel` in base | medium (privacy) | F16 |
| No step, token or cost budget (runaway cost) | agent loop, workflows | medium | F2, F19 |
| Project's own disclaimer: not audited, not secure | `SAFETY.md` | context | §2.1 |

Mitigations DSH does ship:
- fail-closed sandbox probes with reported enforcement (F7);
- per-call strictly-widening escalation (F8);
- pnpm build-script approval (F13);
- unattended deny responders for children (F18);
- fsync'd logs with crash repair (F10).

## 5. Assessment: steal / avoid / integrate

**OL-060 verdict for DeepSeek Harness: compete + host.**
- *Compete:* it is a full harness product in Heniochos's space (landscape layers L3 and L5).
- *Host:* drive it as a black-box participant through its ACP agent (preferred) or its NDJSON SDK protocol (F20).
- *Do not integrate it as a dependency:* everything is a Cordis plugin, so its parts cannot be adopted without the runtime (F29).

**Cordis verdict:** a design model for `compose`, not a dependency (F29). An optional adapter is possible later.

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 1 | Typed turn exits (`completed/blocked/max-tokens/aborted/error`), sticky `max-tokens` | steal | kernel | F2 | K1 |
| 2 | Budget-less loop and workflows | avoid: budgets are envelope invariants | budget, kernel, workflows | F2, F19 | K1, W2 |
| 3 | Retry as an interceptable decision | steal, with a bounded default policy | kernel, model | F2 | K1, K4 |
| 4 | Default-exclusive per-tool concurrency classifier outside the model schema | steal | tools | F3 | K3 |
| 5 | Stable → volatile prompt split; volatile context as a logged user-role snapshot | steal | context | F4 | K2 |
| 6 | "Model-visible means logged" | steal (ledger invariant) | ledger, context | F4 | R1 |
| 7 | Threshold + retained tail + overflow-retry compaction; spill and prune as separate strategies | steal | context, tools | F5 | K2, K3 |
| 8 | Strict validation without repair | note: test against Heniochos's validate → repair → strict | tools | F6 | K3 |
| 9 | Fail-closed sandbox probe and reported enforcement level; one write-root helper for shell and file tools | steal | sandbox | F7 | S1 |
| 10 | File-write-only sandbox vocabulary | avoid: add read scoping and a network default | sandbox, egress | F7 | S1, S4 |
| 11 | Per-call strictly-widening escalation with typed outcomes | steal | authority | F8 | S3, S7 |
| 12 | Denylist env scrub; cwd `.env` credentials | avoid: allowlist; workspace credential sources opt-in | egress, sandbox | F9 | S4 |
| 13 | fsync + rollback append, crash-tail truncation, exclusive writer, synthetic `TOOL_OUTCOME_UNKNOWN` | steal (add idempotency keys) | ledger, effects | F10 | R1, R3, R4 |
| 14 | Checkpoint-before-side-effect as an optional row | avoid: make it a non-removable effect-seam property | effects, compose | F11 | R3, K7 |
| 15 | Seam triad (definition / provider / consumer); extensions depend on definitions | steal | contracts, compose | F12 | K7, U1 |
| 16 | Claude Code / Codex `hooks.json` compatibility bridges | integrate (evaluate) | instructions, compose | F12 | K5 |
| 17 | In-process plugins, model-driven install, mirror fallback, no signing | avoid | trust, distribution | F13, F15 | S6, U5 |
| 18 | `!!js` executable config | avoid: data-only definitions | compose | F14 | K7 |
| 19 | OTel logs of session events, replay fixtures from session JSONL | steal (plus GenAI spans) | trace, evals, testkit | F16 | T1, L7 |
| 20 | Default off-machine telemetry | avoid | trace | F16 | T1 |
| 21 | One subagent provider registry over in-process and foreign children | steal (add authority and budget attenuation) | subagents, hosting | F17 | W1, H1 |
| 22 | Claude Agent SDK / Codex app-server adapters: pinned binary, scrubbed env, persistence off, unattended responder | integrate (adapter shape) | hosting | F18 | H1 |
| 23 | Final-text-only child results; children outside host sandbox | avoid: lift events; wrap children in S1/S2 | hosting, sandbox | F18 | H1, S1 |
| 24 | Workflow = sandboxed program with `agent()`/`parallel()` hooks | steal | workflows | F19 | W2 |
| 25 | Ralph fresh-context rounds with structured handoff | steal pattern; add verifier gate | verify, workflows | F19 | K6 |
| 26 | Host DSH via its ACP agent (or SDK protocol) | integrate | hosting, expose | F20 | H1, H2 |
| 27 | Revertible-effect registration; dependents restart on provider identity change; isolate/intercept realms | steal (re-specify) | compose | F22 | K7 |
| 28 | Concurrent sibling teardown; HMR without start rollback | avoid: ordered undo; blue/green swap | compose, effects | F23, F26 | K7, R3 |
| 29 | Proxy-checked dependency declarations as authority | avoid | authority | F24 | S3 |
| 30 | Boundary vocabulary: emission, withholding, compensation | steal (cite) | effects | F25 | R3 |
| 31 | Layered patches with ownership-routed write-back and `--dump-config` | steal (add per-key merge) | compose, profiles | F27 | K7, I3 |
| 32 | Cordis as mandatory runtime | avoid; optional `compose-cordis` adapter later | compose | F29 | K7, U1 |

## 6. Discovered projects (OL-013)

All four rows were re-verified by this recovery worker with `gh api repos/<repo>/commits/<sha>` (each resolved) and `gh api repos/<repo>` for licence and description, at 2026-10-20T22:13:20Z. The machine-readable copy is `P2_artifacts/discovered-projects.csv`. Self-descriptions are `vendor-claim`.

| repo@sha | reported licence | role (source) | suggested owner |
|---|---|---|---|
| `koishijs/koishi@97d5c395750c` | MIT | Chatbot framework on Cordis v3. It is the paper's case study with 4000+ community plugins (paper §5.3, p. 69; forge description "Cross-platform chatbot framework made with love") | P12 (ecosystem evidence for K7; not a harness) |
| `trycua/cua@db87d6676d82` | MIT | Computer-use drivers, cross-OS sandboxes and benchmarks (forge description). DSH pins `@trycua/cua-driver` 0.28.0 (`deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/computer-use-cua-driver-native/package.json#L40`) | P12 screen; S2 interest |
| `browserbase/stagehand@bc45be1ab9bc` | MIT | Browser-automation SDK for agents (forge description). DSH pins `@browserbasehq/stagehand` 4.1.0 (`deepseek-ai/deepseek-harness@687f282e8625:packages/experimental/browser-use-stagehand-native/package.json#L42`) | P12 screen (browser-use tools) |
| `cordiverse/paper@0d43a6f18004` | none reported | Companion repo of arXiv:2608.25512. It holds only `README.md` and `.gitattributes` (`gh api repos/cordiverse/paper/contents`) | none |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does DSH implement each standard vertical slice, and what does that imply for Heniochos parts? | §2.2 (all nine slices examined), F1–F21, §5 | answered |
| 2 | What is Cordis's spatiotemporal composability model (lifecycle, DI, hot swap), and is it a good substrate for a library of parts? | §3.3, F22–F29 | answered. The paper's formal §2–§4 was not read in full; the answer relies on §5–§6 and the code |
| 3 | How do spine, subagents, workflows, Ralph iteration and JSONL persistence compose, and how are Claude Code/Codex driven as subagents? | §4.1–§4.2, F10, F11, F17–F19; `P2_artifacts/composition-examples.md` E2–E5 | answered |
| 4 | Security posture and plugin supply-chain risks in the developer preview? | §4.3, F7–F9, F13–F16, F18 | answered (static reading; no exploit or runtime confirmation) |

Acceptance checks:
- Pinned at A2 SHAs, and `check-citations` reports no FAIL.
- All nine slices are covered for DSH. Cordis has six slices `n/a` with reasons and one `partial`.
- The steal / avoid / integrate list is mapped to A3 parts (§5).
- The Cordis paper was read: §1, §5, §6 and the abstract; record in the artifact.

## What I did not examine

- **DSH, not read** (out of scope for the unit questions, or below the slice timebox):
  - `apps/desktop` (Electron), the Python SDK (`python/`), `native/`, the Web client packages, `benchmarks/`;
  - LSP, browser-use and computer-use tool packages;
  - jobs, schedule and webhook;
  - `session-projection`;
  - the approval UI path end to end;
  - the compaction summary algorithm in code (README only, F5);
  - the `cordis-host-runner` code (docs only, F15);
  - the diff between vendored and upstream loader and include (F21).

  Disposition: out of scope. Re-open in W2/W3 for jobs and schedule, and in U3 for the Web client, if needed.
- **DSH tests.** None were read; slice claims rest on implementation and in-repo docs. Disposition: deferred to the owning design units, which spot-check tests for any finding they turn into a C0 commitment.
- **SDK internals.** `@modelcontextprotocol/client` 2.2.0 (negotiated revision) and `@agentclientprotocol/sdk` 1.4.0 (`PROTOCOL_VERSION`). Disposition: deferred to H2 and K3 (open questions 1–2).
- **Runtime behaviour.** Nothing was built or run, so sandbox reach (reads and network), checkpoint failure modes and HMR behaviour are static readings. Disposition: observation obligation OBS-P2-002 (S1 local spike, $0).
- **Cordis, not read.** The `create`, `group`, `logger-console` and `timer` packages; the `logger.ts` detail. Disposition: out of scope (not part of the composition model).
- **Cordis paper.** §2–§4 (calculus and metatheory, pp. 7–56), §6.7, §7 related work and §8 were skimmed by heading or not read. Disposition: out of scope. The unit relies on the paper's own implementation-level statements.
- **Koishi** ecosystem content, and the plugin-authoring burden in practice. Disposition: discovery lead for P12 (§6).

## Open questions

1. Which MCP revision does `@modelcontextprotocol/client` 2.2.0 negotiate by default, and does DSH record it anywhere? Resolver: K3 or H2, by reading the SDK at that version.
2. What `PROTOCOL_VERSION` does `@agentclientprotocol/sdk` 1.4.0 export (expected ACP v1)? Resolver: H2.
3. Are in-process `spawn` and `fork` child sessions always persisted and linked to the parent? Resolver: W1 (trace `subagent-spawn-in-process` and `agentLoop` publication).
4. Is argument repair (validate → repair → strict) worth its complexity, compared with DSH's strict-only validation? Resolver: K3, possibly with a measurement.
5. When Heniochos hosts DSH as a participant, which DSH defaults must the adapter override? Candidates: `DSH_TELEMETRY_MODE=DISABLED`, the permission mode, and the fallback registry. Resolver: H1 and H3.
6. Should Heniochos ship an optional `compose-cordis` adapter for Cordis/Koishi ecosystems? Resolver: K7 and U5 (C2+). No operator decision is needed now.

No operator decision is required. No §Q row is proposed.

## Spec requirements emitted

All are proposed until synthesis dispositions them.

- REQ-POS-200 — The kernel execution envelope enforces step, token, cost and wall-clock ceilings and ends the run with a typed `budget-exhausted` exit, and no composition can remove these ceilings · fixture-verified · C0 · F2
- REQ-POS-201 — Every turn ends with exactly one recorded typed outcome (completed, blocked, max-tokens, aborted with cause, error with structured failure), and `max-tokens` is not downgraded by a later step · fixture-verified · C0 · F2
- REQ-POS-202 — Model-call retry is an interceptable decision with a bounded default policy, and every attempt and retry decision is a ledger event · fixture-verified · C0 · F2
- REQ-POS-203 — Each tool may declare a per-call concurrency classifier that is not model-visible, calls are exclusive by default, and the parallel cap is configurable · fixture-verified · C0 · F3
- REQ-POS-204 — Every model-visible input is a ledger event, so any model request can be reconstructed from the ledger alone · fixture-verified · C0 · F4
- REQ-POS-205 — Prompt assembly places stable sections before volatile context and records volatile runtime context (paths, policy, environment facts) as a logged message outside the cacheable prefix · fixture-verified · C0 · F4
- REQ-POS-206 — The local ledger store appends with fsync per batch, truncates partial writes and crash tails, and grants one exclusive writer per run · fixture-verified · C0 · F10
- REQ-POS-207 — Resume closes an interrupted step with typed synthetic results (`not-started`, `outcome-unknown`) and reconciles `outcome-unknown` effects by idempotency key where one exists · fixture-verified · C0 (reconciliation C1) · F10
- REQ-POS-208 — Checkpoint-before-side-effect is enforced by the effect seam, not by an optional component, and conformance tests assert it for every shipped composition · fixture-verified · C0 · F11
- REQ-POS-209 — The default local sandbox fails closed when no runner is usable, reports full or partial enforcement per execution, and its policy scopes reads and network as well as writes · live-executed · C0 · F7
- REQ-POS-210 — Authority escalation is per call, strictly widening, checked at execution rather than in tool schemas, and recorded with a typed outcome (allowed-once, rejected, cancelled, unavailable) · fixture-verified · C0 · F8
- REQ-POS-211 — Child processes receive an allowlisted environment, and credential sources inside the workspace (for example a cwd `.env`) are off unless configured · fixture-verified · C0 · F9
- REQ-POS-212 — Untrusted extension code runs outside the host process under S1/S2 isolation, and language-level isolation (vm realms, proxy checks) is never counted as a sandbox · engineered · C1 · F13, F15, F25
- REQ-POS-213 — Package and plugin installation uses only configured registries with no silent mirror fallback, records provenance and signature results on the ledger, and treats a model-initiated install as a distinct authority escalation · engineered · C1 (distribution C2) · F13
- REQ-POS-214 — Declarative agent and composition definitions are data. Conditional or environment-derived values use a closed expression language, and loading a definition never evaluates arbitrary code · fixture-verified · C1 · F14
- REQ-POS-215 — No telemetry or session content leaves the machine by default, and any export is explicit configuration recorded on the ledger · fixture-verified · C0 · F16
- REQ-POS-216 — Subagent spawn goes through one provider interface for in-process and foreign-harness children, enforces depth and concurrency limits, and attenuates authority and budget for each child · fixture-verified · C1 · F17
- REQ-POS-217 — Hosted-participant adapters (Claude Agent SDK, Codex app-server) meet four conditions:
  - they use package-pinned binaries, an explicit environment and persistence off;
  - they route the child's approval requests to Heniochos authority;
  - they lift tool calls, usage and diffs as events;
  - they run the child under the Heniochos sandbox.

  Acceptance: live-executed · C1 · F18
- REQ-POS-218 — Every workflow run carries wall-clock and cost budgets, and fresh-context iteration loops end on a verifier result, not on the worker's self-report · fixture-verified · C1 · F19
- REQ-POS-219 — The composition contract specifies revertible registration, a restart of dependents when a provider's identity changes, sequential LIFO undo by default, typed refusal on dependency cycles, and a swap that keeps the previous version serving until the new one is active · fixture-verified · C0 (hot swap C1) · F22, F23, F26
- REQ-POS-220 — Every part is a plain library with injected seams that passes the standalone-adoption conformance test without any composition runtime, and composition runtimes (including any Cordis adapter) wrap parts without becoming their dependency · fixture-verified · C0 · F29
- REQ-POS-221 — Declared component dependencies are composition metadata, not grants, and capabilities are obtainable only from the authority broker · engineered · C0 · F24
- REQ-POS-222 — Protocol adapters record the negotiated MCP/ACP revision on the ledger and return a typed refusal when a single-version peer has no overlapping revision · fixture-verified · C1 · F6, F20
- REQ-POS-223 — Tool effects are classified by whether they cross the process boundary, and boundary-crossing effects use withholding until commit or a declared compensation · engineered · C1 · F25

## Proposed register entries

sources.csv:
```csv
SRC-P2-001,https://arxiv.org/pdf/2608.25512v1,A Programming Paradigm for Spatiotemporal Composability (PDF),"Yifan Shi, Wei Zhang, Tianyi Cui (Peking University; DeepSeek-AI)",2026-10-20T21:36:55Z,arXiv:2608.25512v1 sha256 390775dbc9debdcf2ed1b076eed013387ca057630be3cb594617b2b742e48cf0,paper,"Read §1, §5, §6 and abstract; §2–§4, §6.7–§8 skimmed or not read; fetched by the first P2 worker, re-checked by the recovery worker against the same PDF (digest matches)"
SRC-P2-002,https://arxiv.org/abs/2608.25512,arXiv abstract page for 2608.25512,arXiv,2026-10-20T21:36:55Z,v1 (submitted 2026-08-26),paper,Metadata only (92 pages; affiliations)
SRC-P2-003,https://deepseek-harness.github.io/deepseek-harness/,DeepSeek Harness documentation site,DeepSeek,2026-10-20T22:13:34Z,unversioned (client-rendered SPA),official-docs,Shell only without JS; route list mirrors in-repo docs/ which P2 cites at pin instead
SRC-P2-004,https://github.com/koishijs/koishi/tree/97d5c395750cec37b772e0b94dc63c427e3bb868,koishijs/koishi forge metadata,koishijs,2026-10-20T22:13:20Z,koishijs/koishi@97d5c395750cec37b772e0b94dc63c427e3bb868,official-docs,Discovery lead; metadata only (MIT; description vendor-claim)
SRC-P2-005,https://github.com/trycua/cua/tree/db87d6676d820da152291072df3715c05a0d7e62,trycua/cua forge metadata,trycua,2026-10-20T22:13:20Z,trycua/cua@db87d6676d820da152291072df3715c05a0d7e62,official-docs,Discovery lead; metadata only (MIT; description vendor-claim)
SRC-P2-006,https://github.com/browserbase/stagehand/tree/bc45be1ab9bcc196c2519b3f09b7b6a40ac60404,browserbase/stagehand forge metadata,browserbase,2026-10-20T22:13:20Z,browserbase/stagehand@bc45be1ab9bcc196c2519b3f09b7b6a40ac60404,official-docs,Discovery lead; metadata only (MIT; description vendor-claim)
SRC-P2-007,https://github.com/cordiverse/paper/tree/0d43a6f18004a7b5bf9662c31aa08c3712d232ec,cordiverse/paper (paper companion repo),cordiverse,2026-10-20T22:13:20Z,cordiverse/paper@0d43a6f18004a7b5bf9662c31aa08c3712d232ec,official-docs,Holds only README.md and .gitattributes; no LaTeX or artifacts
```

findings.csv:
```csv
FND-P2-001,P2,major,"Competitor loop (DSH) has no step/token/cost budget; Heniochos envelope must own budgets as invariants",open,"F2; runaway cost risk is structural in all-plugin loops",K1 (REQ-POS-200),docs/research/P2_deepseek_harness_cordis.md#F2
FND-P2-002,P2,major,"Checkpoint-before-side-effect must be a non-removable effect-seam property, not an optional composition row",open,"F11; DSH durability disappears if one row is removed",R3; K7 (REQ-POS-208),docs/research/P2_deepseek_harness_cordis.md#F11
FND-P2-003,P2,major,"Default sandbox vocabulary must cover reads and network; DSH confines file writes only",open,"F7; approved commands can read secrets and exfiltrate under DSH defaults",S1; S4 (REQ-POS-209),docs/research/P2_deepseek_harness_cordis.md#F7
FND-P2-004,P2,major,"Plugin supply chain: in-process plugins with host authority, default mirror fallback, no signing, model-driven install after one approval",open,"F13, F15; plugin install equals arbitrary code execution",S6; U5 (REQ-POS-212, REQ-POS-213),docs/research/P2_deepseek_harness_cordis.md#F13
FND-P2-005,P2,minor,"Declarative definitions must be data; Cordis/DSH evaluate !!js config with eval",open,"F14",K7 (REQ-POS-214),docs/research/P2_deepseek_harness_cordis.md#F14
FND-P2-006,P2,major,"Hosted-participant adapters must lift events and run children under Heniochos sandbox; DSH returns final text only and leaves children outside its sandbox",open,"F18; T4 depends on same sandboxes and ledger",H1 (REQ-POS-217),docs/research/P2_deepseek_harness_cordis.md#F18
FND-P2-007,P2,minor,"No default off-machine telemetry; hosting DSH requires overriding its FEEDBACK_ONLY upload default",open,"F16",T1; H1; H3 (REQ-POS-215),docs/research/P2_deepseek_harness_cordis.md#F16
FND-P2-008,P2,major,"Cordis is a design model for compose, not a mandatory substrate (breaks H7 standalone adoption; no authority or durability guarantees)",open,"F29 derivation over F21–F28 and A3",K7; U1 (REQ-POS-219, REQ-POS-220),docs/research/P2_deepseek_harness_cordis.md#F29
FND-P2-009,P2,minor,"Cordis paper says unload reverts LIFO; code and tests dispose sibling effects concurrently",open,"F23 CONTRADICTED (partial); ordering must be explicit in Heniochos effect contract",K7; R3 (REQ-POS-219),docs/research/P2_deepseek_harness_cordis.md#F23
FND-P2-010,P2,minor,"Cordis HMR has no rollback when a swapped plugin fails to start; Heniochos swap must keep the previous version serving",open,"F26",K7; I3 (REQ-POS-219),docs/research/P2_deepseek_harness_cordis.md#F26
FND-P2-011,P2,minor,"Declared dependencies are not authority (ctx.get bypasses proxy checks)",open,"F24",S3 (REQ-POS-221),docs/research/P2_deepseek_harness_cordis.md#F24
FND-P2-012,P2,info,"OL-060 verdict for DeepSeek Harness: compete + host (ACP agent preferred, NDJSON SDK alternative); not integrate as dependency",open,"§5; F20, F29",A1 named-project-coverage; P12; H1,docs/research/P2_deepseek_harness_cordis.md#5-assessment-steal--avoid--integrate
FND-P2-013,P2,minor,"Child environments must be allowlisted; DSH uses a name-pattern denylist and reads cwd .env credentials",open,"F9",S4 (REQ-POS-211),docs/research/P2_deepseek_harness_cordis.md#F9
FND-P2-014,P2,minor,"DSH leaves the negotiated MCP revision implicit (SDK-owned); Heniochos adapters must record it",open,"F6, F20",K3; H2 (REQ-POS-222),docs/research/P2_deepseek_harness_cordis.md#F6
```

observation-obligations.csv:
```csv
OBS-P2-001,"Has DSH moved to Cordis rc.11+ or has Cordis tagged v4.0.0 final, and do F21/F23/F26 still hold?",X5 (delta) with K7,Next standards/landscape delta (X5) or K7 start,"delta-check output for both pins; re-read of core fiber _unload, hmr stage 3 and DSH vendor manifest at new SHAs",K7 composition contract wording (not blocking),Addendum to P2 or K7 note,open
OBS-P2-002,"Does DSH's default workspace-write sandbox allow reads outside the workspace and outbound network in practice?",S1 (local spike; $0),S1 start,"Spike sheet: run dsh headless at the pinned tag in a VM; attempt read of a file outside workspace and an outbound HTTP request under workspace-write",none (F7 is VERIFIED statically),S1 note,open
```

resource-log.csv:
```csv
P2,elapsed_minutes,16,,actual,"Abandoned dispatch 6b3e2b99 (2026-10-20T21:36:11Z to last heartbeat 21:52:38Z per progress.md); slice findings not persisted, re-done by recovery",2026-10-20T22:23:32Z
P2,elapsed_minutes,25,,estimate,"Recovery worker from 2026-10-20T22:04:07Z to note completion (static re-read of both repos and paper; no builds)",2026-10-20T22:23:32Z
P2,inference_usd,,USD,not-measured,"Agent sessions for P2 (abandoned and recovery); no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-20T22:23:32Z
```
