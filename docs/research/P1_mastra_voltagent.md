# P1 — Audit Mastra and VoltAgent (TS platform incumbents)

**Stream:** P · **Kind:** research
**Researched:** 2026-10-20
**Author:** P1 recovery worker (wave 1)
**Ledger rows covered:** P1
**Allocated REQ range:** REQ-POS-100 … REQ-POS-199
**Pins:** mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f (clone `~/heniochos-audits/mastra-ai__mastra`, A2 PIN-001; pin is pre-release `@mastra/core` 1.79.0-alpha.10, latest release at probe `@mastra/core@1.78.0`) · VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70 (clone `~/heniochos-audits/VoltAgent__voltagent`, A2 PIN-002; pin equals release `@voltagent/core@2.11.0`, measurements M6) · standards per `docs/research/A2_artifacts/standards-pins.csv` (MCP 2026-07-28, ACP v1, A2A v1.0.1, AG-UI 1.0, OTel GenAI semconv-genai@547934afa90a) · web: https://mastra.ai/docs/license, https://voltagent.dev/docs/overview/
**Confidence overall:** medium-high. Every material claim is a static read at the pins, re-read by this recovery worker. Mastra's shipped-behaviour checks against `@mastra/core@1.78.0` (measurements M5) were re-run and extended by this worker (M12). Nothing was built or executed. VoltOps is closed and INACCESSIBLE. Five slices are partial (timeboxed).

## 1. Summary

- **Identity (acceptance item).** Mastra's trace, eval and workflow records **do not share identity**. They live in separate tables with their own keys and lifecycles, joined by nullable correlation ids. The agent-loop snapshot is deleted when a run finishes (F10, F11, §2.5). VoltAgent puts live scores on the judged trace, but its experiment records live in the closed VoltOps service (F28).
- **Licence.** Mastra is Apache-2.0 except any `ee/` directory, which is source-available with no production use or redistribution. The `@mastra/core` tarball itself exports `ee/` subpaths. FGA and Studio's trace-learning UI are EE, and an ELv2 enclave sits in `@mastra/connect` (F1, licence map). VoltAgent is MIT, and VoltOps is closed (F20).
- **Persistence.** Both projects persist workflows as whole-state snapshots, not event logs.
  - Mastra adds fenced single-writer ownership, but its recovery re-runs in-flight tools (F9, F10).
  - VoltAgent adds time-travel replay into a new execution with lineage (F25).
  - VoltAgent's "resumable streaming" reattaches a client to an in-flight SSE response. It is not run durability (F26).
- **Experiments.** Mastra has scorers, trace-keyed sampling, a typed not-scorable outcome, versioned datasets, tool mocks and grouping labels. Comparison is still a two-arm mean delta against threshold 0. Neither project has factorial designs, matched budgets or inferential statistics (F12, F13, F28).
- **Sandbox defaults.** Both ship seatbelt and bwrap wrappers with isolation `none` by default. When enabled, VoltAgent's profile reads the whole filesystem (F7, F24).
- **Landscape corrections.** Mastra now ships a coding agent (Mastra Code). It also hosts third-party harnesses (ACP, Claude Agent SDK, Cursor, OpenAI Agents) as sub-agents, with a first-option permission default (F18, F19). This corrects landscape §1 and §4.
- **Stance.** Compete with Mastra on one data model, default-on enforcement, durable effects, experiment design and governed hosting. Integrate with both projects only at protocol and OTel edges. Ignore VoltAgent as a dependency (§6). The requirements are REQ-POS-100 … REQ-POS-120.

## 2. Mastra dossier

### 2.1 Dossier header

- **Repo / pin:** mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f (commit 2026-10-20T20:27:48Z, "Fixes #27877 (#27884)"). At the pin `packages/core/package.json` reads `1.79.0-alpha.10`, a pre-release. The latest release at probe is `@mastra/core@1.78.0` (2026-10-16). §8.1 checks for shipped behaviour against that tag are in measurements M5. Claims not listed there are marked `unreleased at pin` only where the cited file is absent at the tag.
- **Licence boundary:** Apache-2.0 everywhere except any directory named `ee/` (Mastra Enterprise Edition License 2.0, source-available) and ELv2-derived generated code in `packages/connect/src/providers/`. The full map is in `P1_artifacts/licence-boundary-map.md` (F1).
- **Built or run:** nothing. Static reading of a `blob:none` partial clone. No paid calls.
- **Size:** about 333k non-test TS lines in `packages/core/src`, across 61 top-level directories (measurements M4).

### 2.2 Package layering and licence boundary

`@mastra/core` is the hub. Every other first-party package depends on or peers with it, and it depends on nothing in the first party except `@mastra/schema-compat`. The diagram shows the layering as read from the manifests (measurements M3, re-run by this worker at 2026-10-20T22:07:50Z for core, memory, evals, server, deployer, observability and inngest). `ee/` paths are shaded.

```mermaid
flowchart TB
  subgraph core["@mastra/core (Apache-2.0 manifest; ships ./auth/ee and ./agent-builder/ee subpaths)"]
    agent[agent + loop<br/>loop = dowhile workflow]
    wf[workflows engine<br/>default / evented]
    st[storage domains<br/>snapshots, spans, scores, datasets, experiments]
    ev[evals + datasets/experiments runtime]
    obs[observability types]
    ws[workspace + LocalSandbox]
    eeauth[[auth/ee: licence, FGA]]:::ee
    eeab[[agent-builder/ee]]:::ee
  end
  memory["@mastra/memory"] --> core
  evals["@mastra/evals (prebuilt scorers)"] --> core
  observ["@mastra/observability"] --> core
  otel["@mastra/otel-exporter / otel-bridge"] --> observ
  server["@mastra/server (HTTP handlers)"] --> core
  hono["@mastra/hono and other server-adapters"] --> server
  deployer["@mastra/deployer"] --> server
  depcf["@mastra/deployer-cloudflare and others"] --> deployer
  cli["mastra (CLI)"] --> deployer
  inngest["@mastra/inngest (workflow engine adapter)"] --> core
  stores["@mastra/libsql, @mastra/pg, … (storage adapters)"] --> core
  mcp["@mastra/mcp"] --> core
  editor["@mastra/editor (no licence field; ./ee export)"] --> core
  pui["@mastra/playground-ui (Studio UI; src/ee signals)"] --> core
  classDef ee fill:#fdd,stroke:#a00
```

The packages the brief names map to these directories. Core is `packages/core`. Memory is `packages/memory`. Evals is `packages/evals`, which holds the prebuilt scorers; the scorer runtime, datasets and experiments live in core. Observability is `observability/*`. Workflows are in core, with an adapter in `workflows/inngest`. Server is `packages/server` plus `server-adapters/*`. The deployer is `packages/deployer` plus `deployers/*`.

### F1 — Mastra's licence boundary is directory-scoped and crosses npm package boundaries

**Claim:** Mastra licenses all content under any directory named `ee/` under the source-available Mastra Enterprise Edition License 2.0, which forbids Production Use and redistribution, and everything else under Apache-2.0. The Apache-2.0-declared `@mastra/core` tarball nonetheless exports two `ee/` subpaths.
**Status:** VERIFIED
**Evidence class:** inspected-code (licence files and manifests at pin), official-docs
**Evidence:** mastra-ai/mastra@bb9afad45846:LICENSE.md#L1-L16 (the `ee/` rule, third-party carve-out, Apache-2.0 elsewhere; docs at pin). mastra-ai/mastra@bb9afad45846:ee/LICENSE#L1-L7 (version 2.0, effective 2026-09-22; "source-available … not open source … does not permit Production Use, and it does not permit redistribution"). mastra-ai/mastra@bb9afad45846:packages/core/package.json#L4 (`"license": "Apache-2.0"`) and mastra-ai/mastra@bb9afad45846:packages/core/package.json#L104-L118 (`./auth/ee`, `./agent-builder/ee` exports). mastra-ai/mastra@bb9afad45846:packages/_internals/auth/src/ee/index.ts#L11-L45 (EE holds licence validation and the FGA checks `checkFGA` / `requireFGA` with resource ids for agents, workflows, tools and MCP tools). EE features switch on whenever `NODE_ENV` is neither `production` nor `prod`; outside that, a valid licence is needed (mastra-ai/mastra@bb9afad45846:packages/_internals/auth/src/ee/license.ts#L501-L519). https://mastra.ai/docs/license (fetched in the 2026-10-20T22:04:57Z–22:05:09Z window) repeats the `ee/` rule and says the features "require a valid enterprise license for production use". `packages/connect/src/providers/` is ELv2-derived code inside an Apache-2.0-declared package (mastra-ai/mastra@bb9afad45846:packages/connect/NOTICE.md#L1-L7; mastra-ai/mastra@bb9afad45846:packages/connect/package.json#L49). Seven `ee/` directories hold 171 files (measurements M1). Twelve publishable packages have no `license` field (measurements M10).
**Retrieved:** 2026-10-20T22:04:57Z (licence files read; web page fetched in the 22:04:57Z–22:05:09Z window)
**Counter-evidence:** none found after reading the root licence, the EE licence header, the website licence page and the manifests. The EE "Production Use" definition beyond L1-L13 was not read (L3).
**Implication for the spec:** Heniochos copies nothing from `ee/` or `packages/connect/src/providers/`. Fine-grained authorization (FGA) and the Studio trace-learning UI are EE in Mastra, so the authority and learning planes are not available to integrate under an OSI licence. Heniochos packages state one licence per manifest (REQ-POS-100, REQ-POS-101).
**Outline delta:** CONFIRMS landscape §1 (Apache-2.0 core plus source-available `ee/`) and EXTENDS it: the boundary is per directory, not per package; FGA is EE; there is an ELv2 enclave.

### 2.3 Slice table (Mastra)

Minutes are this recovery worker's re-read time, apportioned from the joint read windows recorded in progress.md. Loop to persistence were read together in 22:05:09Z–22:08:40Z, observability and evals in 22:10:24Z–22:12:39Z, and extension, multi-agent and protocols in 22:12:39Z–22:14:42Z. Per-slice figures are therefore estimates; writing time is excluded. The crashed worker's earlier pass (about 7 minutes for all slices, findings not persisted) is not counted, because nothing from it is cited without a re-read.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | The agent loop is a `dowhile` workflow of ten steps, and the continuation predicate owns stopping (F2, F3) | `packages/core/src/loop/loop-builder.ts#L750-L764`, `#L600-L615`; `loop/timeout.ts#L7-L20` | `maxSteps` unset = unbounded; legacy path 5; timeouts off unless set | K1 · steal "budget can shrink, never grow" on delegation; avoid step-only budgets | <1 |
| context/compaction | partial(timebox: message-list assembly order and cache placement not traced; token-cost-control not read) | Processors at 9 hook points. Observational memory compacts at 30k/40k tokens with LLM observer and reflector (F4) | `packages/core/src/processors/index.ts#L701-L717`; `packages/memory/src/processors/observational-memory/constants.ts#L4-L41`; `ARCHITECTURE.md#L7-L54` | OM model `google/gemini-2.5-flash`; async buffering on | K2 · steal the generation model for compaction records; avoid mutable rows with hint flags | <1 |
| tools/ACI | examined | Validate → 6-step repair ladder; exact-unique edit; 2,000-token output truncation; MCP 2026-07-28 with discover/legacy (F5, F6) | `packages/core/src/tools/validation.ts#L520-L545`; `workspace/tools/output-helpers.ts#L7-L10`; `packages/mcp/src/client/types.ts#L20-L39` | MCP version omitted = probe | K3 · steal the repair ladder as named, logged transforms; integrate MCP client shape | <1 |
| permissions/sandbox | examined | `LocalSandbox` isolation `'none'` by default; seatbelt/bwrap opt-in with network denied; approvals are suspends; FGA is EE (F7, F8, F1) | `workspace/sandbox/local-sandbox.ts#L118-L134`; `native-sandbox/seatbelt.ts#L188-L191`; `loop/workflows/agentic-execution/tool-call-step.ts#L600-L625` | no isolation; no approval unless configured | S1, S3, S7 · avoid default-off isolation; steal approval-as-durable-suspend | <1 |
| persistence/events | examined | Whole-state snapshot per step keyed (workflow, runId), with fenced ownership generations; no event log; durable redo re-runs tools; loop snapshots deleted at completion (F9, F10) | `workflows/handlers/entry.ts#L205-L252`; `storage/run-fencing.ts#L1-L44`; `agent/durable/run-recovery.md#L100-L100`; `loop/workflows/stream.ts#L359-L374` | snapshot every step; delete on terminal | R1, R3 · steal fencing generation and owner; avoid snapshot as source of truth | 1 |
| extension surface | partial(timebox: mastracode plugin loader, editor and deployer bundling not read) | In-process processors, global hook bus, tool providers, Agent Skills with SHA-256 blobs; no signing or isolation found (F16) | `hooks/index.ts#L6-L25`; `workspace/skills/schemas.ts#L1-L24`; `workspace/skills/publish.ts#L252-L268` | external skills validated leniently | S6, K5, U5 · steal content-addressed skill blobs; add signing and isolation | <1 |
| observability/eval hooks | examined | OTel GenAI (incubating) export with cache-token usage; cost as an estimated metric; scorer pipelines with trace-keyed sampling and not-scorable; experiments compare mean deltas only (F11–F15) | `observability/otel-exporter/src/gen-ai-semantics.ts#L34-L65`; `evals/hooks.ts#L94-L112`; `datasets/experiment/analytics/compare.ts#L140-L166`; `storage/constants.ts#L150-L195` | regression threshold 0; pass threshold 0.5; sampling none | T1, T2, E1, E2, E5 · steal trace-keyed sampling and not-scorable; integrate OTel export; avoid separate stores per signal | 2 |
| multi-agent | partial(timebox: background tasks, signals and agent-controller not read) | Sub-agent = `agent-<name>` tool with fresh thread, nested span and capped `maxSteps`; networks add a routing agent (F17) | `agent/agent.ts#L5664-L5672`, `#L5754-L5768`, `#L5900-L5920`; `loop/network/index.ts#L171-L197` | new thread per delegation | W1, W4 · steal fresh context, inherited trace and capped budget; add a separate ledger run | <1 |
| protocols | examined | MCP client and server; A2A 0.3 and 1.0 by header, defaulting to 0.3; ACP client that auto-picks the first permission option; Claude, Cursor and OpenAI SDK adapters; no AG-UI (F6, F18, F19) | `packages/server/src/server/handlers/a2a.ts#L2416-L2431`; `agent-sdks/acp/src/connection.ts#L60-L68`; `agent-sdks/claude/src/index.ts#L108-L112` | A2A 0.3 when no header; ACP first option | H1, H2, K3 · steal header negotiation with typed refusal; avoid first-option permission default | 1 |

### 2.4 Findings (Mastra)

### F2 — The Mastra agent loop is itself a workflow: `dowhile(iteration, continuation predicate)`

**Claim:** Mastra's in-process agent loop is a workflow built with its own workflow builder. An outer `dowhile` wraps a single-iteration workflow of LLM execution → tool calls → mapping → background-task check → signal drain → `isTaskComplete` → goal step. A continuation predicate evaluated after every iteration decides the stop.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/loop/loop-builder.ts#L84-L92 (the docblock: the concrete base class "IS the main (in-process) agent loop"; the durable loop subclasses it). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/loop-builder.ts#L300-L322 (step construction and `workflowFactory()`). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/loop-builder.ts#L413-L420 (`.then(llmMappingStep) … .then(goalStep).commit()`). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/loop-builder.ts#L750-L764 (`.dowhile(this.buildIterationWorkflow(), this.buildContinuationPredicate())`, with `pruneSnapshot` so loop snapshots are "pure resume artifacts"). The `dowhile(this.buildIterationWorkflow()` line is present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** a separate AI-SDK-style loop (`llm/model/model.loop.ts`) also exists. It turns `maxSteps` into a stop condition (mastra-ai/mastra@bb9afad45846:packages/core/src/llm/model/model.loop.ts#L21-L24), so not every model call path goes through the workflow loop.
**Implication for the spec:** this is an existence proof that a kernel loop can run on the same step and snapshot machinery as workflows, which makes agent suspension (approvals, crashes) the same mechanism as workflow suspension. Heniochos K1/W2 should decide deliberately whether the kernel loop is a workflow instance (Mastra) or a thin loop that emits ledger events workflows can also emit. Mastra's choice gives the loop snapshot semantics (F9), not an event log.
**Outline delta:** EXTENDS landscape §2 row "Mastra" (agents and workflows are one engine, not two products).

### F3 — Loop budgets are step counts, timeouts and goal-judge run caps; there is no token or cost budget in the loop

**Claim:** The loop is bounded by an optional `maxSteps`, where processor-retry steps do not count and unset means unbounded. It is also bounded by user `stopWhen` conditions, three timeouts (`stepMs`, `totalMs`, `firstChunkMs`) and, for judged "goals", a `maxRuns` cap. Sub-agent delegation caps the model-requested `maxSteps` at the sub-agent's configured default.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/loop/loop-builder.ts#L600-L615 (`underMaxSteps` is true when `!rt.maxSteps`; it counts only steps whose `finishReason` is not `retry`; it passes `stopWhen`). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/timeout.ts#L7-L20 (`MastraTimeoutType = 'step' | 'total' | 'firstChunk'`). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/shared/steps/goal-core.ts#L116-L122 and mastra-ai/mastra@bb9afad45846:packages/core/src/loop/shared/steps/goal-core.ts#L208-L220 (the goal judge and the `runsUsed >= maxRuns` park). mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.ts#L5900-L5920 (delegation `maxSteps` cap: "the supervisor's model can reduce, but never expand, the developer-defined step budget"). The legacy `__text` path defaults `maxSteps = 5` (mastra-ai/mastra@bb9afad45846:packages/core/src/llm/model/model.ts#L121-L126).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** `processors/processors/token-cost-control.ts` and `token-limiter.ts` exist as opt-in processors (file listing). Their thresholds were not read (partial).
**Implication for the spec:** K1 needs first-class token and cost budgets enforced in the loop and propagated to subagents, not only step counts. Mastra's "cap, never expand" rule for delegated step budgets is a good rule to copy for every budget dimension (REQ-POS-102).
**Outline delta:** EXTENDS OL-037. Budget propagation exists for steps only.

### F4 — Context management is processor-based; "observational memory" is the compaction strategy, with fixed token thresholds and LLM observer/reflector calls

**Claim:** Mastra assembles and trims context through ordered processors with input, step, LLM-request/response, output and tool-result hooks. Its compaction is observational memory (OM). An observer model turns raw messages into observations once pending message tokens reach 30,000. A reflector compresses observations once they reach 40,000 tokens. Both run in the background by default and default to `google/gemini-2.5-flash`.
**Status:** VERIFIED
**Evidence class:** inspected-code; in-repo design doc (docs at pin)
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/processors/index.ts#L701-L717 (`processInput`, `processOutputStream`, `processOutputResult`), plus `processInputStep` L729, `processLLMRequest` L772, `processLLMResponse` L796, `processOutputStep` L813, `processToolResult` L837 and `processAPIError` L853 (grep at pin). mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/constants.ts#L4-L41 (defaults: observation `messageTokens: 30_000`, `bufferTokens: 0.2`, `bufferActivation: 0.8`; reflection `observationTokens: 40_000`; model `google/gemini-2.5-flash`). mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/ARCHITECTURE.md#L7-L33 (docs at pin: record, generation, cursor and chunk model; "each reflection creates a new record … the previous record is retired but kept as history"). mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/ARCHITECTURE.md#L35-L54 (the invariant "the buffered list continues right after the cursor"; "every loss path found so far comes from something breaking this invariant"). AGENTS.md handling is a reminder processor that injects instruction-file reminders when the agent touches a path whose ancestry contains `AGENTS.md`, `CLAUDE.md` or `CONTEXT.md` (mastra-ai/mastra@bb9afad45846:packages/core/src/processors/tool-result-reminder.ts#L8-L8; mastra-ai/mastra@bb9afad45846:packages/core/src/processors/tool-result-reminder.ts#L332-L345).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** no explicit prompt-cache breakpoint placement was found in core. `cacheControl` appears only in tool and memory types and in a message-list identity helper (grep at pin), so caching is left to provider options. The ARCHITECTURE.md "Known problems" section (P1–P5, L137-L196) records five proven data-loss paths in OM concurrency, each marked fixed.
**Implication for the spec:** K2 should treat compaction as a pluggable strategy with explicit thresholds and a record of what was compacted. Mastra's generation model, where each reflection is a new record and old ones are retired but kept, is a good fit for a ledger. Its proven concurrency loss paths argue for compaction outputs as ledger events with a single-writer cursor, not as mutable rows guarded by flag "hints, not locks" (ARCHITECTURE.md L16-L31). OM's default model is a hidden third-party dependency: a Heniochos strategy must name its model in the profile (REQ-POS-103).
**Outline delta:** EXTENDS landscape §2 row "Mastra" ("memory (incl. observational)"): the thresholds and the defects are now known.

### F5 — Tool-input validation is a validate → repair ladder; built-in workspace tools use exact-unique string edits and token-truncated output

**Claim:** Mastra validates tool input against the schema and, on failure, retries through deterministic repairs before reporting an error. The repairs are nullish normalisation, coercion of stringified JSON, stripping of null fields and normalisation of common prompt aliases. Its `edit-file` tool requires an exact, unique `old_string`, and tool output is truncated to 2,000 tokens by default.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/tools/validation.ts#L520-L545 (steps 1–4, each tied to a GitHub issue naming the model family that needed it, e.g. GLM and Gemini). Step 6, "Retry with common prompt alias normalization", is at L596 and is present at the release tag (measurements M5). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/tools/edit-file.ts#L9-L36 (unique-match edit and its description). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/tools/output-helpers.ts#L7-L10 (`DEFAULT_TAIL_LINES = 200`, `DEFAULT_MAX_OUTPUT_TOKENS = 2_000`). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/tools/output-helpers.ts#L76-L104 (token truncation with an `[output truncated: …]` marker).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** no off-context handle for large results was found in the workspace tools (truncation only; partial: `index-content.ts` and `media.ts` not read).
**Implication for the spec:** K3's validate → repair → strict pipeline is confirmed as industry practice. The repairs are model-family-specific, so Heniochos should make each repair a named, logged transform that is counted per model in the ledger, where Mastra's are silent. Repairs that fire become measurable profile assumptions (T5) (REQ-POS-104).
**Outline delta:** CONFIRMS meta-plan §5 row 5 (tool registry, validation pipeline).

### F6 — Mastra's MCP client defaults to revision 2026-07-28 with `server/discover` probing and a legacy fallback

**Claim:** `@mastra/mcp` pins `@modelcontextprotocol/client` 2.2.0. It names `2026-07-28` as the current protocol revision and, when no version is configured, probes with `server/discover` and speaks whichever revision the server offers. `'legacy'` forces the pre-2026 `initialize` handshake.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/mcp/src/client/types.ts#L20-L39 (`MCP_CLIENT_PROTOCOL_VERSION = '2026-07-28'`; strict mode fails if the server does not offer it; omitted means probe and fall back). mastra-ai/mastra@bb9afad45846:packages/mcp/package.json#L40-L44 (`@modelcontextprotocol/client` and `core` at 2.2.0). Both lines are present at `@mastra/mcp@2.4.1` (measurements M5). The A2 standards pin is MCP 2026-07-28.
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** none found. The negotiated revision is not shown to be persisted to any run record (not searched exhaustively).
**Implication for the spec:** this matches the CONVENTIONS §10 negotiation rule (preferred revision, accepted older, detection, refusal). Heniochos K3 can follow the same three-mode shape and must also record the negotiated revision in the ledger (REQ-POS-105).
**Outline delta:** CONFIRMS A2 standards pin (MCP 2026-07-28 is shipped by a major TS framework).

### F7 — Mastra's local sandbox defaults to no isolation; seatbelt and bubblewrap are opt-in, with network denied when enabled

**Claim:** `LocalSandbox` defaults to `isolation: 'none'` ("direct execution on host"). The opt-in `seatbelt` (macOS) and `bwrap` (Linux) backends default `allowNetwork` to false, with an explicit SBPL `deny network*` rule.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/sandbox/local-sandbox.ts#L118-L134 (`'none'` is the `@default`; `LocalSandbox.detectIsolation()` recommends a backend). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/sandbox/local-sandbox.ts#L240-L243 (`options.isolation ?? 'none'`). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/sandbox/native-sandbox/types.ts#L17-L24 (`allowNetwork` `@default false`). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/sandbox/native-sandbox/seatbelt.ts#L188-L191 (`(deny network* (with message "mastra-sandbox-network"))`). The `'none': No sandboxing` string is present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** none found. Remote sandbox providers under `workspaces/` were not read.
**Implication for the spec:** Mastra shows the OS mechanisms Heniochos S1 plans to use (seatbelt, bwrap) are practical in TS, but leaves them off by default. Heniochos's T2 position (default-on) is a real differentiator against the closest TS incumbent, not a restatement of it (REQ-POS-106).
**Outline delta:** CONFIRMS landscape §4 matrix (Mastra sandbox ◐). CORRECTS landscape §1 finding 4, Mastra bullet ("no OS sandbox kernel"): OS-level seatbelt and bwrap wrappers ship in OSS Mastra, but they are opt-in.

### F8 — Tool approval is a workflow suspend with a resume schema; the policy is a per-call predicate, and FGA is EE

**Claim:** When a call needs approval, by a global `requireToolApproval` (boolean or per-call function over tool name, args, request context and workspace) or by a per-tool `requireApproval`, the tool-call step flushes messages and calls the workflow `suspend()`. The suspend payload carries `type: 'approval'`, the call and the serialized stream state, and the run resumes with an approve or decline payload.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/tools/types.ts#L30-L50 (`ToolApprovalContext`, `RequireToolApprovalFn`). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/workflows/agentic-execution/tool-call-step.ts#L600-L625 (flush before suspend; `suspend({ type: 'approval', requireToolApproval: {…}, __streamState … })`). The decline default reason is `'Tool call was not approved by the user'` (mastra-ai/mastra@bb9afad45846:packages/core/src/agent/tool-approval.ts#L9-L19). FGA checks are in `ee/` (F1).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** approvals as durable suspensions are the right shape for S3/S7, because they survive restarts and appear in the run record. Heniochos must also record the approval decision and approver identity as a ledger event; Mastra records only the resume payload in a snapshot that is later deleted (F10). The OSS authority model is predicates only.
**Outline delta:** EXTENDS meta-plan §5 row 9.

### F9 — Workflow persistence is whole-state snapshot replacement keyed by (workflow name, run id), not an event log

**Claim:** After each step update the default engine writes a full `WorkflowRunState` JSON snapshot to `mastra_workflow_snapshot`, keyed by `workflow_name` and `run_id`. The snapshot holds the status, step results, serialized step graph, active, suspended and waiting paths, resume labels and the tracing context. A later `running` write never overwrites a `suspended` or `paused` snapshot.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/types.ts#L406-L445 (`WorkflowRunState`, including `tracingContext` "to enable linking resumed spans as children of the original suspended span"). mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/handlers/entry.ts#L205-L226 (the suspended/paused overwrite guard and snapshot construction). mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/handlers/entry.ts#L244-L252 (`persistWorkflowSnapshot({ workflowName, runId, resourceId, snapshot })`, optionally pruned). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L912-L931 (table schema: `workflow_name`, `run_id`, `resourceId`, `snapshot` jsonb, timestamps). Run ownership uses fenced writes: a claim with a monotonically increasing `generation` and an `ownerId`, checked atomically by storage (mastra-ai/mastra@bb9afad45846:packages/core/src/storage/run-fencing.ts#L1-L27; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/run-fencing.ts#L29-L44). `RunFenceConflictError extends` is present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** an "evented" engine exists (`workflows/evented/`) and a `shouldPersistSnapshot` predicate can suppress writes (mastra-ai/mastra@bb9afad45846:packages/core/src/workflows/types.ts#L565-L567). Neither was read as an append-only log (partial).
**Implication for the spec:** suspend/resume via snapshots works, but it cannot replay, fork or audit a run beyond its latest state. Heniochos R1/R3 should keep the append-only ledger as the source of truth and treat snapshots as a projection. Mastra's fencing generation and owner id is worth copying for single-writer resume (REQ-POS-107).
**Outline delta:** EXTENDS landscape §2 row "Mastra" ("workflows (suspend/resume)"): persistence is snapshot replacement with fenced ownership.

### F10 — Durable agents redo in-flight tool calls on recovery, and agent-loop snapshots are deleted at a terminal state

**Claim:** Mastra's own recovery notes say that neither recovery nor takeover can undo a side effect: a tool running at crash time runs again, and tools should be idempotent. The streaming path deletes the agent-loop and nested execution snapshot rows once a run is terminal, so no durable execution record survives a finished agent run.
**Status:** VERIFIED
**Evidence class:** inspected-code; in-repo design doc (docs at pin)
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/agent/durable/run-recovery.md#L100-L100 ("Neither recovery nor takeover can undo a side effect … Tools in durable agents should be idempotent. Declaring which tool calls are safe to replay is tracked in #25780"). mastra-ai/mastra@bb9afad45846:packages/core/src/agent/durable/run-recovery.md#L110-L110 (the evented engine re-runs finished steps). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/workflows/stream.ts#L359-L374 (`deleteRunSnapshots` deletes both rows "once the run reaches a terminal state"). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/workflows/stream.ts#L413-L420 (the loop workflow run is created with the agent's `runId`). Both strings are present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:08:40Z (end of read window 22:05:09Z–22:08:40Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** this is the gap R3 exists to close: an effect model with an intent recorded before the side effect, idempotency keys and declared replay safety per tool. The durable record must not be garbage-collected at completion, because evals and audits need it (REQ-POS-108).
**Outline delta:** EXTENDS OL-037 (H8). Mastra's durable record is a resume artefact, not a ledger.

### F11 — Mastra keeps separate records for workflow snapshots, spans, scores, experiments and experiment results, joined by optional correlation ids

**Claim:** Agent, workflow, trace and eval data in Mastra live in separate tables with their own primary keys. These are `mastra_workflow_snapshot` (keyed by `workflow_name`, `run_id`), `mastra_ai_spans` (`traceId`, `spanId`), `mastra_scorers` (`id`, with non-null `runId` and nullable `traceId`/`spanId`), `mastra_experiments` and `mastra_experiment_results` (`experimentId`, `itemId`, nullable `traceId`, no `runId` column). They are linked only by nullable correlation fields (`runId`, `traceId`, `experimentId`, `threadId`, `resourceId`, entity ids). No shared envelope, sequence or foreign key spans them.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L6-L39 (table names, including separate `mastra_traces`, `mastra_ai_spans`, `mastra_scorers`, `mastra_experiments`, `mastra_experiment_results`). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L150-L175; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L176-L195 (`SCORERS_SCHEMA`: `runId` text, `traceId`/`spanId` nullable, plus `batchId`, `datasetId`, `datasetItemId`). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L674-L697 (`EXPERIMENT_RESULTS_SCHEMA`: FKs to experiments and dataset items; `traceId` nullable; no `runId`). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L912-L931 (workflow snapshot table). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/domains/observability/tracing.ts#L114-L136; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/domains/observability/tracing.ts#L137-L157 (span record: `traceId`/`spanId` required; `experimentId` nullish; shared context fields). mastra-ai/mastra@bb9afad45846:packages/_internal-core/src/storage/domains/shared.ts#L319-L353 (context fields: entity, parent and root entity, `runId`, `sessionId`, `threadId`, `requestId`, all `.nullish()`). The experiment executor mints a fresh `traceId` per item and passes `experimentId` as tracing metadata (mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/executor.ts#L307-L312). Scorer targets record `traceId: null` ("Scorers don't produce traces") (mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/executor.ts#L90-L96). The agent-loop workflow reuses the agent `runId` (F10), but its snapshot is deleted at completion.
**Retrieved:** 2026-10-20T22:12:39Z (read windows 22:05:09Z–22:08:40Z and 22:10:24Z–22:12:39Z, progress.md heartbeats)
**Counter-evidence:** correlation is rich: spans carry `runId`, scores carry `runId` and `traceId`, and results carry `traceId`, so most joins are possible after the fact. The `batchId` `type: 'text'` line is present at the release tag (measurements M5). Whether exporters lift `metadata.experimentId` into the span `experimentId` column was not read.
**Implication for the spec:** this answers the brief's identity question. **Mastra's trace, eval and workflow records do not share identity.** They share optional correlation keys, minted by different subsystems, across tables with independent lifecycles: snapshots are deleted, while spans and scores persist. Heniochos's T1 ledger should give every run, step, effect, span, score and experiment cell one envelope with a run id, monotonic sequence and parent links, and derive traces, eval rows and experiment tables as projections (REQ-POS-109).
**Outline delta:** CONFIRMS OL-037 (H8): Mastra has the parts but not one data model, so the closed loop on one data model remains unclaimed by the closest TS incumbent. CORRECTS landscape §4 only in emphasis: ● for tracing and evals does not imply integration.

### F12 — Scorers are four-step pipelines with live sampling keyed on the trace and a typed not-scorable outcome; scorer runs are spans

**Claim:** A Mastra scorer is a pipeline of `preprocess → analyze → generateScore → generateReason` steps. Live scoring attaches scorers to agents or workflows with optional `ratio` sampling. The sampling decision hashes `traceId` (falling back to `runId`), so every scorer at a given rate selects the same traces. A scorer can return a branded `notScorable()` sentinel instead of a score, and scorer executions are traced as `SCORER_RUN` and `SCORER_STEP` spans.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/evals/base.ts#L307-L315 (`ScorerStepName = 'preprocess' | 'analyze' | 'generateScore' | 'generateReason'`). mastra-ai/mastra@bb9afad45846:packages/core/src/evals/hooks.ts#L94-L112 (`ratio` sampling keyed on `currentSpan?.traceId ?? runId`; the comment explains why). mastra-ai/mastra@bb9afad45846:packages/core/src/evals/hooks.ts#L125-L150 (the hook payload carries `runId`, `entityType`, `threadId`, `resourceId` and the observability context, and fires `ON_SCORER_RUN`). mastra-ai/mastra@bb9afad45846:packages/core/src/evals/not-scorable.ts#L1-L25 (the `Symbol.for('mastra.evals.notScorable')` brand). mastra-ai/mastra@bb9afad45846:packages/core/src/observability/types/tracing.ts#L36-L62 (`SCORER_RUN`, `SCORER_STEP` span types). Prebuilt scorers in `@mastra/evals` include LLM judges (faithfulness, hallucination, rubric, trajectory, multi-turn-judge, …) and code scorers (completeness, keyword coverage, tool-call accuracy, trajectory, …) (directory listing of `packages/evals/src/scorers/{llm,code}`). `hashToUnitInterval(samplingKey)` and `mastra.evals.notScorable` are present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:12:39Z (end of read window 22:10:24Z–22:12:39Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** E1 should copy two things: trace-keyed deterministic sampling, so sampled populations are comparable across scorers, and a typed not-scorable outcome, which matches the CONVENTIONS §9.2 rule that not-scorable is missing data, not failure. Heniochos should also emit scorer runs into the same ledger as the run they judge (REQ-POS-110).
**Outline delta:** EXTENDS landscape §2 row "Mastra" ("scorers"): sampling and not-scorable semantics.

### F13 — Experiments support dataset versions, trial labels and tool mocks, but comparison is a mean delta against a threshold with no inferential statistics, factor model or budget matching

**Claim:** A Mastra experiment runs a versioned dataset against one target (agent, workflow, scorer or processor) and stores per-item results. It accepts caller-defined grouping labels (`experimentSetId`, `comparisonId`, `variantId`, `trialIndex`), which Mastra explicitly does not validate. Agent targets can use output-only tool mocks. `compareExperiments` reports per-scorer `avgScore` deltas between two experiments and flags a regression against a threshold, 0 by default. There are no confidence intervals, significance tests, factor or design definitions, or matched budgets.
**Status:** VERIFIED
**Evidence class:** inspected-code; local-measurement
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L2957-L2966; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L2968-L2999 (`ExperimentProvenance` source, sourceId and sourceVersion; the grouping docblock: "Mastra does not enforce uniqueness or require every dimension, so callers own identifier scope and consistency"). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L3000-L3016 (`ExperimentGrouping`, `ExperimentRunnerAttestation`). mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L3018-L3031; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L3032-L3060 (`Experiment`: one `targetType`/`targetId`, `datasetVersion`, `agentVersion`, counts, status). mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/analytics/compare.ts#L1-L30 (`DEFAULT_THRESHOLD` value 0, "no tolerance for regression"; `DEFAULT_PASS_THRESHOLD = 0.5`). mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/analytics/compare.ts#L140-L166 (`delta = statsB.avgScore - statsA.avgScore`; `isRegression(delta, threshold, direction)`). mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/tool-mocks.ts#L1-L25 (v1 tool mocks are output-only, agent-target-only, with strict or ignore arg matching). The experiment executor forces `toolCallConcurrency: 1` when mocks exist, for deterministic consumption (mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/experiment/executor.ts#L300-L305). Measurements M8, re-run by this worker at 2026-10-20T22:10:32Z, found no statistical method names (p-value, bootstrap, permutation, confidence interval, Wilcoxon, t-test, variance in the comparison path, Holm, Bonferroni) in `core/src/datasets`, `core/src/evals` or `evals/src`. The only hits were an unrelated `perStepValue` and a tone scorer's sentiment variance. `ExperimentGrouping` and the `delta` line are present at the release tag (measurements M5).
**Retrieved:** 2026-10-20T22:12:39Z (end of read window 22:10:24Z–22:12:39Z, progress.md heartbeats)
**Counter-evidence:** a grep for `budget|maxCost|maxTokens` in `datasets/experiment` found nothing outside tests (in the 22:10:24Z–22:12:39Z window). Statistics could live in Mastra Cloud or in EE code not read here. The EE `ee/` UI was read only for its entry points (F15).
**Implication for the spec:** relative to Heniochos E2 (factorial experiments with matched budgets), Mastra is missing the following:
1. Factors and levels as typed, validated objects. Mastra's grouping is free-form labels.
2. A crossed design (harness × model × profile) whose cells are generated and checked for completeness.
3. Matched token, cost and wall-clock budgets per cell, enforced by the runner and recorded.
4. Replicates with variance and interval estimates, and multiple-comparison control.
5. Not-scorable outcomes treated as missing data in aggregates.
6. Reproducible bundles that pin the environment and harness versions; Mastra records only `agentVersion` and caller-supplied provenance.
7. Comparisons across more than two arms.

Mastra's grouping vocabulary and runner attestation are good names to adopt (REQ-POS-111, REQ-POS-112).
**Outline delta:** CONFIRMS meta-plan §5 row 17 as a gap in the incumbent. EXTENDS landscape §4: "Evals + experiments ●" for Mastra means datasets and regression deltas, not experimental design.

### F14 — Mastra's OTel export maps its span types to the incubating GenAI semantic conventions, with usage including cache tokens and cost as an estimated metric context

**Claim:** `@mastra/otel-exporter` maps Mastra spans to `gen_ai.*` attributes imported from `@opentelemetry/semantic-conventions/incubating` (range `^1.43.0`). The attributes cover provider, request and response model, sampling parameters, input and output messages, usage input, output, cache-read and cache-creation tokens, agent id and name, tool name, operation name and conversation id. Cost is carried as an `estimatedCost` plus `costUnit` in a metric `CostContext`, not as a semconv attribute.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:observability/otel-exporter/src/gen-ai-semantics.ts#L34-L65 (the `ATTR_GEN_AI_*` import list from `@opentelemetry/semantic-conventions/incubating`). mastra-ai/mastra@bb9afad45846:observability/otel-exporter/package.json#L42-L42 (`"@opentelemetry/semantic-conventions": "^1.43.0"`). mastra-ai/mastra@bb9afad45846:packages/core/src/observability/types/metrics.ts#L86-L94 (`CostContext { provider, model, estimatedCost, costUnit, costMetadata }`). Native span types include `AGENT_RUN`, `MODEL_GENERATION`, `MODEL_STEP`, `MODEL_INFERENCE`, `MODEL_CHUNK`, `TOOL_CALL`, `MCP_TOOL_CALL`, `MCP_SERVER_REQUEST`, `PROCESSOR_RUN`, `SCORER_RUN` (mastra-ai/mastra@bb9afad45846:packages/core/src/observability/types/tracing.ts#L36-L62). Vendor exporters ship for Arize, Arthur, Braintrust, Datadog, DeepEval, Laminar, Langfuse, LangSmith, PostHog and Sentry (directory listing of `observability/`).
**Retrieved:** 2026-10-20T22:12:39Z (end of read window 22:10:24Z–22:12:39Z, progress.md heartbeats)
**Counter-evidence:** the A2 pin for OTel GenAI is the separate `semantic-conventions-genai` repository at 547934afa90a (development status). Mastra tracks the npm `incubating` export instead, so attribute names can drift between the two. Not compared attribute by attribute (T1 owns this).
**Implication for the spec:** T1 should export the same `gen_ai.*` core attributes, including cache-token usage, and treat cost as a derived, price-table-versioned field recorded in the ledger. It should not be an ad-hoc estimate (REQ-POS-113). Mastra's exporter breadth shows integration with incumbent trace SaaS is expected; Heniochos should export, not compete, at that layer.
**Outline delta:** CONFIRMS meta-plan §5 row 16.

### F15 — Studio is an OSS local UI over runs, traces, scores, datasets and workflows, with trace→dataset capture; trace "learning" (signals and topics) is EE

**Claim:** `@mastra/playground-ui`, the Studio UI, has OSS domains for agents, chat, datasets, logs, MCPs, memory, metrics, observability, review, scores, traces, workflows and workspace. Its "save as dataset item" dialog captures an input, ground truth, expected trajectory and tool mocks from a source typed as `trace`, `experiment-result`, `llm`, `csv`, `json` or `candidate-screener`. The trace-intelligence "signals" and "topics" UI, which calls `/api/learning/entities…`, sits in `src/ee/`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** directory listing of `packages/playground-ui/src/domains` at pin. mastra-ai/mastra@bb9afad45846:packages/playground-ui/src/domains/datasets/components/save-as-dataset-item-dialog.tsx#L27-L51 (props including `initialTrajectory`, `initialToolMocks` and `source.type`). mastra-ai/mastra@bb9afad45846:packages/playground-ui/src/ee/index.ts#L1-L2 (`topics`, `signals`). mastra-ai/mastra@bb9afad45846:packages/playground-ui/src/ee/signals/entity-learning-api.ts#L18-L28 (`/api/learning/entities` and `/progress`).
**Retrieved:** 2026-10-20T22:12:39Z (end of read window 22:10:24Z–22:12:39Z, progress.md heartbeats)
**Counter-evidence:** Studio was not run, so what each domain renders is inferred from component names (partial).
**Implication for the spec:** Mastra already ships a trace → dataset item capture with trajectory and tool mocks in OSS. Heniochos E5/U3 must match this as table stakes and differentiate on the governed step after it: promotion with provenance (I1). Mastra places the step "from traces to learned improvements" behind EE.
**Outline delta:** EXTENDS meta-plan §5 rows 30–31 (the production-to-dataset loop exists in the incumbent; the learning loop is EE).

### F16 — Mastra's extension surface is in-process and unsandboxed: processors, a global hook bus, tool providers, Agent Skills and adapter packages; skills are content-hashed, not signed

**Claim:** Mastra is extended in process. The mechanisms are typed processors (F4), a three-event global hook bus (`onEvaluation`, `onGeneration`, `onScorerRun`), tool providers, storage, server and deployer adapter packages, and Agent Skills. Skills are validated against the Agent Skills specification with lenient handling of external skills, and published as SHA-256 content-addressed blobs. No signing, provenance or isolation of extension code was found.
**Status:** PARTIALLY VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/hooks/index.ts#L6-L25 (`AvailableHooks` enum and `registerHook`/`executeHook`). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/skills/schemas.ts#L1-L24 ("following the Agent Skills specification", `SKILL_LIMITS`: 5,000 instruction tokens, 500 lines, 64-char name). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/skills/schemas.ts#L185-L195 ("External skills don't always follow the spec strictly", so `compatibility` accepts anything). mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/skills/publish.ts#L32-L34 and mastra-ai/mastra@bb9afad45846:packages/core/src/workspace/skills/publish.ts#L252-L268 (SHA-256 hashing and blob deduplication on publish). mastra-ai/mastra@bb9afad45846:packages/core/src/tool-provider/base.ts#L58-L65 (`BaseToolProvider`).
**Retrieved:** 2026-10-20T22:14:42Z (end of read window 22:12:39Z–22:14:42Z, progress.md heartbeats)
**Counter-evidence:** a grep for `signature|integrity` in the skill publish and versioned-source files found only hashing (in the 22:12:39Z–22:14:42Z window). The `mastracode` plugin loader was not read, so this is PARTIALLY VERIFIED for the whole extension surface.
**Implication for the spec:** content addressing is a good start for S6. Heniochos must add signing or provenance and a trust decision at install time, and run untrusted extension code outside the host process (REQ-POS-114).
**Outline delta:** EXTENDS meta-plan §5 rows 21 and 37.

### F17 — Mastra sub-agents are tools with fresh threads, trace continuity and capped step budgets; "networks" add an LLM routing agent

**Claim:** Each sub-agent in an agent's `agents` map becomes a tool named `agent-<name>`. A delegation creates a fresh sub-agent thread id (`<threadId>-<uuid>`) and a derived resource id, so the sub-agent has an isolated memory context. The tool is wrapped so the sub-agent's spans nest under the calling tool span. The model-requested `maxSteps` is capped at the sub-agent's default (F3). Agent networks add an LLM routing agent that selects primitives, with memory processors excluded from routing.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.ts#L5664-L5672 (`createTool({ id: \`agent-${agentName}\` … })`, wrapped "so that we can pass the current tool span onto the agent to maintain continuity of the trace"). mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.ts#L5754-L5768 (fresh `subAgentThreadId` and `subAgentResourceId`). mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.ts#L5900-L5920 (step cap). mastra-ai/mastra@bb9afad45846:packages/core/src/loop/network/index.ts#L171-L197 (`getRoutingAgent`; memory processors "can interfere with routing decisions").
**Retrieved:** 2026-10-20T22:14:42Z (end of read window 22:12:39Z–22:14:42Z, progress.md heartbeats)
**Counter-evidence:** no token or cost budget propagation was found (F3). Background tasks (`background-tasks/`) were not read.
**Implication for the spec:** W1 can adopt "subagent = tool + fresh context + inherited trace parent + budget that can shrink but never grow". Heniochos should also make it a separate ledger run, linked by parent id, so it can be replayed and scored on its own (REQ-POS-115).
**Outline delta:** CONFIRMS landscape §4 (Mastra multi-agent ●).

### F18 — Mastra speaks MCP (client and server), A2A 0.3 and 1.0 (header-negotiated, defaulting to 0.3), and ACP as a client whose default permission handler auto-selects the first option

**Claim:** The Mastra server resolves the A2A revision from the `A2A-Version` header. A missing header or `0.3` selects 0.3, `1.0` selects 1.0, and anything else gets a typed `versionNotSupported` error. `@mastra/acp` drives external ACP agents as Mastra tools or sub-agents, and when no `onPermissionRequest` callback is configured it answers each permission request with `request.options[0]`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/server/src/server/handlers/a2a.ts#L2416-L2431 (`A2AProtocolVersion = '0.3' | '1.0'`; `resolveA2AProtocolVersion`). mastra-ai/mastra@bb9afad45846:packages/core/src/a2a/compat/v1.ts#L206-L215 (`headers: { 'A2A-Version': '1.0' }`; methods `SendMessage`, `SendStreamingMessage`, `GetTask`, `SubscribeToTask`). mastra-ai/mastra@bb9afad45846:agent-sdks/acp/src/connection.ts#L60-L68 (`const option = request.options[0]`). mastra-ai/mastra@bb9afad45846:agent-sdks/acp/src/types.ts#L30-L36 ("Defaults to auto-selecting the first permission option"). mastra-ai/mastra@bb9afad45846:agent-sdks/acp/package.json#L66-L66 (`@agentclientprotocol/sdk` `^0.21.0`). The two ACP lines are present at `@mastra/acp@0.4.2`, and the A2A version resolver is present at `@mastra/server@1.78.0` (measurements M5, M12). MCP is covered in F6.
**Retrieved:** 2026-10-20T22:14:42Z (end of read window 22:12:39Z–22:14:42Z, progress.md heartbeats)
**Counter-evidence:** whether `options[0]` is an "allow" option depends on the hosted agent's ordering. ACP v1 lists options without a mandated order (not checked against the ACP schema; owner H2). No AG-UI dependency was found outside one template (`grep @ag-ui/` over package manifests).
**Implication for the spec:** two lessons for H1/H2. (a) Negotiate by header, with a typed refusal, as Mastra does for A2A. Its default of the older revision when the header is absent is a reasonable compatibility rule to record. (b) Never default a hosted participant's permission requests to "first option". Heniochos must route them to its own policy engine, failing closed (REQ-POS-116).
**Outline delta:** EXTENDS A2 standards pins (A2A 1.0 and 0.3 both shipped; ACP client role shipped).

### F19 — Mastra now ships a coding-agent product (Mastra Code) and hosts third-party harnesses as sub-agents; two landscape cells are stale

**Claim:** The pin contains `mastracode`, a terminal coding agent (latest tag `mastracode@0.47.1`). It also contains four Apache-2.0 adapter packages that run third-party harnesses as Mastra agents: `@mastra/acp` (any ACP agent, e.g. `claude --acp`), `@mastra/claude` (`ClaudeSDKAgent extends Agent`, over `@anthropic-ai/claude-agent-sdk`), `@mastra/cursor` (`@cursor/sdk`) and `@mastra/openai` (`@openai/agents`).
**Status:** VERIFIED
**Evidence class:** inspected-code; docs at pin
**Evidence:** mastra-ai/mastra@bb9afad45846:mastracode/tui/README.md#L1-L11 ("Mastra Code is a terminal-based AI coding agent distributed as the `mastracode` package"; docs at pin). mastra-ai/mastra@bb9afad45846:mastracode/README.md#L1-L14 (Factory backend, UI, web host, shared coding-agent `sdk`, `tui`). mastra-ai/mastra@bb9afad45846:agent-sdks/acp/README.md#L1-L20 (run an ACP agent "from a Mastra tool or as a Mastra sub-agent"; example `command: 'claude', args: ['--acp']`). mastra-ai/mastra@bb9afad45846:agent-sdks/claude/src/index.ts#L108-L112 (`ClaudeSDKAgent extends Agent`). Package names, versions and dependencies were read from `agent-sdks/{acp,claude,cursor,openai}/package.json` (in the 22:12:39Z–22:14:42Z window). Latest satellite tags `@mastra/claude@0.3.2` and `mastracode@0.47.1` (measurements M5).
**Retrieved:** 2026-10-20T22:14:42Z (end of read window 22:12:39Z–22:14:42Z, progress.md heartbeats)
**Counter-evidence:** hosting here is in process and unsandboxed by default (F7). Permission requests default to the first option (F18). There is no participant ABI with comparability annotations, and nothing treats the harness as an experimental factor (F13). So the pillar is present as adapters, not as governed hosting.
**Implication for the spec:** T4 (hosted participants) and the "host foreign harnesses" column are contested by the closest TS incumbent. Heniochos must differentiate on governance: one sandbox and policy for every participant, a ledger record per participant run, comparability annotations, and the harness as a factor in experiments. Availability alone is no longer a differentiator (REQ-POS-117).
**Outline delta:** CORRECTS landscape §1 finding 4, Mastra bullet ("No coding-agent product … no hosting of third-party harnesses") and landscape §4 matrix row "Mastra" (coding-agent product ○ → ◐; host foreign harnesses ○ → ◐).

### 2.5 Run identity across agent, workflow, trace and eval

**Explicit answer (acceptance item):** Mastra's trace, eval and workflow records **do not share identity**. Each has its own table and primary key and its own lifecycle. The records are linked by optional correlation fields that different subsystems mint: `runId` from the agent or workflow, `traceId` from the tracer or from the experiment executor, and `experimentId`, `datasetItemId` and `batchId` from the eval runtime. There is no common envelope, sequence number or parent chain across them. The workflow snapshot is deleted when an agent run finishes, while spans and scores persist (F10, F11).

Data model as read at the pin (columns abridged; `?` = nullable):

```mermaid
erDiagram
  WORKFLOW_SNAPSHOT {
    text workflow_name PK "with run_id"
    text run_id PK
    text resourceId "?"
    jsonb snapshot "WorkflowRunState: status, context, paths, tracingContext"
  }
  AI_SPAN {
    text traceId PK
    text spanId PK
    text parentSpanId "?"
    text runId "? correlation"
    text threadId "?"
    text experimentId "?"
    text entityType_entityId "? plus parent and root entity"
  }
  SCORE {
    text id PK
    text runId "not null"
    text traceId "?"
    text spanId "?"
    text batchId "?"
    text datasetId "?"
    text datasetItemId "?"
    float score
  }
  DATASET_ITEM {
    text id PK
    text datasetId FK
  }
  EXPERIMENT {
    text id PK
    text datasetId "? FK"
    int datasetVersion "?"
    text targetType_targetId "?"
    text experimentSetId_comparisonId_variantId "? caller labels"
    int trialIndex "?"
  }
  EXPERIMENT_RESULT {
    text id PK
    text experimentId FK
    text itemId FK
    text traceId "? minted per item by executor"
  }
  EXPERIMENT ||--o{ EXPERIMENT_RESULT : has
  DATASET_ITEM ||--o{ EXPERIMENT_RESULT : "run as"
  EXPERIMENT_RESULT }o..o| AI_SPAN : "traceId (soft)"
  SCORE }o..o| AI_SPAN : "traceId/spanId (soft)"
  SCORE }o..o| DATASET_ITEM : "datasetItemId (soft)"
  AI_SPAN }o..o| WORKFLOW_SNAPSHOT : "runId (soft; snapshot deleted at terminal)"
```

Solid lines are declared `references` in `storage/constants.ts`. Dotted lines are soft joins on nullable text columns.

**Consequence for H8 / T1.** Mastra has every part of the closed loop (run → trace → score → dataset item → experiment). Studio even closes the trace → dataset-item step (F15). But the loop is closed by soft joins across stores that are written separately, not by one data model. Heniochos's thesis T1 (one logical ledger) and OL-037 are therefore still differentiating against the closest TS incumbent. The burden is to show that one envelope does not cost the physical layouts that separate stores optimise (the meta-plan's T1 counter-evidence). That is R1/R2 work, not something P1 can settle.

### 2.6 Evals, datasets, experiments, live scoring and Studio vs factorial experiments

| Capability | Mastra at pin | Evidence | Missing for Heniochos E2 (factorial, matched budgets) |
|---|---|---|---|
| Scorers | 4-step pipeline (preprocess, analyze, generateScore, generateReason); LLM-judge and code scorers in `@mastra/evals`; typed not-scorable | F12 | Scorer version and judge model in the score row as a pinned factor; judge cost in the cell budget |
| Live scoring | Scorers attached to agents and workflows; `ratio` sampling hashed on traceId; `onScorerRun` hook | F12 | Sampling recorded as a ledger fact so production estimates can be reweighted |
| Datasets | Versioned datasets and items with ground truth, trajectory and tool mocks; Studio capture from traces | F13, F15; mastra-ai/mastra@bb9afad45846:packages/core/src/storage/constants.ts#L612-L633 (items carry `datasetVersion`, `validTo`, `isDeleted`, `source` jsonb, `expectedTrajectory`, `toolMocks`, `unmockedToolPolicy`) | Item provenance to the source run in one id space (today a free `source` jsonb) |
| Experiments | One target per experiment; per-item results with `traceId`; retries and attempts; caller grouping labels; runner attestation | F13 | Typed factors and levels; generated crossed designs; completeness checks |
| Comparison | `compareExperiments(A, B)`: per-scorer mean delta against a threshold (default 0), pass rate at 0.5 | F13 | Replicates, intervals, paired tests, multiple-comparison control, more than two arms, not-scorable treated as missing data |
| Budgets | none in the experiment runner; loop has step and time limits only | F3, F13 | Matched token, cost and wall-clock budgets per cell, enforced and logged |
| Reproducibility | `datasetVersion`, `agentVersion`, caller `provenance` (source, sourceId, sourceVersion) | F13 | Bundle pinning harness, model, profile, environment and price table |
| Studio | OSS local UI for traces, scores, datasets, workflows, review; EE "signals/topics" learning UI | F15, F1 | Experiment-design and statistics views; governed promotion |

## 3. VoltAgent dossier

### 3.1 Dossier header

- **Repo / pin:** VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70 (commit 2026-09-28, `ci(changesets): version packages (#1424)`). The pin is the `@voltagent/core@2.11.0` release commit, so every claim describes shipped behaviour (measurements M6, re-verified in the 2026-10-20T22:15:46Z–22:19:24Z window with `git rev-list -n1 '@voltagent/core@2.11.0'`).
- **Licence boundary:** MIT for the framework repo. VoltOps Console (the "platform side") is not in the repo, and its licence is INACCESSIBLE (F20).
- **Layout:** 30 packages: `core`, plus server adapters (`server-core`, `server-hono`, `server-elysia`, `serverless-hono`), memory stores (`libsql`, `postgres`, `supabase`, `cloudflare-d1`, `voltagent-memory`), `evals`, `scorers`, protocol packages (`a2a-server`, `ag-ui`, `mcp-server`), sandboxes (`sandbox-e2b`, `sandbox-daytona`, `sandbox-blaxel`), `resumable-streams`, exporters (`langfuse-exporter`, `vercel-ai-exporter`) and others (directory listing at pin). `packages/core/src` is about 78k non-test lines (measurements M4).
- **Built or run:** nothing. Static reading only.

### 3.2 Slice table (VoltAgent)

All nine slices were read in one window, 22:15:46Z–22:19:24Z (progress.md). Per-slice minutes are apportioned estimates; writing time is excluded.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Delegates the turn to AI SDK `generateText`/`streamText` with `stopWhen: stepCountIs(maxSteps)` (F21) | `packages/core/src/agent/agent.ts#L1078-L1096`, `#L1384-L1396` | `maxSteps` 5, or 100 with a workspace; supervisor 10 × sub-agents | K1 · avoid thin wrapper with step-only budget | <1 |
| context/compaction | examined | Opt-in summarisation at 170k estimated tokens, keeping the last 6 messages, with the summary written to span attributes (F22) | `agent/apply-summarization.ts#L20-L22`, `#L56-L66`, `#L186-L200` | off unless configured | K2 · steal "compaction recorded on the trace" | <1 |
| tools/ACI | examined | Zod `safeParse` → one stringified-JSON coercion → error; approval via AI SDK `approval-requested` parts; routed tools needing approval are denied (F23) | `agent/agent.ts#L7128-L7150`, `#L7314-L7345`; `tool/index.ts#L160-L164` | no approval unless `needsApproval` | K3, S3 · steal fail-closed denial on paths that cannot ask | <1 |
| permissions/sandbox | examined | `LocalSandbox` isolation `"none"` by default; `sandbox-exec`/`bwrap` opt-in, which deny network but read all of `/` unless paths are listed; env not inherited by default (F24) | `workspace/sandbox/local.ts#L18-L40`, `#L124-L128`, `#L250-L262`, `#L358-L366`, `#L404-L412` | no isolation; 30 s timeout; 5 MB output | S1, S4 · steal env-not-inherited default; avoid read-all default | <1 |
| persistence/events | examined | Per-execution `WorkflowStateEntry` snapshot with suspension checkpoint, an event list for the UI, time-travel replay into a new execution with lineage, and `restartAllActive` (F25) | `memory/types.ts#L127-L201`; `workflow/core.ts#L2784-L2800`, `#L2950-L2962` | snapshot store = memory adapter | R1, R3 · steal replay-with-lineage ids; avoid snapshot as source of truth | <1 |
| extension surface | partial(timebox: middleware, guardrails, triggers and actions not read) | Agent hooks (13 callbacks), toolkits, embedding-based tool routing, Agent Skills by `**/SKILL.md` glob (F30) | `agent/hooks/index.ts#L214-L230`; `workspace/skills/index.ts#L39-L39` | — | K5, S6 · integrate Agent Skills; add a trust model | <1 |
| observability/eval hooks | examined | OTel spans with VoltAgent-specific attributes (not `gen_ai.*`); local span store + WebSocket + OTLP to VoltOps; live scorers with `Math.random` sampling write scores onto the source trace (F27, F28) | `agent/open-telemetry/trace-context.ts#L348-L365`; `observability/node/volt-agent-observability.ts#L66-L74`, `#L120-L150`; `eval/runtime/runtime.ts#L255-L276` | in-memory 10k spans; VoltOps sync "always" when a client exists | T1, E1 · steal score-on-source-trace; avoid random sampling and private attribute names | 1 |
| multi-agent | examined | Supervisor gets a `delegate_task` tool; parallel `Promise.all` fan-out; shared `conversationId`; parent `maxSteps` passed through (F29) | `agent/subagent/index.ts#L215-L228`, `#L734-L750`, `#L758-L787`, `#L836-L858` | supervisor budget 10 × sub-agents | W1 · avoid shared conversation and unsplit budget | <1 |
| protocols | examined | MCP via TS SDK 1.30.0; A2A server via `@a2a-js/sdk` 0.2.5; AG-UI via `@ag-ui/core` 0.0.x and CopilotKit — all behind the A2 pins (F30) | `packages/a2a-server/package.json#L6-L6`; `packages/core/package.json#L25-L25`; `pnpm-lock.yaml#L4598-L4655` | — | H2, U3 · integrate as a peer; note version lag | <1 |

### 3.3 Findings (VoltAgent)

### F20 — VoltAgent is an MIT framework paired with a VoltOps Console whose licence and code are not public

**Claim:** The VoltAgent repository is MIT throughout: the root `LICENCE` and 29 of 30 package manifests, the 30th being a private e2e package. Its README presents VoltOps Console (`Cloud`, `Self-Hosted`) as the platform side for observability, automation, deployment, evals, guardrails and prompts, but no VoltOps source or licence is in the repository.
**Status:** PARTIALLY VERIFIED (framework licence verified; VoltOps licence INACCESSIBLE)
**Evidence class:** inspected-code (licence files, manifests); official-docs (README at pin, website)
**Evidence:** VoltAgent/voltagent@72a46c76b450:LICENCE#L1-L3 (MIT, "Copyright (c) 2025 VoltAgent Inc."). VoltAgent/voltagent@72a46c76b450:README.md#L38-L42 (docs at pin: the two parts, framework and VoltOps Console `Cloud` `Self-Hosted`). Measurements M7 (29/30 MIT). https://voltagent.dev/docs/overview/ (fetched in the 2026-10-20T22:04:57Z–22:05:09Z window) describes "built-in VoltOps observability" and a VoltOps Actions catalogue whose bindings "run inside VoltOps". The framework's VoltOps client defaults to `https://api.voltagent.dev` (VoltAgent/voltagent@72a46c76b450:packages/core/src/voltops/client.ts#L96-L104).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found for the framework. For VoltOps, no public repository was found by the earlier pass (licence map §5), and this worker did not search again.
**Implication for the spec:** VoltAgent's measurement plane (eval runs, dashboards, prompt management, actions) is a hosted product reached over HTTP. Heniochos's open measurement plane (T1/T8) is differentiated against VoltAgent exactly as against LangSmith. The MIT framework is safe to learn from (REQ-POS-100).
**Outline delta:** CONFIRMS landscape §2 row "VoltAgent" ("TS · OSS … VoltOps console") and CORRECTS its implication: "OSS" applies to the framework only.

### F21 — VoltAgent's loop is the AI SDK loop with a step-count stop; default budgets are 5 steps, or 100 with a workspace

**Claim:** `Agent.generateText`/`streamText` call the AI SDK's `generateText`/`streamText` with `stopWhen: options.stopWhen ?? this.stopWhen ?? stepCountIs(maxSteps)` and `maxRetries: 0`, with VoltAgent handling retries itself. `maxSteps` defaults to 100 when the agent has a workspace and 5 otherwise. A supervisor without an explicit `maxSteps` gets 10 × the number of sub-agents.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L1078-L1096 (`defaultMaxSteps = this.workspace ? 100 : 5`; `maxRetries ?? DEFAULT_LLM_MAX_RETRIES`). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L1384-L1396 (`generateText({ … stopWhen: … stepCountIs(maxSteps), … maxRetries: 0 })`). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/subagent/index.ts#L215-L228 (`calculateMaxSteps`: `10 * this.subAgentConfigs.length`).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found. No token or cost budget in the loop was found (grep for `maxSteps|stopWhen` only).
**Implication for the spec:** a thin wrapper over a provider SDK's loop is the norm for TS frameworks (VoltAgent; Mastra's legacy path). K1's own loop with typed exits and multi-dimensional budgets is a deliberate departure and needs its justification recorded (K1).
**Outline delta:** CONFIRMS landscape §1 finding 2 (frameworks hand loop control to provider SDKs or hand-roll it).

### F22 — VoltAgent compaction is opt-in summarisation at a high threshold, recorded on the trace

**Claim:** When `summarization` is configured, VoltAgent summarises once estimated tokens reach `triggerTokens` (default 170,000). It keeps the last `keepMessages` (default 6) non-system messages verbatim, caps the summary at 800 output tokens, and injects it as a system message. The trigger, keep count, action and a truncated summary text are written to span attributes (`agent.summary.*`). With no config, messages pass through unchanged.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/apply-summarization.ts#L20-L22 (defaults 170_000 / 6 / 800). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/apply-summarization.ts#L56-L66 (`if (!config) return messages`). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/apply-summarization.ts#L186-L200 (system messages + summary + tail; `agent.summary.*` attributes).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** recording each compaction's inputs, outputs and parameters on the run record makes compaction auditable and comparable in experiments. K2 should require this, as a ledger event rather than a span attribute (REQ-POS-103).
**Outline delta:** EXTENDS meta-plan §5 row 6.

### F23 — VoltAgent tool calls: one coercion retry, AI SDK approval parts, and fail-closed denial where approval cannot be asked

**Claim:** Tool arguments are validated with Zod `safeParse`. On failure VoltAgent tries one repair, coercing stringified JSON, and otherwise throws `Invalid arguments`. `needsApproval` (boolean or per-call function) is passed to the AI SDK, which returns a tool part in state `approval-requested`. The client answers in the next request, so approval is a chat round trip, not a durable suspension. On VoltAgent's internal tool-routing execution path, a tool that requires approval is refused with `ToolDeniedError` (`TOOL_FORBIDDEN`, 403).
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (docs at pin)
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L7128-L7150 (`safeParse` → `coerceStringifiedJsonToolArgs` → re-parse → error). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L7314-L7345 (`ensureToolApproval` throws `ToolDeniedError` when approval is required). VoltAgent/voltagent@72a46c76b450:packages/core/src/tool/index.ts#L160-L164 (`needsApproval?: boolean | ToolNeedsApprovalFunction`). VoltAgent/voltagent@72a46c76b450:website/docs/agents/tools.md#L490-L496 (docs at pin: the five-step `approval-requested` flow). `ensureToolApproval` is called from the routed-tool path (VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L7063-L7063 declares `createToolRoutingCallTool`).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** two lessons for S3/S7. Where a call site cannot ask for approval, it must deny (VoltAgent does this). Approvals should be durable ledger suspensions, not client round trips that vanish if the client disconnects. Mastra's suspend model (F8) plus VoltAgent's fail-closed rule is the combined target (REQ-POS-118).
**Outline delta:** EXTENDS meta-plan §5 row 9.

### F24 — VoltAgent's local sandbox defaults to no isolation; when enabled it denies network but allows reading the whole filesystem unless paths are listed

**Claim:** `LocalSandbox` normalises a missing isolation provider to `"none"`. The opt-in `sandbox-exec` profile starts `(deny default)` and `(allow process*)`, but adds `(allow file-read* (subpath "/"))` whenever no read-only paths are configured. Network is denied unless `allowNetwork`, via the SBPL profile and `--unshare-net` for bwrap. Host environment variables are not inherited unless `inheritProcessEnv === true`. Commands can be allow-listed or block-listed by basename.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/sandbox/local.ts#L18-L40 (options, `DEFAULT_TIMEOUT_MS = 30000`, `DEFAULT_MAX_OUTPUT_BYTES = 5 MB`, isolation type). VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/sandbox/local.ts#L124-L128 (`provider ?? "none"`). VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/sandbox/local.ts#L250-L262 (SBPL base and read-all default). VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/sandbox/local.ts#L358-L366 (`--unshare-net` unless `allowNetwork`). VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/sandbox/local.ts#L404-L412 (`inheritProcessEnv === true`; allow and block sets). Remote sandbox packages exist for E2B, Daytona and Blaxel (directory listing).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** basename matching of commands (L124 `normalizeCommand = path.basename`) is an in-process rule, not OS enforcement. It was not tested for bypasses (for example via `sh -c`).
**Implication for the spec:** both TS incumbents ship the same two OS mechanisms default-off (F7). Heniochos S1 should default to deny-read outside the workspace and a short allow-list, not read-all. It should also adopt VoltAgent's env-not-inherited default as the C0 rule for secrets (REQ-POS-106).
**Outline delta:** EXTENDS landscape §4 (VoltAgent sandbox: opt-in OS isolation exists).

### F25 — VoltAgent workflows persist a per-execution snapshot with checkpoints and support time-travel replay into a new execution with lineage

**Claim:** A workflow execution is one `WorkflowStateEntry` (set or updated through the memory adapter). It holds the status, input, context, shared state, a suspension checkpoint (step index, `lastEventSequence`, per-step data, usage), an `events` list "for timeline visualization", and lineage fields `replayedFromExecutionId` and `replayFromStepId`. Time travel creates a new execution from a historical step snapshot and refuses running executions, pointing to `restart()` for crash recovery. `restartAllActive()` restarts every `running` execution.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/memory/types.ts#L127-L163 (state entry and suspension checkpoint). VoltAgent/voltagent@72a46c76b450:packages/core/src/memory/types.ts#L164-L201 (`events`, `output`, `cancellation`, `userId`, `conversationId`, `replayedFromExecutionId`, `replayFromStepId`). VoltAgent/voltagent@72a46c76b450:packages/core/src/memory/types.ts#L477-L480 (`getWorkflowState` / `setWorkflowState` / `updateWorkflowState`). VoltAgent/voltagent@72a46c76b450:packages/core/src/workflow/core.ts#L2819-L2854 (time-travel guards: workflow match, not running, step exists, input persisted). VoltAgent/voltagent@72a46c76b450:packages/core/src/workflow/core.ts#L2950-L2962 (lineage metadata written to the new execution). VoltAgent/voltagent@72a46c76b450:packages/core/src/workflow/core.ts#L2784-L2800 (`restartAllActiveExecutions`).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** no idempotency or effect-intent record for steps was found (not searched exhaustively; `suspend-controller.ts` and `internal/` not read).
**Implication for the spec:** VoltAgent's time-travel-with-lineage is the fork primitive R3 plans for C1 ("fork/replay C1"). A replay is a new run id with `replayedFrom` and `replayFromStep`; Heniochos should adopt that naming and semantics. Its snapshot-plus-events shape is again a projection, not a ledger (REQ-POS-107).
**Outline delta:** EXTENDS meta-plan §5 row 2 (fork/replay exists in a TS incumbent, over snapshots).

### F26 — "Resumable streaming" resumes the client's view of an in-flight response, not the agent run

**Claim:** `@voltagent/resumable-streams` tees the agent's SSE UI-message stream into a `resumable-stream` store (Redis or in-memory) under the key `<userId>-<conversationId>`, records it as the conversation's active stream, and clears it on finish. A reconnecting client can attach to the same in-flight response. A new chat request first clears any previous active stream, and there is one active stream per user and conversation. Nothing here persists or resumes agent execution after a server crash.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/chat-handlers.ts#L80-L100; VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/chat-handlers.ts#L101-L130 (`clearActiveStream` before a new turn; `agent.streamText`; `consumeSseStream` → `adapter.createStream`; `onFinish` → `clearActiveStream`). VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/resumable-streams.ts#L196-L202 (`buildStreamKey`: `userId` required; key `${userId}-${conversationId}`). VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/resumable-streams.ts#L386-L392; VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/resumable-streams.ts#L405-L408; VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/src/resumable-streams.ts#L449-L456 (memory, Redis and generic stores built on `resumable-stream`). VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/package.json#L6-L11 (`redis` ^4.7.0, `resumable-stream` ^2.2.10).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found.
**Implication for the spec:** U3/U4 need client reattachment too, but Heniochos can derive it from the ledger: a client reattaches by run id and sequence cursor, and the ledger is the replay buffer. A separate Redis stream cache is unnecessary for C0 and does not provide run durability (REQ-POS-119).
**Outline delta:** CORRECTS landscape §2 row "VoltAgent" ("resumable streaming" is not durable execution).

### F27 — VoltAgent traces are OTel spans with VoltAgent-specific attribute names, stored locally and exported over OTLP to VoltOps

**Claim:** VoltAgent instruments agents with OpenTelemetry but names attributes `usage.prompt_tokens`, `usage.completion_tokens`, `usage.cached_tokens`, `usage.reasoning_tokens`, `llm.model`, `llm.provider`, `entity.type`, `entity.id`, `user.id` and `conversation.id`, rather than the OTel GenAI `gen_ai.*` conventions. Spans go to a local store (default in-memory, 10,000 spans) and a WebSocket processor for the console. When a global VoltOps client is registered, they are also batched to `<baseUrl>/api/public/otel/v1/traces` over OTLP/HTTP, with sampling strategy `"always"` by default.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/open-telemetry/trace-context.ts#L348-L365 (`usage.*` attributes). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/open-telemetry/trace-context.ts#L100-L122 (`user.id`, `conversation.id`, `operation.id`, `entity.*`). VoltAgent/voltagent@72a46c76b450:packages/core/src/observability/node/volt-agent-observability.ts#L66-L74 (`InMemoryStorageAdapter({ maxSpans: 10000 })`). VoltAgent/voltagent@72a46c76b450:packages/core/src/observability/node/volt-agent-observability.ts#L120-L150 (WebSocket, local storage and `LazyRemoteExportProcessor` with `strategy || "always"`). VoltAgent/voltagent@72a46c76b450:packages/core/src/observability/processors/lazy-remote-export-processor.ts#L126-L150 (exports only once a global VoltOps client exists; OTLP URL). A grep for `gen_ai` over `packages/core/src` observability and agent telemetry found only `service.*` semconv imports (in the 22:15:46Z–22:19:24Z window).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** separate `langfuse-exporter` and `vercel-ai-exporter` packages may map to other schemes (not read).
**Implication for the spec:** a private attribute vocabulary makes traces portable only to the vendor's console. T1 should emit `gen_ai.*` at the pinned semconv revision, carry framework-specific fields under a namespaced prefix, and record the semconv revision in the run record (REQ-POS-113).
**Outline delta:** EXTENDS landscape §2 row "VoltAgent" ("local-first traces"): local-first means an in-memory span buffer plus a hosted console.

### F28 — VoltAgent live evals write scores onto the source trace with random sampling; offline experiments use pass criteria and report to VoltOps eval runs

**Claim:** Live scorers run after an agent operation and record each result as span attributes on the source trace (`eval.trace.id`, `eval.source.span_id`, scorer id and status, and sampling rate and strategy). `ratio` sampling uses `Math.random()`, so it is not reproducible per trace. `@voltagent/evals` runs datasets through a runner with pass criteria `meanScore { min }` or `passRate { min }`. If a VoltOps client is present, it creates and appends to eval runs at VoltOps endpoints (`/evals/runs`, `/evals/runs/:id/results`, `/complete`, `/fail`), so the experiment record lives in VoltOps.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/eval.ts#L140-L150 (score span attributes). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/eval.ts#L355-L375 (root-span eval attributes and the `eval.scorers.scheduled` event). VoltAgent/voltagent@72a46c76b450:packages/core/src/eval/runtime/runtime.ts#L255-L276 (`Math.random() < rate`). VoltAgent/voltagent@72a46c76b450:packages/evals/src/experiment/types.ts#L112-L129 (`MeanScoreCriteria`, `PassRateCriteria`). VoltAgent/voltagent@72a46c76b450:packages/core/src/voltops/client.ts#L343-L370 (`createEvalRun`, `appendEvalRunResults`, `completeEvalRun` endpoints).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** none found. No statistics beyond mean and pass rate were seen in `experiment/` (grep for `p-value|confidence|stddev|variance|bootstrap` returned only `passCriteria`/`meanScore` lines, in the 22:15:46Z–22:19:24Z window).
**Implication for the spec:** VoltAgent comes closer than Mastra to one identity for live evals: the score lives on the trace it judges. Its offline experiments, however, are records in a closed service. Heniochos should keep live and offline scores in one ledger keyed by the judged run and step. It should use deterministic, trace-keyed sampling (Mastra's approach, F12), not random sampling (REQ-POS-110).
**Outline delta:** EXTENDS landscape §4 (VoltAgent evals: live scoring plus a hosted experiment record).

### F29 — VoltAgent supervisors fan out in parallel over a shared conversation and pass the parent's step budget unchanged

**Claim:** A supervisor gets a `delegate_task` tool taking `task`, `targetAgents[]` and `context`. `handoffToMultiple` runs the hand-offs in parallel with `Promise.all` and uses the same `conversationId` for all of them "to maintain context", minting a new one only when none exists. The parent's `maxSteps` is passed to each sub-agent, and the parent tool span is threaded through for span hierarchy.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/subagent/index.ts#L758-L787 (`createDelegateTool`; schema). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/subagent/index.ts#L734-L750 (same `conversationId` for all hand-offs; `Promise.all`). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/subagent/index.ts#L836-L858 (`parentAgentId`, `conversationId`, `parentHistoryEntryId`, `maxSteps` "from parent to subagents", `parentSpan`).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** `supervisorConfig.fullStreamEventForwarding` limits which sub-agent stream events reach the parent (L627-L659, grep only). This is UI filtering, not context isolation.
**Implication for the spec:** this is the contrast case to Mastra (F17). Sharing the conversation lets sub-agent turns enter the supervisor's memory context, and passing the full budget to each of N parallel children multiplies spend by N. W1 should default to isolated context and a split or capped budget whose total is bounded by the parent's remaining budget (REQ-POS-115).
**Outline delta:** EXTENDS landscape §2 row "VoltAgent" ("supervisors").

### F30 — VoltAgent speaks MCP, A2A and AG-UI through SDKs that lag the A2 standards pins, and loads Agent Skills by `SKILL.md` glob

**Claim:** The lockfile resolves `@modelcontextprotocol/sdk` to 1.30.0 (core and `mcp-server`), `@a2a-js/sdk` to 0.2.5 (`a2a-server`) and `@ag-ui/core` to 0.0.37–0.0.42 (`ag-ui`, alongside `@copilotkit/runtime` ^1.50.0). The A2 pins are A2A v1.0.1 and AG-UI 1.0. Agent hooks expose 13 callbacks (`onStart`, `onEnd`, `onHandoff`, `onHandoffComplete`, `onToolStart`, `onToolEnd`, `onToolError`, `onPrepareMessages`, `onPrepareModelMessages`, `onError`, `onStepFinish`, `onRetry`, `onFallback`). Workspace skills are discovered with the glob `**/SKILL.md`.
**Status:** PARTIALLY VERIFIED (versions verified; the MCP revision the 1.30.0 SDK negotiates was not determined)
**Evidence class:** inspected-code
**Evidence:** VoltAgent/voltagent@72a46c76b450:packages/a2a-server/package.json#L6-L6 (`"@a2a-js/sdk": "^0.2.5"`). VoltAgent/voltagent@72a46c76b450:packages/core/package.json#L25-L25 (`"@modelcontextprotocol/sdk": "^1.30.0"`). VoltAgent/voltagent@72a46c76b450:pnpm-lock.yaml#L4598-L4598 (`/@a2a-js/sdk@0.2.5`). VoltAgent/voltagent@72a46c76b450:pnpm-lock.yaml#L4641-L4655 (`/@ag-ui/core@0.0.37`, `0.0.41`, `0.0.42`). VoltAgent/voltagent@72a46c76b450:pnpm-lock.yaml#L12248-L12248 (`/@modelcontextprotocol/sdk@1.30.0`). VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/hooks/index.ts#L214-L230 (`AgentHooks`). VoltAgent/voltagent@72a46c76b450:packages/core/src/workspace/skills/index.ts#L39-L39 (`DEFAULT_SKILL_GLOB = "**/SKILL.md"`).
**Retrieved:** 2026-10-20T22:19:24Z (end of read window 22:15:46Z–22:19:24Z, progress.md heartbeats)
**Counter-evidence:** semver ranges (`^0.2.5`, `>=0.0.37`) allow newer installs downstream. The lockfile shows what VoltAgent tests against, not what a user resolves.
**Implication for the spec:** protocol support in incumbents trails the standards by one or more revisions. Heniochos adapters must declare the revision they negotiate and their fallbacks (CONVENTIONS §10), and interop tests against VoltAgent should expect A2A 0.2-era and pre-1.0 AG-UI peers (REQ-POS-105).
**Outline delta:** EXTENDS A2 standards pins (observed version lag in a TS incumbent).

## 4. Gap list vs Heniochos pillars

Pillar letters follow landscape §2 (H harness, O orchestration, D durability, S sandbox, T tracing, E evals and experiments, M hosting foreign harnesses), plus harness optimisation and one data model (H8/T1). "Gap" means what Heniochos would add over the incumbent, not a defect in the incumbent.

| Pillar | Mastra at pin | VoltAgent at pin | Gap Heniochos targets | Findings |
|---|---|---|---|---|
| H — harness kernel | Workflow-based loop; step, time and goal-run budgets; validate → repair ladder; observational memory | AI SDK loop; step budget; one coercion repair; opt-in summarisation | Token and cost budgets enforced in the loop; typed exits; repairs as logged, profiled transforms; compaction as ledger events | F2–F5, F21–F23 |
| Coding-agent product | Mastra Code (TUI, Factory) | none | Reference agent on the same parts (U2), not a separate product stack | F19 |
| O — orchestration | Workflows (default, evented, Inngest); sub-agents as tools with isolated threads; networks | Workflow chains; supervisors with shared conversation and parallel fan-out | Subagents as separate ledger runs with split budgets (W1); workflows on the same ledger (W2) | F9, F17, F25, F29 |
| D — durability | Snapshot per step; fenced ownership; recovery redoes tools; loop snapshots deleted at completion | Snapshot per execution; restart; time-travel replay with lineage | Append-only ledger as truth; effect intents before side effects; idempotency and replay safety per tool; records never garbage-collected before eval (R1, R3) | F9, F10, F25 |
| S — sandbox | seatbelt/bwrap wrappers, default `none`; network denied when on; approvals as suspends; FGA is EE | `sandbox-exec`/bwrap, default `none`; read-all filesystem when on; env not inherited; client-round-trip approvals | Default-on OS isolation with deny-read outside the workspace; durable approvals; policy engine in OSS (S1, S3, S7) | F1, F7, F8, F23, F24 |
| T — tracing | OTel GenAI (incubating) export with cache tokens; separate span store; 10 vendor exporters | OTel with private attribute names; in-memory store + WebSocket + OTLP to VoltOps | `gen_ai.*` at the pinned semconv revision, derived from the ledger; cost as a priced, versioned field (T1) | F14, F27 |
| E — evals and experiments | Scorers, trace-keyed sampling, not-scorable, datasets with versions and tool mocks, experiments with labels, mean-delta comparison | Live scores on the source trace (random sampling); offline runner with pass criteria; experiment records in VoltOps | Factorial designs, matched budgets, replicates and statistics, reproducible bundles, harness as a factor (E2, E4) | F12, F13, F28 |
| Harness optimisation | Trace "learning" UI is EE | none in repo | Governed promotion with provenance (I1–I3) | F15 |
| M — hosting foreign harnesses | ACP, Claude Agent SDK, Cursor SDK and OpenAI Agents adapters, in process, first-option permission default | none (A2A server and AG-UI only) | Participant ABI under the same sandbox, policy and ledger; comparability annotations (H1, H3) | F18, F19 |
| One data model (H8/T1) | Separate tables; soft correlation ids; no shared envelope | Live scores share the trace id; experiment records are off-box | One envelope across run, step, effect, span, score and experiment cell | F11, F28 |

## 5. Steal / avoid / integrate (mapped to Heniochos parts)

Parts are named by owning unit (meta-plan §5).

**Steal (re-derive the idea; copy no code from `ee/` or ELv2 paths):**
1. **K1:** delegated budgets "can shrink, never grow", applied to every budget dimension (F3).
2. **K3:** the validate → repair ladder, with each repair a named transform counted per model (F5). Three-mode MCP revision selection: strict, probe, legacy (F6).
3. **K2:** compaction generations, with a new record per reflection and old ones retired but kept; compaction parameters recorded on the run (F4, F22).
4. **R1/R3:** fenced ownership with a monotonically increasing generation and owner id for single-writer resume (F9). Replay into a new run id with `replayedFrom`/`replayFromStep` lineage (F25).
5. **S3/S7:** approval as a durable suspension with a resume schema (F8). Deny wherever approval cannot be asked (F23).
6. **S4:** child processes do not inherit the host environment by default (F24).
7. **E1:** trace-keyed deterministic sampling; a typed not-scorable outcome; scores attached to the judged trace (F12, F28).
8. **E2/E4:** the grouping vocabulary (`experimentSetId`, `comparisonId`, `variantId`, `trialIndex`), with Heniochos validating it; runner attestation; output-only tool mocks with forced sequential tool execution for determinism (F13).
9. **E5/U3:** trace → dataset item capture with expected trajectory and tool mocks (F15).
10. **H2:** header-negotiated protocol revision with a typed refusal, as for A2A (F18).

**Avoid:**
1. **S1:** OS isolation off by default (both projects). Read-all filesystem when isolation is on (VoltAgent) (F7, F24).
2. **R1/R3:** a snapshot as the source of truth; deleting the durable record at completion; redo-without-intent recovery (F9, F10).
3. **T1/E1:** separate stores per signal joined by nullable ids (F11); private trace attribute names (F27); random sampling (F28).
4. **W1:** shared conversation across parallel sub-agents, and passing the full parent budget to each child (F29).
5. **H1:** defaulting a hosted participant's permission request to its first option (F18).
6. **L3/U1:** directory-scoped dual licensing inside one npm package, and manifests without a `license` field (F1, M10).
7. **E2:** two-arm mean-delta "regression" checks presented as experiments (F13).

**Integrate:**
1. **T1:** export OTel GenAI spans that Mastra's and VoltAgent's ecosystems, and their vendor exporters, can consume. Do not build vendor exporters (F14).
2. **K3/H2:** interoperate over MCP, A2A and ACP with both projects as peers. Expect Mastra on MCP 2026-07-28 and A2A 0.3/1.0, and VoltAgent on A2A 0.2-era and pre-1.0 AG-UI SDKs (F6, F18, F30).
3. **H1:** treat a Mastra agent or a VoltAgent agent as a hosted participant behind the participant ABI (A2A or HTTP), not as a library dependency of the kernel (OL-061 stance below).

## 6. Overlap stance (OL-002, OL-037, OL-061)

| Project | Overlap pillars (at pin) | Stance | Rationale |
|---|---|---|---|
| Mastra | H, O, D, T, E, plus partial M and a coding-agent product (F19) | **Compete** on the platform. **Integrate** at protocol and export edges. **Never depend** on `ee/` | It is the closest TS incumbent and ships monthly (its own satellite tags at the pin). The defensible difference is not feature coverage, which it largely has. It is (a) one data model (F11), (b) default-on enforcement (F7, F8), (c) durable effects (F10), (d) experiment design (F13), and (e) governed hosting (F19), all under an OSI licence (F1). |
| VoltAgent | H, O, T, and E through a hosted service | **Ignore** as a dependency. **Integrate** as a protocol peer. **Compete** only incidentally | It is smaller and MIT, and its measurement plane is off-box in VoltOps (F20, F28). Its ideas worth taking are few and specific: replay lineage, env non-inheritance and fail-closed approvals. |

**OL-037 (H8 as a defensible position):** supported, with a narrower claim. Mastra has every component of the closed loop and even the trace → dataset step, but on separate records (F11, F15). The defensible position is therefore "one data model across those components, open and enforced", not "a closed loop exists". Spec text should say so, so the claim cannot be falsified by pointing at Mastra Studio.

**OL-002 (overlap with orchestration/app frameworks):** P1 discharges the Mastra and VoltAgent rows only. The other frameworks named in OL-002 belong to other P units.

## 7. Discovered projects (OL-013, for P12)

Metadata from measurements M9 (2026-10-20T21:47:40Z) and M11 (re-probe 2026-10-20T22:21:37Z). Self-descriptions are `vendor-claim`.

| Repo @ HEAD at probe | Reported licence | Role (source) | Suggested owner |
|---|---|---|---|
| inngest/inngest-js@0039df55fd8753044bed5cc4429e63ed4e3a694f (M11; was 967d6564… at M9) | GPL-3.0 (forge); npm `inngest` 4.25.0 declares Apache-2.0 (M9) | Durable workflow engine SDK; Mastra ships `@mastra/inngest` as a workflow-engine adapter (mastra-ai/mastra@bb9afad45846:workflows/inngest/package.json#L49-L49) | R6 (durable-engine adapters); L3 for the licence mismatch |
| vercel/resumable-stream@770cdeb4b6e4b3838b294b0565591f3d75930897 | MIT (forge); npm 2.2.13 declares ISC (M9) | Stream resumption for web streams; the base of VoltAgent resumable streaming (F26) | U4 |
| laverdet/isolated-vm@6f9fa6cf22dbe55f56d1a788b4e82065542ac50f | ISC | Isolated JS environments for Node; used by Mastra `code-mode/isolated-vm` (M11) | S1 / K3 (code-mode, C1) |
| apple/container@ca4884f8f3a13b62c90ea2fb3834f214d61fb91c | Apache-2.0 | Linux containers in lightweight VMs on macOS; a Mastra workspace provider (M11) | S2 |
| Arize-ai/openinference@ca3ed46053701c1af48d857864523915ce6bf637 | Apache-2.0 | OTel instrumentation for AI observability; Mastra Arize exporter dependency (M11) | T1 |
| NangoHQ/integration-templates@40b2e8c6531c4f034da02cc2fb24905b9c751f7d | NOASSERTION (forge); ELv2 per Mastra NOTICE (F1) | Integration action templates; the source of Mastra's ELv2 provider code | L3 (licence screen only); no technical owner |
| Mastra `workspaces/*` providers (agentfs, archil, mesa, sprites, files-sdk, …) | not probed | Sandbox and filesystem providers Mastra integrates (M11 listing) | S2 (screen) |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How each standard vertical slice is implemented, and what that implies for Heniochos parts | §2.3 and §3.2 slice tables; F2–F19 and F21–F30; §5 | answered. Five slices are `partial` with timebox notes: Mastra context, extension and multi-agent; VoltAgent extension |
| 2 | Mastra package layering (core, memory, evals, observability, workflows, server, deployer) and the Apache-2.0 / `ee/` boundary | §2.2 diagram; F1; `P1_artifacts/licence-boundary-map.md`; measurements M1–M3, M10 | answered |
| 3 | Workflow suspend/resume and persistence; one run record or several across agent, workflow, trace and eval | F8–F11; §2.5 (explicit statement and ER diagram) | answered. **Several records, no shared identity** |
| 4 | What scorers, datasets, experiments, live scoring and Studio provide, and what is missing for factorial experiments with matched budgets | F12, F13, F15; §2.6 table | answered (Studio by static read only, not run) |
| 5 | What VoltAgent adds or does differently (VoltOps, resumable streaming, supervisors) | F20, F26, F29 (plus F21–F25, F27, F28, F30); §6 | answered. VoltOps internals INACCESSIBLE (closed) |

## What I did not examine

- **The crashed worker's unpersisted Mastra slice findings.** Nothing from them is cited. Every Mastra claim was re-read at the pin by this worker. Disposition: superseded.
- **Mastra `workflows/evented/` engine, `workflows/inngest` internals and the scheduler.** Disposition: deferred to R6 and W2.
- **Mastra message-list prompt assembly order and provider cache-breakpoint handling; `token-cost-control` and `token-limiter` thresholds.** Disposition: deferred to K2 (observation obligation proposed below).
- **Mastra `mastracode` plugin loader, `editor`, deployer bundling, `background-tasks/`, `signals`, `agent-controller`, `harness/`, and remote `workspaces/*` providers.** Disposition: deferred to S6 and U5 (plugins), W1 (background tasks) and S2 (providers).
- **Mastra EE code beyond entry points, and the EE "Production Use" definition beyond ee/LICENSE L1-L13.** Disposition: out of scope (reading only; L3 owns interpretation).
- **Whether Mastra exporters lift `metadata.experimentId` into the span `experimentId` column.** Disposition: deferred to T1.
- **The OTel attribute-by-attribute comparison of `@opentelemetry/semantic-conventions` 1.43 incubating against the A2 semconv-genai pin.** Disposition: deferred to T1.
- **VoltAgent `middleware.ts`, guardrails, triggers, actions, `planagent/`, `suspend-controller.ts`, `workflow/internal/`, and the `langfuse`/`vercel-ai` exporters.** Disposition: deferred to K1 (middleware), S5 (guardrails), R5 (triggers) and T1 (exporters).
- **The MCP revision negotiated by `@modelcontextprotocol/sdk` 1.30.0 (VoltAgent).** Disposition: observation obligation (proposed).
- **VoltOps Console: licence, self-host terms and data model.** Closed and not in the repo. Disposition: INACCESSIBLE; docs-only screen if P12 wants it.
- **Builds, tests and runs of either project.** Static reading only. Disposition: out of scope for P1. Any behavioural claim needing execution goes to the owning design unit's spike.
- **Mastra Cloud and any hosted statistics.** Disposition: out of scope (closed).

## Open questions

1. Does `@modelcontextprotocol/sdk` 1.30.0, as used by VoltAgent, negotiate MCP 2026-07-28 or only earlier revisions? **K3** (proposed observation obligation).
2. In ACP v1, is there a defined order for `RequestPermissionRequest.options`, so that "first option" has a predictable meaning? **H2**.
3. Does using Mastra's OSS packages next to `@mastra/core`'s bundled `./auth/ee` code create any obligation for a Heniochos adapter that only speaks protocols to Mastra? **L3**. No operator decision is needed now, because Heniochos copies nothing (REQ-POS-100).
4. Should landscape §1 finding 4 and the §4 matrix row "Mastra" be amended (coding-agent product ◐; host foreign harnesses ◐; OS sandbox opt-in)? **Coordinator** (landscape edit mode), from F7 and F19.
5. Can one append-only envelope (REQ-POS-109) serve span-query and experiment-analytics workloads without the separate physical stores Mastra uses? **R1/R2** (T1 counter-evidence).

No operator decision is required to close P1. No §Q row is proposed.

## Spec requirements emitted

- REQ-POS-100 — No Heniochos artefact copies or derives from non-OSI-licensed incumbent code (Mastra `ee/` directories, Mastra `packages/connect/src/providers/`, VoltOps). Interop uses documented wire formats only · engineered · C0 · F1, F20
- REQ-POS-101 — Every published Heniochos package declares exactly one licence in its manifest. No directory-scoped dual licensing inside a package; any non-OSI component ships as a separately named package · fixture-verified (manifest lint) · C0 · F1
- REQ-POS-102 — The kernel loop enforces step, token, cost and wall-clock budgets. A delegated budget may shrink but never grow, and parallel children draw from the parent's remaining budget · fixture-verified · C0 · F3, F21, F29
- REQ-POS-103 — Each compaction emits a ledger event recording the strategy, trigger, thresholds, model, the input range compacted and the output. The strategy's model is named in the profile · fixture-verified · C0 · F4, F22
- REQ-POS-104 — Tool-input repairs are named transforms, logged per call with the model id, and countable per profile · fixture-verified · C0 · F5
- REQ-POS-105 — Each protocol adapter (MCP, A2A, ACP, AG-UI) records the negotiated revision in the ledger and refuses non-overlap with a typed error. Interop fixtures cover Mastra (MCP 2026-07-28; A2A 0.3 and 1.0) and VoltAgent (A2A `@a2a-js/sdk` 0.2.x; AG-UI 0.0.x) peers · fixture-verified · C1 · F6, F18, F30
- REQ-POS-106 — The local sandbox is on by default, with network denied, filesystem reads limited to the workspace plus a declared allow-list, and the host environment not inherited · live-executed · C0 · F7, F24
- REQ-POS-107 — The ledger is the source of truth and workflow or loop snapshots are projections. Resume takes a fenced single-writer claim (generation, owner). Replay or fork creates a new run id with `replayedFrom` and `replayFromStep` lineage · fixture-verified · C0 (fork C1) · F9, F25
- REQ-POS-108 — An effect intent is recorded before every side-effecting tool call. Tools declare replay safety. The durable run record is retained after completion under a retention policy, never deleted at the terminal state · fixture-verified · C0 · F10
- REQ-POS-109 — Runs, steps, effects, spans, scores and experiment cells share one envelope (run id, monotonic sequence, parent link). Traces, eval rows and experiment tables are derived projections · fixture-verified · C0 · F11
- REQ-POS-110 — Live and offline scores are ledger records keyed by the judged run and step. Live sampling is deterministic on the run or trace id and is itself recorded. Not-scorable is a typed outcome treated as missing data · fixture-verified · C0 · F12, F28
- REQ-POS-111 — The experiment engine models typed factors and levels, generates crossed designs with completeness checks, supports replicates and more than two arms, and reports interval estimates with multiple-comparison control · fixture-verified · C1 · F13
- REQ-POS-112 — Every experiment cell runs under a matched token, cost and wall-clock budget that the runner enforces and records, and is bound to a reproducible bundle pinning harness, model, profile, environment and price table · fixture-verified · C1 · F13
- REQ-POS-113 — Trace export emits OTel GenAI `gen_ai.*` attributes at the pinned semconv revision, including cache-token usage, with framework-specific fields under a namespaced prefix. Cost is derived from a versioned price table, and the semconv revision is recorded in the run · fixture-verified · C1 · F14, F27
- REQ-POS-114 — Extensions (skills, plugins, processors) are installed with a content hash, a provenance or signature check and an explicit trust decision. Untrusted extension code runs outside the host process · fixture-verified · C1 · F16
- REQ-POS-115 — A subagent is a separate ledger run linked to its parent. It gets an isolated context by default and inherits the trace parent and a capped share of the parent's remaining budget · fixture-verified · C1 · F17, F29
- REQ-POS-116 — Permission requests from hosted participants go to Heniochos's policy engine and fail closed. No adapter auto-selects an offered option · fixture-verified · C1 · F18
- REQ-POS-117 — Hosted participants run under the same sandbox, policy and ledger as native agents. Each participant run carries comparability annotations, and harness identity is usable as an experiment factor · live-executed · C1 · F19
- REQ-POS-118 — Approvals are durable ledger suspensions that record decision, approver and scope. Any call site that cannot obtain approval denies · fixture-verified · C0 · F8, F23
- REQ-POS-119 — Clients reattach to in-flight runs by run id and ledger sequence cursor, with no separate stream cache required · fixture-verified · C1 · F26
- REQ-POS-120 — Spec positioning states the H8 claim as "one open, enforced data model across run, trace, score, dataset and experiment", not "a closed loop exists", because the closest TS incumbent ships the loop on separate records · public · C0 · F11, F15, F19

## Proposed register entries

**sources.csv**
```
SRC-P1-001,https://github.com/mastra-ai/mastra,Mastra monorepo (code audit),Kepler Software Inc. (Mastra),2026-10-20T22:04:57Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,"A2 PIN-001; pre-release 1.79.0-alpha.10 (shipped-behaviour checks at @mastra/core@1.78.0 in P1 measurements M5); static read only; ee/ read for boundary only"
SRC-P1-002,https://github.com/VoltAgent/voltagent,VoltAgent monorepo (code audit),VoltAgent Inc.,2026-10-20T22:19:24Z,VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70,inspected-code,"A2 PIN-002; pin equals @voltagent/core@2.11.0; static read only; VoltOps not in repo"
SRC-P1-003,https://mastra.ai/docs/license,Mastra License page,Mastra,2026-10-20T22:05:09Z,page undated,official-docs,Restates LICENSE.md; production-use terms in ee/LICENSE
SRC-P1-004,https://voltagent.dev/docs/overview/,VoltAgent docs Overview (v2.0.x),VoltAgent Inc.,2026-10-20T22:05:09Z,docs v2.0.x,vendor-claim,Marketing-level overview; VoltOps described not specified
SRC-P1-005,docs/research/P1_artifacts/measurements.md,P1 local measurements M1-M11,P1 workers,2026-10-20T22:21:37Z,M1-M9 crashed worker (re-checked where cited); M10-M11 recovery,local-measurement,M2-M8 lack per-command stamps; M2 counted lines not manifests (corrected by M10)
```

**findings.csv**
```
FND-P1-001,P1,major,"Mastra trace, eval and workflow records do not share identity: separate tables joined by nullable correlation ids; loop snapshots deleted at completion",open,"Confirms H8/T1 is still unclaimed by the closest TS incumbent (F10, F11)","R1/R2 envelope design; REQ-POS-109","docs/research/P1_mastra_voltagent.md#F11"
FND-P1-002,P1,major,"Landscape §1 finding 4 and §4 matrix are stale for Mastra: Mastra Code (coding agent) and ACP/Claude/Cursor/OpenAI harness adapters ship; seatbelt/bwrap ship opt-in",open,"Positioning on T4 and S must rest on governance and defaults, not availability (F7, F19)","landscape §1/§4 addendum; X4 positioning; REQ-POS-117, REQ-POS-120","docs/research/P1_mastra_voltagent.md#F19"
FND-P1-003,P1,major,"Neither incumbent has factorial experiments, matched budgets or inferential statistics; Mastra compares mean deltas against threshold 0",open,"E2 is a real differentiator (F13, F28)","E2 design; REQ-POS-111, REQ-POS-112","docs/research/P1_mastra_voltagent.md#F13"
FND-P1-004,P1,major,"Both incumbents default local sandbox isolation to none; VoltAgent's enabled profile reads all of /",open,"T2 default-on is differentiating (F7, F24)","S1 design; REQ-POS-106","docs/research/P1_mastra_voltagent.md#F24"
FND-P1-005,P1,minor,"Mastra durable recovery re-runs in-flight tools (no effect intent); VoltAgent has replay-with-lineage over snapshots",open,"R3 effect model needed; adopt lineage naming (F10, F25)","R3 design; REQ-POS-107, REQ-POS-108","docs/research/P1_mastra_voltagent.md#F10"
FND-P1-006,P1,minor,"Mastra @mastra/core (Apache-2.0 manifest) ships ee/ subpaths; 12 publishable Mastra packages lack a license field; @mastra/connect carries ELv2 code",open,"Licence boundary is per directory; copy nothing (F1, M10)","L3 allowlist; REQ-POS-100, REQ-POS-101","docs/research/P1_artifacts/licence-boundary-map.md"
FND-P1-007,P1,minor,"@mastra/acp defaults hosted-agent permission requests to the first option",open,"Hosted participants must fail closed (F18)","H1/H2 design; REQ-POS-116","docs/research/P1_mastra_voltagent.md#F18"
FND-P1-008,P1,minor,"VoltAgent resumable streaming resumes a client's view of an in-flight SSE response only; not run durability",open,"Corrects landscape VoltAgent row reading (F26)","U4; REQ-POS-119","docs/research/P1_mastra_voltagent.md#F26"
FND-P1-009,P1,minor,"VoltAgent protocol SDKs lag A2 pins (A2A @a2a-js/sdk 0.2.5; AG-UI core 0.0.37-0.0.42); traces use non-gen_ai attribute names",open,"Interop fixtures and export conventions (F27, F30)","H2, T1; REQ-POS-105, REQ-POS-113","docs/research/P1_mastra_voltagent.md#F30"
```

**observation-obligations.csv** (the coordinator assigns final OBS ids)
```
OBS-P1-a,"Which MCP protocol revision(s) does @modelcontextprotocol/sdk 1.30.0 (VoltAgent's lockfile) negotiate, and does it accept 2026-07-28?",K3,When K3 starts,"Read of the SDK's published LATEST/SUPPORTED protocol version constants at npm:@modelcontextprotocol/sdk@1.30.0 with digest",REQ-POS-105 fixture list,docs/research/K3_*.md,open
OBS-P1-b,"Have Mastra or VoltAgent shipped a release since the P1 pins that changes the audited slices (identity, sandbox defaults, experiments, hosted harnesses)?",X5,After wave 3 and before O1,"delta-check over PIN-001/PIN-002 with dispositions per audited finding",Positioning claims REQ-POS-117 and REQ-POS-120,docs/research/X5_risks_landscape_delta.md,open
OBS-P1-c,"How does Mastra order prompt assembly and place provider cache breakpoints (message-list, processors)?",K2,When K2 starts,"Code read at PIN-001 of agent/message-list and processor ordering, cited per CONVENTIONS §8.2",K2 assembly-order design,docs/research/K2_*.md,open
```

**resource-log.csv**
```
P1,elapsed_minutes,16,,estimate,"Crashed P1 dispatch 4fa53d46: 21:36:11Z start to last artifact write 21:52:02Z per progress.md and the licence-map header; crash time unknown; findings not persisted",2026-10-20T22:26:45Z
P1,elapsed_minutes,23,,actual,"P1 recovery worker wall clock from 2026-10-20T22:04:07Z to note completion at 2026-10-20T22:26:45Z (progress.md); excludes the pre-return sweeps",2026-10-20T22:26:45Z
P1,inference_usd,,USD,not-measured,"P1 dispatch and recovery sessions; no paid API calls; host inference not metered; blank is unknown never zero",2026-10-20T22:26:45Z
```
