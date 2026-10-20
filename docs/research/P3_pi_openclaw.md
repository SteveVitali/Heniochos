# P3 — Audit pi and OpenClaw (embeddable TS loop and gateway)

**Stream:** P · **Kind:** research
**Researched:** 2026-10-20
**Author:** P3 worker (wave 1)
**Ledger rows covered:** P3
**Allocated REQ range:** REQ-POS-300 … REQ-POS-399
**Pins:**
- `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005, `code-audit`; clone `~/heniochos-audits/earendil-works__pi`). `git describe` gives `v1.3.0-59-g22dc6c26`. The latest release, v1.3.0 (`71023aec1546`), is 59 commits behind the pin. `git diff --stat v1.3.0 HEAD` shows no change to `packages/agent/src`, `packages/mcp/src`, `session-manager.ts` or `agent-session.ts`, so those slices are shipped as pinned. `packages/durable` did change after v1.3.0; the affected claims say so (F9).
- `earendil-works/pi@588915ec71714688cee8b7153339e8bdebb3e82e` (A2 PIN-095, `baseline-2026-08`; the commit object was fetched into the same clone). It is used for refresh deltas only.
- `openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51` (A2 PIN-006, `code-audit`; clone `~/heniochos-audits/openclaw__openclaw`). The latest release, v2026.10.5 (`9171d0a42773`, commit date 2026-10-18), sits on a release branch and is not an ancestor of the pin (`git merge-base --is-ancestor` fails). Every OpenClaw constant this note relies on was re-read at the tag with `git show v2026.10.5:<path>` and matches the pin: sandbox defaults, the 48 h run timeout, audit retention, protocol version and subagent limits.
- `SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5` (A2 PIN-047; clone `~/heniochos-audits/SteveVitali__coding-agent-harness-study`). This is the 2026-08 pi dossier, cited at its public pin.
- `can1357/oh-my-pi@d24971e3fc35fbe69f451c6a8a20cfe7f540a66f` (A2 PIN-080, `discovery-lead`; not cloned). Only its README and `package.json` were read at the pin, through `gh api …/contents/…?ref=<sha>`.
- Web pages fetched: `https://docs.openclaw.ai/pi` and `https://docs.openclaw.ai/gateway/protocol/` (stamps in §0).
- Standards rows used: MCP `2026-07-28` and ACP v1 (`docs/research/A2_artifacts/standards-pins.csv`).
- Package versions are read from manifests at the pins. No registry tarball was fetched, so no `dist.shasum` is recorded. They are: pi packages `1.3.0`, OpenClaw's `@earendil-works/pi-tui` `1.1.0`, `@modelcontextprotocol/sdk` `1.32.1`, `@agentclientprotocol/sdk` `1.8.0`, `acpx` `0.19.4`, `@opentelemetry/semantic-conventions` `1.43.0`, and `@anthropic-ai/sandbox-runtime` `0.0.26` (pi example).

**Confidence overall:** medium-high. All nine pi slices were examined statically at the pin. For OpenClaw, five slices were examined and four are partial(timebox). Every finding cites lines this worker read. Nothing was built or run. Confidence is lower in three places:
- pi-durable, which is labelled experimental: its README and specification were read in depth, but only two of its source files.
- OpenClaw's 13k-file `src/`, of which only targeted files were read.
- Runtime behaviour, which only a spike would show.

## 0. Scope and method

- **Unit.** The note covers three things:
  - a pi dossier with refresh deltas against the 2026-08 study (§2);
  - an OpenClaw dossier: embedding of pi, harness registry, Gateway WS protocol, device nodes, multi-agent routing and audit ledger RPCs (§3);
  - an embedding-pattern analysis (§4), then the steal / avoid / integrate list mapped to A3 parts (§5).
- **Method.** Static reading only: no build, test run, install or paid call. No subagent fan-out was used. Clones were verified with `bash docs/planning/tools/clone-pins.sh --unit P3`.
- **Read windows (Q-30).** Pinned reads of pi ran from 2026-10-20T23:21:11Z to 2026-10-20T23:31:34Z, and pinned reads of OpenClaw from 2026-10-20T23:21:44Z to 2026-10-20T23:31:34Z (WIP heartbeats). Single-point web stamps:
  - `https://docs.openclaw.ai/pi`: 2026-10-20T23:21:39Z. The page is titled "Agent runtime architecture" and mirrors the in-repo `docs/agent-runtime-architecture.md`.
  - `https://docs.openclaw.ai/gateway/protocol/`: 2026-10-20T23:26:25Z. It is an index page, `doc-schema-version: 1`, that points to the in-repo `docs/gateway/protocol/*.md`.
  - Forge metadata for discovery: 2026-10-20T23:30:19Z–23:30:31Z.
- **Precedence.** Code outranks in-repo docs, and in-repo docs outrank the website (CONVENTIONS §8.2). Website pages are cited only where they matched the in-repo text.
- **Licence boundary.** Both repositories are MIT (manifest; `LICENSE` at the OpenClaw pin reads "MIT License / Copyright (c) 2026 OpenClaw Foundation"). OpenClaw's `THIRD_PARTY_NOTICES.md` records that portions were adapted from pi under MIT (F17). No `ee/` or source-available tree was found.
- **Premise correction.** The brief asks how OpenClaw *embeds* pi. At the pin it does not: it internalized ("forked") the pi runtime in release 2026.5.22 and keeps only `@earendil-works/pi-tui` (F17). This note answers the question as asked, covering how OpenClaw embedded pi, why it stopped and what replaced it, and records the correction against landscape §2 (rows *pi* and *OpenClaw*).

## 1. Answers in brief

1. **Vertical slices.** All nine slices were examined for pi; four OpenClaw slices are partial(timebox) (§2.2, §3.2).
   - *pi's strongest inputs for Heniochos:* the injectable loop seams with typed decisions (F2); transcript-resident prompt and tool declarations (F2); the truncated-response guard (F3); the nested-call pipeline (F4); and, in the experimental pi-durable, the effect sandwich with a two-key replay rule, idempotent submissions and crash-loop parking (F9).
   - *pi's weak points:* no permission system, no sandbox and no budgets by design (F3, F7); emit-then-persist CLI sessions (F8); a hand-rolled MCP client one revision behind the standards pin (F10).
   - *OpenClaw's strongest inputs:* the capability-declaring harness registry (F20); per-surface runtime ownership (F21); the Gateway handshake and node claim model (F22, F24); typed uncertain outcomes (F23); a metadata-only audit view (F25); OTel GenAI semconv (F30); a prefix-stability invariant (F31).
   - *OpenClaw's weak points:* sandbox off by default and host exec `full` (F27); no token or cost ceiling (F28); trusted in-process plugins (F27).
2. **pi-agent-core seams and the 2026-08 delta.** Hand-rolled harnesses get `StreamFn` (required, no linked provider), `convertToLlm`, `transformContext`, `prepareRequest`, `finishTurn` (typed `end`/`continue`), `prepareNextTurn`, steering and follow-up queues, `before`/`afterToolCall` and `runToolCall` (F2, F4). Extensions, packages and tree sessions live in `pi-coding-agent` and are unchanged in substance (F8, F13). The deltas since the study:
   - agent-core shrank to the loop (1.0.0, F1);
   - `shouldStopAfterTurn` became `finishTurn` and `prepareRequest` (F2);
   - durability moved to the new experimental `pi-durable`, with `pi-env` and `chord` (F9);
   - the CBOR server stack was removed (F14);
   - pi now ships MCP (F10), code mode (F11), telemetry (F12) and evals (F16).

   §2.3 has 14 dispositioned deltas.
3. **OpenClaw.** OpenClaw *did* embed pi's SDK packages until 2026.5.22 and then internalized them into a private `@openclaw/agent-core` fork. It now keeps only `pi-tui` (F17), and the brief's premise is corrected.
   - *Harness registry:* `AgentHarnessV2` plugins declare capabilities. Selection runs model → provider → `auto` → built-in, explicit runtimes refuse rather than fall back, and failures are not replayed across runtimes (F20, F21).
   - *Gateway WS protocol:* v4 with min/max negotiation, an N-1 node window, a challenge-signed device identity, and operator, node and worker roles (F22).
   - *Device nodes and routing:* nodes are capability hosts whose declarations are claims (F24). Multi-agent routing is deterministic and most-specific-first, with isolated per-agent state and bounded sub-agents (F26).
   - *Audit ledger RPCs:* a metadata-only, 30-day, 100k-row, explicitly lossy activity view (F25).
4. **Lesson of "product on a published loop SDK".** Clean seams were not enough: both visible pi-based products forked (F17, F34), after release-note-visible tracking cost and a nested-retry hazard (F18), and they added host decision hooks the SDK lacked (F19). For a library of parts this means four obligations on every part (§4, F35, REQ-POS-325 to REQ-POS-327):
   - stable seams with dated deprecations;
   - policy neutrality (no double retry);
   - host-overridable decision seams;
   - a protocol boundary as a second adoption mode.

## 2. pi dossier

### 2.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `earendil-works/pi@22dc6c26f3c5` (requested as `badlogic/pi-mono`, which redirects; commit date 2026-10-20T19:47:52Z) |
| Self-description | "Pi is a minimal, extensible agent harness that you can make your own … Pi ships with powerful defaults but skips features like sub-agents and plan mode" (`earendil-works/pi@22dc6c26f3c5:README.md#L15-L21`, docs at pin). Line 21 still points to OpenClaw "for a real-world integration" (see F17) |
| Licence boundary | MIT throughout (`README.md` L198-L200; manifest) |
| Layout (packages at pin) | All at `1.3.0`, lockstep. `pi-agent-core` (loop only; deps `pi-ai`, `typebox`); `pi-ai` (providers, deps `pi-telemetry`); `pi-coding-agent` (CLI and SDK; deps `agent-core`, `ai`, `codemode`, `mcp`, `tui`); `pi-durable` (experimental durable harness; deps `chord`, `ai`, `codemode`, `telemetry`, but **not** `agent-core`); `pi-env` (remote execution environments for pi-durable); `chord` (hot-reloadable object host and RPC over JSON links); `pi-codemode` (QuickJS sandbox, no pi deps); `pi-mcp` (own MCP client, dep `cross-spawn` only); `pi-telemetry` (no deps); `pi-tui`; `pi-evals`. Command: `node -p` over each `packages/*/package.json` |
| Gone since the study pin | `packages/protocol`, `packages/client`, `packages/server`, `packages/storage/sqlite-node` (`git ls-tree 588915ec7171 packages/`), and `packages/agent/src/harness/` |
| Language and runtime | TypeScript on Node ≥ 22.19 ("erasable syntax only"); npm workspaces; Bun for standalone binaries |
| Latest release vs pin | v1.3.0 (2026-10-15), 59 commits behind; the slices that matter are unchanged (Pins) |
| Built or run | No. Static reading only |

### 2.2 Slice table

Minutes are wall-clock reading time per slice, rounded up to whole minutes. Pinned reading for both projects fits in the heartbeat window 23:21–23:31Z, so the column sums overstate it slightly; the unit total is in the resource log. The same applies to §3.2.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | A two-loop driver (steering inner loop, follow-up outer loop) with typed stop reasons, a length-truncation guard and new `prepareRequest`/`finishTurn` decision seams. No step, token or cost budget | `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L163-L183`, `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L264-L292`, `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L256-L280` | parallel tools; one-at-a-time queues | kernel, contracts · steal seams; avoid budget-less loop | 1 |
| context/compaction | examined | Transcript-resident system prompt and tool declarations with delta announcements. CLI compaction is unchanged (reserve 16,384, keep 20,000). `AGENTS.override.md` added | `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L323-L331`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L122-L129` | trigger `tokens > window − 16384` | context · steal transcript-resident declarations | 1 |
| tools/ACI | examined | TypeBox validation behind a `prepareArguments` shim, `outputSchema`/`structuredContent`, a `replay` policy field, and `runToolCall` for nested calls. 2,000 lines / 50 KB truncation; no default bash timeout | `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L466-L499`, `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L802-L819`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/truncate.ts#L11-L12` | parallel; any `sequential` tool serialises the batch | tools · steal nested-call pipeline and replay field | 1 |
| permissions/sandbox | examined | None built in, by design. Project trust gates resource loading, not actions. OS sandboxing ships as an *example* extension over `@anthropic-ai/sandbox-runtime` | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L1-L7`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/examples/extensions/sandbox/index.ts#L1-L30` | full user authority; `defaultProjectTrust: "ask"` | sandbox, authority · avoid defaults; integrate sandbox-runtime pattern | 1 |
| persistence/events | examined | CLI: JSONL v3 tree, `appendFileSync` with no fsync, persisted *after* events reach listeners. pi-durable (experimental): atomic commits, effect sandwich, replay policy, idempotent submissions, crash-loop parking | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1172-L1189`, `earendil-works/pi@22dc6c26f3c5:packages/durable/docs/spec.md#L2040-L2051`, `earendil-works/pi@22dc6c26f3c5:packages/durable/src/harness/tool.ts#L180-L198` | CLI `~/.pi/agent/sessions/`; durable `MemoryStorage`, SQLite WAL `synchronous=NORMAL` or JSONL | ledger, effects · steal pi-durable invariants; avoid CLI persistence ordering | 1 |
| extension surface | examined | In-process TypeScript extensions (jiti) with about 35 events, plus tool, provider, MCP-server and command registration. Packages come from npm or git with no signing; supply-chain hardening covers pi's *own* dependencies | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1590-L1600`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L21-L21`, `earendil-works/pi@22dc6c26f3c5:README.md#L168-L180` | project resources need trust | compose, trust, distribution · steal event list; avoid in-process trust | 1 |
| observability/eval hooks | examined | `pi-telemetry` is a vendor-neutral span/metric contract with no exporter and an adapter conformance suite. `pi.ai.*` names, not OTel GenAI semconv; content never recorded. `pi-evals` runs paired docs-lift arms in Docker | `earendil-works/pi@22dc6c26f3c5:packages/telemetry/README.md#L3-L15`, `earendil-works/pi@22dc6c26f3c5:packages/ai/src/telemetry.ts#L21-L60`, `earendil-works/pi@22dc6c26f3c5:packages/evals/README.md#L1-L12` | NOOP context | trace, evals · steal contract and conformance; add semconv adapter | 1 |
| multi-agent | examined | CLI: none (philosophy); an example extension spawns `pi --mode json` children. pi-durable: task-owned child conversations with bottom-up abort, background boundaries and replay-safe spawn. Nesting is unbounded by default | `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L634-L655`, `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L670-L674`, `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L329-L329` | none | subagents · steal ownership/abort semantics; avoid unbounded nesting | 1 |
| protocols | examined | Own MCP client (stdio and streamable HTTP; LATEST `2025-11-25`; typed refusal), RPC JSONL, JSON event mode and SDK. Experimental CBOR protocol and server removed. No ACP, A2A or AG-UI; Agent Skills and AGENTS.md supported | `earendil-works/pi@22dc6c26f3c5:packages/mcp/src/protocol/types.ts#L4-L9`, `earendil-works/pi@22dc6c26f3c5:packages/mcp/src/client.ts#L219-L242`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/rpc.md#L1-L10` | MCP exposure `codemode` | expose, hosting, tools · integrate (host via RPC); note MCP revision lag | 1 |

### 2.3 Refresh deltas against the 2026-08 study

Each row re-verifies a study claim this note relies on, at both SHAs. Study lines are `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md`.

| # | Study claim (study line) | At `588915ec7171` | At `22dc6c26f3c5` | Delta |
|---|---|---|---|---|
| D1 | agent-core deps `pi-ai, diff, ignore, typebox, yaml`; runtime core has no TUI dep (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L24-L24`) | `earendil-works/pi@588915ec7171:packages/agent/package.json#L35-L41` | deps are `pi-ai` and `typebox` only; ~2.5k lines of `src/` (`wc -l`) | CORRECTS (smaller): the harness, sessions, compaction, skills and telemetry left agent-core at 1.0.0 (F1) |
| D2 | Loop reusable with injected `streamFn`, `convertToLlm`, hooks, including `shouldStopAfterTurn` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L110-L110`) | `earendil-works/pi@588915ec7171:packages/agent/src/types.ts#L207-L217` | `shouldStopAfterTurn` removed (0.87.0); `finishTurn` and `prepareRequest` added; `streamFn` mandatory or set globally | CONFIRMS seams; CORRECTS names (F2) |
| D3 | `stopReason === "length"` fails all tool calls (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L47-L47`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L264-L272` | CONFIRMS (F3) |
| D4 | No built-in authorization; `beforeToolCall` block only via extension (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L48-L48`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/agent-session.ts#L653-L681` | CONFIRMS. A throwing handler now blocks the call (F7) |
| D5 | JSONL tree sessions, append-only, `appendFileSync` (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L52-L52`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1172-L1189`; version still 3 (L41) | CONFIRMS (F8) |
| D6 | Compaction at `window − 16384`, keep ~20k (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L53-L53`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L122-L129` | CONFIRMS (F5) |
| D7 | MCP "absent by philosophy" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L79-L79`) | `earendil-works/pi@588915ec7171:packages/coding-agent/README.md#L496-L500` | built-in `pi-mcp` client plus `/mcp`, `pi mcp add` | **CORRECTS** (F10) |
| D8 | ACP absent (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L80-L80`) | (study pin) | `git grep -iE 'agentclientprotocol\|agent client protocol' -- packages` gives 0 hits | CONFIRMS |
| D9 | Sandboxing absent; OS or container boundary (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L100-L100`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:README.md#L88-L96` | CONFIRMS (F7) |
| D10 | No default bash timeout (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L126-L126`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/bash.ts#L42-L42` | CONFIRMS (F6) |
| D11 | Experimental CBOR protocol/client/server packages and harness-v2 lanes (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L128-L128`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L135-L135`) | `earendil-works/pi@588915ec7171:packages/server/README.md#L1-L5` | packages removed; durable work moved to `pi-durable`, `pi-env` and `chord` | **CORRECTS** (F9, F14) |
| D12 | Truncation 2,000 lines / 50 KB (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L88-L88`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/truncate.ts#L11-L12` | CONFIRMS (F6) |
| D13 | Subagents absent by philosophy, via example extension (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L97-L97`) | (study pin) | `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/examples/extensions/subagent/README.md#L1-L12` | CONFIRMS for the CLI; EXTENDS with pi-durable ownership (F15) |
| D14 | "Cleanest embeddable loop of the cohort" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/06-pi-mono.md#L155-L155`) | (study pin) | the largest known product built on it forked it (F17) | PARTIALLY CONFIRMS: clean seams, but not a stable embedding contract (§4) |

"(study pin)" means the study's own citation at `588915ec7171` was not re-read, because the claim was re-verified at the new pin and the delta is CONFIRMS.

### 2.4 Findings

### F1 — pi-agent-core is now a loop-only package of about 2.5k lines with two dependencies

**Claim:** At 1.0.0 pi removed the experimental harness from `pi-agent-core`: AgentHarness, sessions, the durable runtime, harness tools, compaction, skills, prompt templates and telemetry schemas. The package now holds only `Agent`, the loop, the proxy stream and their types. Its only dependencies are `pi-ai` and `typebox`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (CHANGELOG at pin), local-measurement
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/agent/CHANGELOG.md#L27-L31`, the 1.0.0 breaking change: "The package now contains only `Agent`, the agent loop, the proxy stream, and their types. Use `@earendil-works/pi-durable` for durable sessions."
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/index.ts#L1-L5` exports only `agent`, `agent-loop`, `proxy`, `setDefaultStreamFn` and `types`.
- `wc -l packages/agent/src/*.ts` totals 2,519 lines. `package.json` dependencies are `pi-ai` 1.3.0 and `typebox` 1.3.27.
- Baseline: `earendil-works/pi@588915ec7171:packages/agent/package.json#L35-L41` (five deps), and `git ls-tree 588915ec7171 packages/agent/src/harness/` lists `agent-harness.ts`, `compaction`, `session` and `tools`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** `packages/telemetry/README.md` L504 still says agent-core "retains its existing agent-loop and session instrumentation". This is contradicted by code (F12).
**Implication for the spec:** This is the strongest evidence that a *kernel* can be a small, dependency-light library while durability, compaction and resources live in separate parts. It supports A3's split between `kernel`, `context`, `ledger` and `effects`. Heniochos's kernel package should meet a comparable bar: one model-access dependency and one schema dependency, and nothing else (H7, OL-036).
**Outline delta:** CORRECTS landscape §2 row *pi* ("L2–L4"): the loop package is now strictly L2, and durability moved to a separate experimental package (F9).

### F2 — The loop's seams are injectable stream, projection, request, turn-finish and tool hooks; the prompt and tool declarations now live in the transcript

**Claim:** A hand-rolled harness controls a pi run through these seams:
- a required `StreamFn`, whose contract is never to throw and to encode failures in the stream;
- `convertToLlm`, which is required;
- `transformContext`;
- `prepareRequest`, which runs before every provider request;
- `finishTurn`, which returns `{action:"end"|"continue"}` and replaces `shouldStopAfterTurn`;
- `prepareNextTurn`, and the steering and follow-up queue providers;
- `beforeToolCall`/`afterToolCall`.

The system prompt and the tool declarations are carried by system messages in the transcript, and changes to the executable tool set are announced as `toolsAdded`/`toolsRemoved` deltas.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L25-L37`: the `StreamFn` contract ("Must not throw … Failures must be encoded in the returned stream").
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L196-L222` (`convertToLlm`, required), `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L224-L254` (`transformContext`, `getApiKey`) and `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L256-L280` (`finishTurn`, `prepareRequest`, `prepareNextTurn`).
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L319-L341`: `beforeToolCall` may block, with `terminate`; `afterToolCall` overrides field by field.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent.ts#L236-L236` and `earendil-works/pi@22dc6c26f3c5:packages/agent/src/stream-fn.ts#L1-L20`: no provider is linked in. The host passes `streamFn` or calls `setDefaultStreamFn`, otherwise the loop throws.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L382-L408`: `systemPrompt` is read-only and "replayed from the transcript's system messages"; tool differences "are announced to the model with a system message before the next request".
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L323-L331`: "replay always yields exactly `context.tools`".
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L219-L239`: the `prepareRequest` result replaces context, model and thinking level for this and later requests.
- Migration note: `earendil-works/pi@22dc6c26f3c5:packages/agent/CHANGELOG.md#L46-L69`.
- Baseline: `earendil-works/pi@588915ec7171:packages/agent/src/types.ts#L207-L217` (`shouldStopAfterTurn`).
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** the seams are documented contracts ("must not throw"), not enforced ones. A throwing `convertToLlm` "interrupts the low-level agent loop without producing a normal event sequence" (types.ts L203-L204).
**Implication for the spec:** Adopt this seam set as the reference shape for the A3 `kernel` envelope and `contracts`:
- inject the model stream function (`ModelClient`);
- keep message projection separate from storage;
- make request preparation and turn finish *typed decisions* rather than booleans;
- record the prompt and tool declarations in the run transcript, so replay reproduces the exact model-visible state.

Heniochos should go further than pi and make "must not throw" hold by construction: the kernel wraps seams and converts their throws into typed failures.
**Outline delta:** CONFIRMS landscape §2 row *pi* ("cleanest injectable loop"); EXTENDS OL-036 with a concrete seam list.

### F3 — Typed stop reasons and a truncation guard, but no step, token or cost ceiling in the loop

**Claim:** A run ends on any of four conditions:
- an `error` or `aborted` assistant message, a hard exit after `finishTurn` and `turn_end`;
- `finishTurn` returning `end`;
- every tool result in a batch setting `terminate: true`;
- no tool calls and empty steering and follow-up queues.

A `length` stop fails every tool call in the message instead of executing possibly truncated arguments. Nothing in `pi-agent-core` bounds steps, tokens or cost.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L245-L256`: error and aborted responses end the run.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L264-L292`: the `length` guard, then `terminate`, then `finishTurn` `end`.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L301-L320`: follow-ups, then exit.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L478-L503`: synthetic error results that ask the model to re-issue the call.
- `grep -n -E 'maxTurns|maxSteps|budget' packages/agent/src/agent-loop.ts` returned no match.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** a host can add a budget through `finishTurn` (`{action:"end"}`) or `prepareRequest`. pi-durable adds no ceiling either, and its tool nesting is explicitly unbounded (F15).
**Implication for the spec:** This confirms P2's finding for a second competitor (REQ-POS-200). It also shows *where* a library-of-parts budget plugs into a foreign loop: through a turn-finish decision seam. The A3 `budget` part should ship an adapter for exactly that seam shape, so hand-rolled loops can adopt it (REQ-POS-303). Adopt the truncation guard as written (REQ-POS-302).
**Outline delta:** EXTENDS meta-plan §5 row 4 (budgets and typed exits) with a second budget-less competitor and an adoption seam.

### F4 — Tool execution: parallel by default, with whole-batch serialisation, a pre-validation repair shim, structured output and a nested-call pipeline

**Claim:** In the tool pipeline:
- tools are prepared one at a time and then run concurrently;
- if *any* tool in a message declares `executionMode: "sequential"`, the whole batch runs sequentially;
- `prepareArguments` lets a tool repair raw arguments before TypeBox validation;
- `outputSchema`/`structuredContent` give programmatic callers a typed result that the model never sees;
- `replay: "never" | "safe"` declares recovery policy;
- `runToolCall` runs a tool-initiated call through the same preparation, validation and hooks.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L508-L523`: the batch rule.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L596-L617`, `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L619-L645` and `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L646-L660`: prepare sequentially, execute with `Promise.all`, emit results in source order.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L716-L727`, `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L728-L756`: unknown tool, then `prepareArguments`, `validateToolArguments` and `beforeToolCall`, with abort checks.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L466-L499`: `prepareArguments`, `outputSchema`, `replay` and `executionMode`.
- `earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L802-L819`: `runToolCall` ("Tools that call other tools use this so the hooks (for example permission checks) apply to those calls too").
- The coding-agent wires nested calls with a `parentToolCallId`: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/agent-session.ts#L727-L757`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** `replay` is only a declaration in agent-core; only pi-durable acts on it (F9). Batch serialisation is coarse: one sequential tool serialises unrelated parallel-safe calls.
**Implication for the spec:** K3 should take three things from this:
- validate → (optional per-tool repair) → strict, which matches the Heniochos ACI ordering;
- a model-invisible structured result channel;
- the rule that every tool-initiated call re-enters the authority pipeline with its parent call id (REQ-POS-304).

Prefer P2's per-call concurrency classifier (REQ-POS-203) to pi's whole-batch rule.
**Outline delta:** EXTENDS meta-plan §5 (tools/ACI) with the nested-call rule.

### F5 — Context and compaction in the CLI are unchanged, apart from `AGENTS.override.md`

**Claim:** Compaction in the coding agent still triggers at `contextTokens > contextWindow − reserveTokens` (default 16,384) and keeps about 20,000 recent tokens verbatim. Context-file discovery now includes `AGENTS.override.md` before `AGENTS.md` and `CLAUDE.md`, and context files load regardless of project trust.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L122-L129` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L269-L269`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/resource-loader.ts#L185-L185`: `["AGENTS.override.md", "AGENTS.md", "AGENTS.MD", "CLAUDE.md", "CLAUDE.MD"]`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L57-L57`: context files load regardless of trust.
- pi-durable adds background compaction (`backgroundTokens` 32,768), per-model overrides, and one compact-and-retry on overflow (`earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L563-L584`, docs at pin).
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none found after reading the two compaction entry points.
**Implication for the spec:** Two pieces are worth taking for K2: background compaction ahead of the blocking threshold, and per-model overrides of fixed token counts ("rarely suit a 32k and a 1M context window alike"). A stale summary should settle as `stale` rather than overwrite a further cut.
**Outline delta:** CONFIRMS the study (D6).

### F6 — Tools and ACI defaults are unchanged: 2,000 lines / 50 KB truncation, unique-match fuzzy edit, no default bash timeout

**Claim:** At the pin:
- read and bash outputs truncate at 2,000 lines / 50 KB;
- `edit` requires a unique `oldText` match after NFKC fuzzy normalisation;
- `bash` has "no default timeout".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/truncate.ts#L11-L12`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/edit-diff.ts#L34-L37` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/edit-diff.ts#L264-L271`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/tools/bash.ts#L42-L42`.
- MCP text results over 20 KB are middle-truncated and spilled to a temp file, while codemode scripts receive the full result (`earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/mcp.md#L232-L232`, docs at pin).
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none.
**Implication for the spec:** For K3, a default per-call wall-clock timeout is required: pi still lacks one, and OpenClaw defaults to 1,800 s (F28). Spill-to-handle on truncation matches the A3 large-result-handle idea.
**Outline delta:** CONFIRMS the study (D10, D12).

### F7 — No built-in permission system; project trust gates resources, not actions; OS sandboxing is an example extension

**Claim:** pi runs every tool with the launching user's authority and does not ask before tool calls. Project trust only decides whether `.pi` resources (settings, MCP servers, extensions, skills, prompts, system-prompt files) load. OS-level sandboxing is shipped as an example extension that wraps `bash` with `@anthropic-ai/sandbox-runtime` (sandbox-exec or bubblewrap, plus domain allowlists). The supported isolation patterns are containers, the Gondolin micro-VM extension and OpenShell. A throwing `tool_call` extension handler blocks execution.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L1-L7` ("does not ask for approval before every tool call … Watching the transcript, using project trust, and reviewing changes do not create a security boundary").
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/security.md#L27-L33`: trust is not a startup boundary, and `sessionDir` is read before trust.
- `earendil-works/pi@22dc6c26f3c5:README.md#L88-L96`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/examples/extensions/sandbox/index.ts#L1-L30`. A project-local `.pi/sandbox.json` "takes precedence" over the global configuration.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/agent-session.ts#L659-L681`: handler errors are rethrown, and `prepareToolCall` turns them into an error result (`earendil-works/pi@22dc6c26f3c5:packages/agent/src/agent-loop.ts#L770-L775`).
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** pi-durable has `callers` and `modelTools`, which narrow who may call a tool (`earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L331-L345`, docs at pin). This scopes reachability; it is not authority.
**Implication for the spec:** These are pi's defaults; Heniochos should avoid them. Two patterns are worth taking:
- fail closed when a policy handler throws;
- a sandbox wrapper as a *replaceable tool decorator*, which is how S1's sandbox can be adopted by a hand-rolled harness (H7).

Heniochos must not let a project-local file widen a sandbox (REQ-POS-323).
**Outline delta:** CONFIRMS landscape §2 row *pi* ("authored refusal to own … permissions").

### F8 — CLI sessions: a JSONL v3 tree appended without fsync, persisted after listeners see the event

**Claim:** The CLI keeps sessions as a v3 JSONL tree with `id`/`parentId` entries. The first write is deferred until a user or assistant message exists. Later entries are appended with `appendFileSync`, and no fsync was found. `AgentSession` emits each event to extensions and public listeners *before* it calls `SessionManager.appendMessage` on `message_end`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L41-L41` (`CURRENT_SESSION_VERSION = 3`).
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1172-L1189`: `_persist` returns until a conversation exists, then `appendFileSync`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/agent-session.ts#L1143-L1167`: "Emit to extensions first, then notify public listeners", then persist.
- `grep -n fsync packages/coding-agent/src/core/session-manager.ts` returned no match.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none for the CLI. pi-durable inverts the ordering ("nothing is shown before its commit is stored", F9).
**Implication for the spec:** pi's two persistence stacks show the design choice clearly. For R1, the ledger publishes an event only after its durable append (REQ-POS-309), the pi-durable rule. The CLI's emit-then-persist ordering lets a crash leave observers holding state the store never received.
**Outline delta:** CONFIRMS the study (D5); EXTENDS meta-plan §5 (ledger ordering).

### F9 — pi-durable is an experimental durable agent harness with commit-before-show, an effect sandwich, replay policy, idempotent submissions and crash-loop parking

**Claim:** `@earendil-works/pi-durable` is an experimental durable harness ("The API changes without notice") built on `pi-ai` and `chord`, *not* on `pi-agent-core`. Its specification requires:
- atomic commits across records and documents, published only after the storage commit;
- external effects outside the mutation transaction, with "all visible progress is durable";
- an "effect sandwich": commit intent, perform the effect, commit the outcome.

On reopen in the intent phase, a tool reruns only if both the stored and the current policy say `replay: "safe"`; otherwise the model gets an `interrupted` error result. A retried submission with the same `requestId` returns the original submission. Tasks cut off by crashes `restartLimit` times (default 5) are parked as blocked. The crash-loop guard is unreleased at the pin: it was added after v1.3.0.
**Status:** VERIFIED (code and specification) for replay and restart limit; PARTIALLY VERIFIED (specification and README only) for atomicity and `requestId`
**Evidence class:** inspected-code, specification (in-repo normative spec, docs at pin), official-docs
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L1-L7`: experimental status and dependencies.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/docs/spec.md#L63-L79`: the eight required invariants.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/docs/spec.md#L2040-L2051`: the effect sandwich.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/src/harness/tool.ts#L175-L198`: the intent checkpoint carries `replay: tool.replay ?? "unsafe"`. Recovery reruns only when "the stored and the current policy both say `safe`"; otherwise it settles `interrupted`, "may have partially run".
- `earendil-works/pi@22dc6c26f3c5:packages/durable/src/harness/tool.ts#L200-L211`: restart abandonment distinguishes `interrupted` from `abandoned`.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L125-L134`: the `requestId` dedupe, and a persisted per-conversation provider session id for prompt-cache affinity.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/src/harness/agent.ts#L57-L61` (`DEFAULT_RESTART_LIMIT = 5`) and `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L212-L218`. `git show v1.3.0:packages/durable/src/harness/agent.ts | grep -i restart` returned nothing. The guard arrived in `a30c2a81` and `440a5fcd` after the tag.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L757-L765`: storage backends (memory; SQLite WAL `synchronous=NORMAL`, where "the newest may be lost on power or host failure"; JSONL with opt-in fsync; Cloudflare Durable Objects).
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L783-L783`: one process owns a storage, with no cross-process locking.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L794-L808`: a storage conformance suite.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L814-L818`: error rules. A storage error ends the Harness; "Your code fails only its own unit".
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:**
- Experimental status, and the CLI does not use it (`pi-coding-agent` does not depend on `pi-durable`).
- Atomicity and `requestId` dedupe were read in the specification and README, not traced in storage code.
- A replay-safe tool "with external effects still needs its own idempotency" (README L326).
**Implication for the spec:** This is the closest public TypeScript analogue to the Heniochos `ledger` + `effects` parts, and a direct design input for R1 and R3. Take the effect sandwich, the two-key replay rule (stored *and* current policy), typed `interrupted`/`abandoned` outcomes, submission idempotency keys, crash-loop parking with an explicit retry, and a backend conformance suite (REQ-POS-305 to REQ-POS-309). It is not a dependency candidate while it is experimental (§5).
**Outline delta:** CORRECTS landscape §4 row *pi*, "Durable execution" ○ → ◐ (experimental package). CORRECTS the study (D11): the durable work left agent-core.

### F10 — pi now ships its own MCP client, with exposure modes, `2025-11-25` as its latest revision and a typed refusal

**Claim:** pi reversed its "No MCP" stance. `@earendil-works/pi-mcp` is a hand-rolled client: no official SDK, and a single runtime dependency, `cross-spawn`. It covers stdio and streamable HTTP (SSE is rejected) and OAuth with dynamic registration or CIMD. It offers `LATEST_PROTOCOL_VERSION = "2025-11-25"`, accepts four revisions down to `2024-11-05`, and throws if the server selects anything else. MCP tools reach the model in one of four exposures: `codemode` (the default), `deferred` (through `tool_search`), `direct` or `hidden`. All MCP calls pass through pi's tool hooks, and server annotations are exposed to permission extensions.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/mcp/src/protocol/types.ts#L4-L9`.
- `earendil-works/pi@22dc6c26f3c5:packages/mcp/src/client.ts#L219-L242`: `initialize` with `protocolVersion`, the supported-list check and `throw new Error(\`MCP server selected unsupported protocol version …\`)`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/mcp.md#L189-L204`: the exposure table, with a changed server summary *appended* "so earlier messages stay cached".
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/mcp.md#L248-L254`: tool calls are not retried, and every MCP call passes the tool pipeline.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/mcp.md#L264-L266`: an extension can replace built-in MCP.
- Baseline stance: `earendil-works/pi@588915ec7171:packages/coding-agent/README.md#L496-L500`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** `packages/mcp/src/protocol/content.ts` L67 already mentions MCP `2026-07-28` semantics in a comment, but `2026-07-28`, the A2 standards pin, is not in the supported list.
**Implication for the spec:**
- *For K3 and H2:* model MCP tool exposure as a per-server and per-tool policy (direct, deferred with search, code-only, hidden), so large servers do not consume the prompt (REQ-POS-310). Annotations may inform policy but never grant authority (REQ-POS-311). P2's revision-recording requirement (REQ-POS-222) applies.
- *For the standards delta:* a hand-rolled client one revision behind is a concrete interop risk (OBS-P3-001).
**Outline delta:** CORRECTS landscape §2 row *pi* ("Authored refusal to own MCP"); CORRECTS the study (D7).

### F11 — `pi-codemode` is a standalone QuickJS-in-WASM sandbox whose only capability is calling injected tools

**Claim:** `@earendil-works/pi-codemode` runs model-written JavaScript in a QuickJS VM compiled to WebAssembly, with a worker thread per execution on Node and Bun, or a separate Durable Object on Cloudflare. The VM's only capability is calling the injected tools. Nested tool calls never enter the LLM context. The package has no pi dependencies, and in the coding agent its nested calls go through the session's hooks with a `parentToolCallId`.
**Status:** VERIFIED (dependency-free status and nested hooks); PARTIALLY VERIFIED (isolation claims are README only)
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/codemode/README.md#L1-L13`. `packages/codemode/package.json` has no dependencies (`node -p`).
- Nested calls use `runToolCall` with the session's `_beforeToolCall(context, parentId)`: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/agent-session.ts#L749-L757`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/mcp.md#L250-L254`: "Calls made from codemode scripts carry the codemode call ID as `parentToolCallId`".
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** the VM boundary, worker limits and timeout enforcement were not read in code.
**Implication for the spec:** This is a candidate *integrate* item for K3's code-mode tool. It is MIT and dependency-free, and it is shaped like a library part. Whatever Heniochos adopts, script-initiated calls must re-enter the authority pipeline (REQ-POS-304, REQ-POS-312). A language VM is a capability-restriction mechanism, not the S1 sandbox (P2 REQ-POS-212).
**Outline delta:** EXTENDS landscape §2 (a code-mode part not in the catalogue).

### F12 — `pi-telemetry` is a vendor-neutral, exporter-less contract with a conformance suite; its README overstates agent-core instrumentation

**Claim:** `pi-telemetry` defines explicit `TelemetryContext`/`TelemetrySpan` passing with no ambient context, plus metrics, propagation carriers and an adapter conformance suite. It ships no exporter. `pi-ai` emits `pi.ai.request` spans and metrics under pi-owned names, recording usage and cost, and "content is never recorded". The README says agent-core "retains its existing agent-loop and session instrumentation". Agent-core at the pin has no telemetry code, and its 1.0.0 changelog says the telemetry schemas were removed.
**Status:** VERIFIED (contract and AI schema); CONTRADICTED (the README's agent-core statement)
**Evidence class:** official-docs (docs at pin), inspected-code, local-measurement
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/telemetry/README.md#L3-L15`.
- `earendil-works/pi@22dc6c26f3c5:packages/telemetry/README.md#L497-L511`: package ownership, and the `pi.ai.*` and `pi.durable.*` names that "adapters may translate".
- `earendil-works/pi@22dc6c26f3c5:packages/telemetry/README.md#L513-L517`: carriers are not application state, and content is excluded.
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/telemetry.ts#L21-L60` and `earendil-works/pi@22dc6c26f3c5:packages/ai/src/telemetry.ts#L62-L81`, `earendil-works/pi@22dc6c26f3c5:packages/ai/src/telemetry.ts#L82-L104`: span attributes `usage.input|output|cache_read|cache_write`, `cost.total`, the `stop` enum, and metrics.
- Contradiction: `grep -rli telemetry packages/agent/src | wc -l` returns 0, against `earendil-works/pi@22dc6c26f3c5:packages/agent/CHANGELOG.md#L31-L31`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none on the contract. pi-durable's telemetry is documented in detail (README L80-L88) but was not traced in code.
**Implication for the spec:** For T1, take explicit context passing (it works in workers and browsers), an adapter conformance suite and content-off-by-default. Heniochos must still ship the OTel GenAI semconv projection that pi leaves to adapters (REQ-POS-313; OpenClaw does ship one, F30). The "telemetry is diagnostics, not durable state" rule matches the A3 split between ledger and trace.
**Outline delta:** EXTENDS landscape §4 row *pi* ("Tracing / audit" ◐: a contract without an exporter).

### F13 — The extension surface: in-process TypeScript extensions with about 35 events, provider/tool/MCP registration and unsigned npm/git packages

**Claim:** Extensions are TypeScript modules loaded into the pi process through jiti. They subscribe to about 35 events, from `project_trust` and `session_start` through `context`, `before_provider_headers`, `tool_call`, `tool_result` and `input`. They can register tools, commands, shortcuts, flags, renderers, providers and MCP servers. Pi packages are distributed through npm or git and can execute extension code. Supply-chain hardening applies to pi's own dependencies (exact pins, `min-release-age=2`, `--ignore-scripts`, lifecycle-script allowlist), not to the extension packages it installs.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1590-L1600`. The event list was produced with `grep -E '^\s*on\(event: "'` over `types.ts`: 35 distinct `on(event: …)` overloads plus `session_before_*` events.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1858-L1894`: `registerProvider` and `registerMcpServer`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/how-pi-works.md#L41-L49`: "Extensions execute inside that process".
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L21-L21`.
- `earendil-works/pi@22dc6c26f3c5:README.md#L168-L180`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none found (no signing or provenance check in the package docs read).
**Implication for the spec:** For K7, take the event taxonomy as a checklist of hook points a coding harness needs. Avoid in-process trust for third-party packages (P2 REQ-POS-212/213 apply). pi's own dependency hygiene (exact pins, release-age gate, script allowlist) is a good `distribution` baseline.
**Outline delta:** CONFIRMS the study (extension lifecycle row).

### F14 — Protocols: RPC JSONL, JSON events and SDK remain; the experimental CBOR server stack is gone; no ACP

**Claim:** pi is embeddable in three ways:
- in process, through the SDK (`createAgentSession`, `AgentSessionRuntime`);
- as a child process, through RPC mode (JSONL commands, responses and events on stdio, with a typed `RpcClient`);
- through JSON event mode.

The experimental length-prefixed CBOR protocol, client and server packages from the study pin have been removed. There is no ACP, A2A or AG-UI support. `chord` provides typed RPC over JSON links (memory, IPC, WebSocket) for pi-durable.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code, local-measurement
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/rpc.md#L1-L10`.
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/sdk.md#L1-L20` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/sdk.md#L36-L41` (`SessionManager` "is authoritative for finalized model context").
- `earendil-works/pi@22dc6c26f3c5:packages/chord/README.md#L1-L11`.
- Baseline: `earendil-works/pi@588915ec7171:packages/server/README.md#L1-L5`. `ls packages` at the pin has no `protocol`, `client` or `server`.
- `git grep -c -iE 'agentclientprotocol|agent client protocol' -- packages` returned 0 hits.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** none.
**Implication for the spec:** For H1, the pi hosting adapter targets RPC mode (child process, language-neutral) or the SDK (in process), and lifts its event stream into the ledger. There is no ACP route (REQ-POS-328).
**Outline delta:** CORRECTS the study (D11, experimental server layer).

### F15 — Multi-agent: none in the CLI; pi-durable gives task-owned child conversations with bottom-up abort, but nesting is unbounded

**Claim:** The CLI ships no subagents. The example extension spawns `pi --mode json -p --no-session` children with isolated contexts. pi-durable models a subagent in four ways:
- a conversation owned by a task, so aborting or failing the call aborts the child, and the parent is idle only when the child is;
- `{ background: true }` tasks as explicit boundaries;
- bottom-up abort ("each task undoes its own effects");
- `failFast` and `allSettled` waits.

Its README states "Nothing bounds how deeply calls nest".
**Status:** VERIFIED (CLI example); PARTIALLY VERIFIED (pi-durable semantics from README and examples list)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/examples/extensions/subagent/README.md#L1-L12` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/examples/extensions/subagent/index.ts#L298-L298`.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L634-L655`, `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L670-L674`.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L702-L704`.
- `earendil-works/pi@22dc6c26f3c5:packages/durable/README.md#L329-L329`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** OpenClaw bounds the same pattern by default: depth 5, 8 concurrent, 5 children (F26).
**Implication for the spec:** For W1, take ownership-scoped abort (bottom-up, background as an explicit boundary). Default bounds on depth and fan-out are required (REQ-POS-322; P2 REQ-POS-216).
**Outline delta:** CONFIRMS landscape §2 row *pi* ("refusal to own … subagents") for the CLI.

### F16 — `pi-evals` measures documentation lift with paired, containerised arms

**Claim:** `pi-evals` builds on `vitest-evals`. `*.docs.eval.ts` cases run in isolated `without_docs` and `with_docs` containers, and the runner pairs the arms and reports lift. Host evals are ordinary vitest-evals suites.
**Status:** VERIFIED (docs at pin)
**Evidence class:** official-docs (docs at pin)
**Evidence:** `earendil-works/pi@22dc6c26f3c5:packages/evals/README.md#L1-L12`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z
**Counter-evidence:** the runner code (`docker.ts`, `report.ts`) was not read.
**Implication for the spec:** For E1 and E3, this is a small public example of a paired-arm, containerised A/B harness eval, the shape the `experiments` part should express natively.
**Outline delta:** EXTENDS landscape §4 row *pi* ("Evals + experiments" ◐).

## 3. OpenClaw dossier

### 3.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `openclaw/openclaw@0f46faecf63c` (commit date 2026-10-20T20:32:54Z) |
| Self-description | An "open-source AI assistant that runs on your own computer and meets you in the channels you already use", with native apps. "Models and agent harnesses (Claude, Codex, local models) are plugins you can swap" (`openclaw/openclaw@0f46faecf63c:README.md#L18-L20`, vendor-claim). It is developed by the OpenClaw Foundation, a 501(c)(3) (README L110) |
| Licence boundary | MIT (`LICENSE`, Copyright 2026 OpenClaw Foundation). Portions adapted from pi under MIT (`openclaw/openclaw@0f46faecf63c:THIRD_PARTY_NOTICES.md#L18-L26`) |
| Size and layout | 13,385 non-test `src/**/*.ts` files (`git ls-files 'src/*.ts' \| grep -v test \| wc -l`); 185 bundled plugins under `extensions/`; 24 workspace packages under `packages/`. Only `@openclaw/ai`, `@openclaw/gateway-protocol` and `@openclaw/gateway-client` are public. `@openclaw/agent-core`, `plugin-sdk`, `sdk`, `acp-core` and `worker-runtime` are `0.0.0-private` (`node -p` over `packages/*/package.json`) |
| Language and runtime | TypeScript on Node 24.16+/26.1+ (README); pnpm workspace; native apps (Swift, Kotlin) under `apps/` |
| Latest release vs pin | v2026.10.5 on a release branch (not an ancestor). Relied-on constants are identical at the tag (Pins) |
| Built or run | No. Static reading only |

### 3.2 Slice table

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | partial(timebox: `src/agents/embedded-agent-runner/run/` (172 files) not traced; read agent-core fork types and runtime deps, run timeout, repetition guard) | A private fork of pi-agent-core with host-only hooks: batch admission, turn completion, deferred tool hydration, post-outcome hook, repetition guard. It is wrapped by an attempt runner with failover. Wall-clock timeout only | `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L301-L331`, `openclaw/openclaw@0f46faecf63c:src/agents/timeout.ts#L13-L14` | run 48 h; exec 1,800 s | kernel · steal host hooks; avoid no token/cost ceiling | 1 |
| context/compaction | partial(timebox: compaction algorithm in `packages/agent-core/src/harness/compaction/` not read) | Prompt-prefix stability is a tested invariant. Tool-result caps are applied identically before the request and at persistence. The compaction reserve is capped at 25% of the window; up to 3 overflow compactions | `openclaw/openclaw@0f46faecf63c:AGENTS.md#L67-L67`, `openclaw/openclaw@0f46faecf63c:docs/reference/prompt-caching.md#L53-L61`, `openclaw/openclaw@0f46faecf63c:src/agents/agent-compaction-constants.ts#L1-L16` | bootstrap files injected on the first turn | context · steal prefix-stability test | 1 |
| tools/ACI | partial(timebox: tool definitions in `src/agents/agent-tools*.ts` not read) | A `tool-call-repair` package promotes plain-text tool calls emitted by weak models; exec has a default 1,800 s timeout; code mode exists | `openclaw/openclaw@0f46faecf63c:packages/tool-call-repair/src/index.ts#L1-L8`, `openclaw/openclaw@0f46faecf63c:src/agents/exec-tool-timeout.ts#L6-L8` | exec timeout 1,800 s | tools · steal text-tool-call repair | 1 |
| permissions/sandbox | examined | Sandbox is off by default. When on: Docker, network `none`, workspace access `none`. Host exec defaults to `security: full`, `ask: off`, `askFallback: deny`. `tools.elevated` is an escape hatch. Plugins run in-process and are treated as trusted | `openclaw/openclaw@0f46faecf63c:src/agents/sandbox/config.ts#L232-L235`, `openclaw/openclaw@0f46faecf63c:docs/tools/exec-approvals.md#L257-L275`, `openclaw/openclaw@0f46faecf63c:SECURITY.md#L267-L273` | `mode: "off"`; `network: "none"` | sandbox, authority · steal sandbox-on defaults; avoid sandbox-off default | 1 |
| persistence/events | partial(timebox: SQLite schemas and session writer not read) | Per-agent SQLite for sessions and transcripts; JSONL is legacy and export-only. Worker transcript commits use owner-epoch fencing and base-leaf CAS | `openclaw/openclaw@0f46faecf63c:docs/concepts/agent.md#L96-L104`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L288-L291` | `~/.openclaw/agents/<id>/agent/openclaw-agent.sqlite` | ledger · steal fencing and CAS | 1 |
| extension surface | examined | `openclaw/plugin-sdk/*` barrels, a typed hook list, a manifest-first `openclaw.plugin.json`, agent-harness plugins and the ClawHub registry. Plugins are in-process and trusted; installs run code | `openclaw/openclaw@0f46faecf63c:docs/plugins/sdk-agent-harness.md#L11-L19`, `openclaw/openclaw@0f46faecf63c:docs/gateway/security/tool-permissions.md#L74-L77` | `plugins.allow` recommended | compose, trust · steal manifest-first discovery; avoid trusted in-process plugins | 1 |
| observability/eval hooks | examined | The `diagnostics-otel` plugin exports OTel GenAI semconv (semantic-conventions 1.43.0) with an opt-in to `gen_ai_latest_experimental`; content is off by default. The audit ledger RPC is metadata-only | `openclaw/openclaw@0f46faecf63c:extensions/diagnostics-otel/src/service-genai-attributes.ts#L16-L23`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L14-L28` | content capture off; audit on, messages off | trace, ledger · steal semconv projection and metadata-only audit | 1 |
| multi-agent | examined | Per-agent workspace, state and SQLite; deterministic most-specific binding routing; sub-agents (depth 5, 8 concurrent, 5 children) that announce results back | `openclaw/openclaw@0f46faecf63c:docs/concepts/multi-agent.md#L317-L320`, `openclaw/openclaw@0f46faecf63c:src/config/agent-limits.ts#L19-L30` | unbound inbound not dispatched | fleet, subagents · steal | 1 |
| protocols | examined | Gateway WS protocol v4 (TypeBox schemas; challenge-signed device auth; operator, node and worker roles; N-1 node window). ACP server bridge plus ACP client via acpx; MCP server and client via the official SDK; Codex app-server harness | `openclaw/openclaw@0f46faecf63c:packages/gateway-protocol/src/version.ts#L1-L8`, `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L354-L374`, `openclaw/openclaw@0f46faecf63c:docs/cli/acp.md#L9-L23` | min client v4; node v3 | expose, hosting, fleet · steal handshake; integrate (host via ACP/WS) | 1 |

### 3.3 Findings

### F17 — OpenClaw no longer embeds pi: it internalized (forked) the pi runtime in 2026.5.22 and keeps only `pi-tui`

**Claim:** OpenClaw embedded pi through the `@mariozechner/pi-agent-core`, `pi-ai`, `pi-coding-agent` and `pi-tui` SDK packages until release 2026.5.22. That release "internalize[d] the former Pi agent runtime into OpenClaw, remove[d] legacy package dependencies". At the pin:
- the only pi dependency is `@earendil-works/pi-tui` 1.1.0, two minors behind pi's 1.3.0;
- the loop lives in a private `@openclaw/agent-core`;
- the runtime id `pi` is a legacy alias of `openclaw`.

pi's README still advertises OpenClaw as "a real-world integration".
**Status:** VERIFIED
**Evidence class:** official-docs (CHANGELOG and docs at pin), inspected-code, local-measurement
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.5.22.md#L29-L29`.
- Earlier embedding: `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.2.21.md#L103-L103` (bumps the four `@mariozechner/pi-*` packages to 0.54.0).
- `openclaw/openclaw@0f46faecf63c:docs/agent-runtime-architecture.md#L14-L14`, `openclaw/openclaw@0f46faecf63c:docs/agent-runtime-architecture.md#L23-L25` ("No external agent framework packages remain … `@earendil-works/pi-tui` remains") and `openclaw/openclaw@0f46faecf63c:docs/agent-runtime-architecture.md#L46-L46`. The website copy at `https://docs.openclaw.ai/pi` (2026-10-20T23:21:39Z) carries the same text.
- `openclaw/openclaw@0f46faecf63c:package.json#L2341-L2341` (`"@earendil-works/pi-tui": "1.1.0"`). `grep -rho '"@earendil-works/[a-z-]*"'` over all `package.json` files finds only this entry.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/package.json#L1-L4` (`"private": true`).
- `openclaw/openclaw@0f46faecf63c:THIRD_PARTY_NOTICES.md#L18-L26`.
- Fork lineage. OpenClaw's loop keeps pi's pre-0.87 `shouldStopAfterTurn` with near-identical documentation (`openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L235-L246`), as at `earendil-works/pi@588915ec7171:packages/agent/src/types.ts#L207-L217`. pi removed it at 0.87.0 (`earendil-works/pi@22dc6c26f3c5:packages/agent/CHANGELOG.md#L46-L50`).
- `earendil-works/pi@22dc6c26f3c5:README.md#L21-L21`.
**Retrieved:** 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z (pinned reads); 2026-10-20T23:21:39Z (web)
**Counter-evidence:** OpenClaw still credits pi (README L120) and keeps "Pi-named SDK aliases only as deprecated plugin compatibility" (CHANGELOG 2026.5.22 L29). The fork point was inferred from API shape and was not traced in git history.
**Implication for the spec:** The brief's and the landscape's premise, "OpenClaw is built on the pi SDK", is stale, and it was already stale at the 2026-08 study date (2026.5.22 precedes 2026-08-04). The pattern "product built on a published loop SDK" ended in a fork for the most prominent pi consumer, and for oh-my-pi as well (F34). §4 draws the library-of-parts lessons.
**Outline delta:** CORRECTS landscape §2 row *OpenClaw* ("built on the pi SDK") and row *pi* ("Embedded by OpenClaw"). CORRECTS brief question 3's premise.

### F18 — While it embedded pi, OpenClaw paid a recurring tracking cost, including a nested-retry hazard

**Claim:** OpenClaw's release notes from 2026.1.9 to 2026.5.22 contain 39 lines in 22 releases about tracking pi. They cover version pins and bumps, typings realignment ("align embedded runner + typings with pi-coding-agent API updates"), event renames to match upstream, and disabling pi's built-in auto-retry. That last change was made "so OpenClaw's own retry and failover loop does not replay failed tool calls through a nested SDK retry".
**Status:** VERIFIED
**Evidence class:** local-measurement, official-docs (CHANGELOG at pin)
**Evidence:**
- Command: `grep -h -iE 'pi-(agent-core|coding-agent|ai)\b|@mariozechner/pi|embedded pi|pi sdk|pi 0\.[0-9]+' CHANGELOG/*.md | wc -l` gives 39. The same pattern with `grep -l` gives 22 files, from `2026.1.9.md` to `2026.5.22.md`. Recorded in `P3_artifacts/measurements.md`.
- Examples: `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.1.13.md#L6-L6` (pin `pi-ai` 0.45.7 and refresh a patched dependency), `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.2.1.md#L38-L38`, `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.4.20.md#L62-L62` (rename compaction events to match `pi-coding-agent` 0.66.1) and `openclaw/openclaw@0f46faecf63c:CHANGELOG/2026.5.22.md#L255-L255` (disable the nested auto-retry).
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** these release-note lines do not prove why OpenClaw forked. No stated rationale was found beyond the 2026.5.22 entry. pi's policy, "minor = breaking … No major releases", explains the churn (study L123, at the study pin).
**Implication for the spec:** Two requirements follow for a library of parts that wants embedders:
- *Retry ownership:* when a part is embedded in a host that has its own retry and failover, the part's internal retry must be switchable off, and every attempt must be visible, so side effects are never replayed by two layers (REQ-POS-327).
- *Seam stability:* seams need a stability policy with dated deprecations (REQ-POS-325). OpenClaw itself does this for its harness contract (F20).
**Outline delta:** EXTENDS OL-036 (H7) with the cost a host pays to adopt an unstable part.

### F19 — OpenClaw's fork shows which hooks a product needed beyond pi's seams

**Claim:** The fork adds these to the loop config, all marked `@internal`, plus an `AgentCoreRuntimeDeps` injection object:
- `repetitionGuard`;
- `beforeToolBatch`, for batch admission;
- `completesToolTurn`, to end a turn even when not every result set `terminate`;
- `toolLoopRecoveryState`, loop-safety evidence carried across retries;
- `resolveDeferredTool`, which hydrates an already-authorized tool deferred out of the visible set;
- `afterToolOutcome`, which runs for every outcome, including calls that never executed;
- `consumeQueuedMessageCancellation`.

The injection object supplies `streamSimple`, `completeSimple`, `runStream` and `isLocalError`, so "agent-core stays provider-agnostic".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L188-L196`.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L284-L305` and `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L307-L331`.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L344-L351`.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/runtime-deps.ts#L1-L13`.
- The fork's `src/` adds files that pi lacks: `assistant-repetition-guard.ts`, `tool-batch-admission.ts`, `turn-interruption.ts`, `turn-taint.ts` (`ls packages/agent-core/src`).
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the hooks are internal, not offered to OpenClaw plugins ("Not a plugin or session SDK hook", L301, L308-L310).
**Implication for the spec:** This is an empirical list of host-side seams for the Heniochos kernel envelope that pi's public seam set lacks (REQ-POS-326):
- batch-level admission;
- a host override of turn completion;
- deferred-tool hydration;
- a post-outcome hook for non-executed calls;
- repetition and loop guards that survive retries;
- an explicit local-error versus provider-error split.
**Outline delta:** EXTENDS meta-plan §5 row 4 (execution envelope) and OL-036.

### F20 — The harness registry runs a versioned capability-declaring contract and refuses explicit runtimes it cannot satisfy

**Claim:** A plugin harness implements `AgentHarnessV2`: `id`, `supports(ctx)` and `runAttempt(params)`, plus optional `compact`, `reset`, session fork and deletion, and model-catalog methods. It also declares *capabilities* that core checks before invoking it, among them:
- `executionEnvironment: "host-only"`, where "core must reject containment this runtime cannot implement";
- `conversationToolPolicySupport: "exact"`;
- `supportsTurnScopedToolRestrictions`;
- `nativeModelPolicySupport`;
- `runIsolatedCompletionV2`, which "must fail closed when it cannot enforce" a zero-tool surface.

The id `openclaw` is reserved, and only the registry-owned Codex harness may register native compaction. Deprecated V1 members carry removal dates.

Selection order:
1. model-scoped `agentRuntime.id`;
2. provider-scoped policy;
3. `auto`, where registered harnesses claim supported routes;
4. fallback to the built-in `openclaw` runtime.

Explicit runtimes "refuse to run when the harness is missing", and a started harness's failures "are not replayed through another runtime".
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:src/agents/harness/types.ts#L509-L530` and `openclaw/openclaw@0f46faecf63c:src/agents/harness/types.ts#L531-L552`: the capability declarations and `supports`.
- `openclaw/openclaw@0f46faecf63c:src/agents/harness/types.ts#L595-L615`: `runAttempt`, `finalizeSettledTurn` and the isolated-completion fail-closed rule.
- `openclaw/openclaw@0f46faecf63c:src/agents/harness/types.ts#L735-L743`: V1 deprecated through 2026-10-12.
- `openclaw/openclaw@0f46faecf63c:src/agents/harness/registry.ts#L48-L63`: the reserved id and the native-compaction owner check.
- `openclaw/openclaw@0f46faecf63c:src/agents/harness/builtin-openclaw.ts#L88-L106`: the built-in harness wraps `runEmbeddedAttempt`.
- `openclaw/openclaw@0f46faecf63c:docs/concepts/agent-runtimes.md#L161-L176` and `openclaw/openclaw@0f46faecf63c:docs/concepts/agent-runtimes.md#L188-L194`.
- `openclaw/openclaw@0f46faecf63c:docs/plugins/sdk-agent-harness.md#L11-L19`: "experimental", "Use this surface only for bundled or trusted native plugins".
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the contract is experimental and mirrors the embedded runner's parameter types (sdk-agent-harness L15-L17). In `auto` mode an unclaimed turn silently falls back to the built-in runtime ("Use an explicit runtime id when the run must be strict", agent-runtimes L174-L176).
**Implication for the spec:** This is the best public precedent for the A3 `hosting` registry (H1). Adopt four of its rules (REQ-POS-317):
- participants declare enforceable capabilities (containment, tool-policy exactness, native compaction, auth bootstrap) and core refuses *before* invocation when it cannot satisfy them;
- explicit selection never falls back;
- fallback in `auto` is a recorded decision;
- a started participant's failure is never replayed on another runtime.
**Outline delta:** CONFIRMS landscape §2 row *OpenClaw* ("harness registry with plugin harnesses (e.g. `codex`)"); EXTENDS A3 F4 (three harness-slot fillers).

### F21 — Runtime ownership is declared per surface, and native tools of a hosted runtime are denied through a required pre-tool relay

**Claim:** OpenClaw documents, for each surface, who owns it under the embedded runtime and under Codex app-server: model loop, thread state, dynamic tools, native shell and file tools, context engine, compaction and delivery. "If the native runtime owns the surface, OpenClaw needs runtime events or native hooks … mirrors and projects context rather than rewriting unsupported internals." For Codex, OpenClaw owns channel routing, session files, delivery, dynamic tools, approvals and a transcript mirror. Native tools on side forks are "denied through the required PreToolUse relay".
**Status:** VERIFIED (docs at pin)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/concepts/agent-runtimes.md#L110-L128`.
- `openclaw/openclaw@0f46faecf63c:docs/plugins/codex-harness-runtime.md#L16-L19`.
- `openclaw/openclaw@0f46faecf63c:docs/plugins/codex-harness-runtime.md#L42-L46`.
- The harness tree has 24 non-test `native-hook-relay-*.ts` files (`ls src/agents/harness | grep -v test | grep -c '^native-hook-relay'`).
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the relay code was not read, so whether *every* native tool call is gated was not verified (open question 3).
**Implication for the spec:** For H1 and H3, each hosted-participant adapter declares an ownership matrix over these surfaces, and the matrix is recorded on the ledger at run start (REQ-POS-318). Approvals stay with Heniochos authority through native hooks where the participant offers them. This confirms A3 F5 (approval decisions outside the harness).
**Outline delta:** CONFIRMS A3 F5; EXTENDS landscape §1 item 5 (meta-harness hosting).

### F22 — The Gateway WS protocol v4: challenge-signed connect, min/max negotiation, an N-1 node window, three roles and a closed scope set that the docs under-list

**Claim:** The Gateway protocol carries JSON text frames over WebSocket, and the first frame must be `connect`. The handshake:
- The server sends `connect.challenge` with a nonce and `ts`.
- The client replies with `minProtocol`/`maxProtocol`, client identity, `role`, `scopes`, `caps`, `commands`, `permissions`, auth and a signed device identity.
- `hello-ok` returns the policy limits.

`PROTOCOL_VERSION = 4`, `MIN_CLIENT_PROTOCOL_VERSION = 4`, and nodes and probes may use v3 (N-1). The roles are `operator`, `node` and `worker`; workers use a separate closed protocol with five allowlisted methods. The docs call the operator scopes "the full closed set" and list eight. Code defines ten, adding `operator.sessions.read` and `operator.sessions.write`.
**Status:** VERIFIED (protocol); CONTRADICTED (the docs' scope list against code)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:packages/gateway-protocol/src/version.ts#L1-L8`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L17-L28`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L35-L43`: 64 KiB pre-auth frames and 128 pre-auth connections per IP.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L16-L30` and `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L32-L65`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L254-L273`: the worker closed protocol, with credentials bound to environment, bundle hash, owner epoch, RPC-set version and expiry.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L359-L374` (docs scope list) against `openclaw/openclaw@0f46faecf63c:src/gateway/operator-scopes.ts#L1-L23` (code).
- The schemas are TypeBox, published as `@openclaw/gateway-protocol` with a generated `protocol.schema.json` (`openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/transport.md#L14-L28`).
- Website index `https://docs.openclaw.ai/gateway/protocol/` (2026-10-20T23:26:25Z): "the single control plane and node transport".
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z (pinned); 2026-10-20T23:26:25Z (web)
**Counter-evidence:** none on version constants, which are the same at the v2026.10.5 tag.
**Implication for the spec:** For U4, W4 and the `server` part, this is a mature reference for a control-plane handshake (REQ-POS-319):
- min/max negotiation with a typed refusal;
- a device-class N-1 window;
- challenge-signed device identity;
- capability claims checked against server-side allowlists;
- a closed scope set;
- a separate closed protocol for execution workers.

Heniochos's scope set should be generated from code, so docs cannot drift (FND-P3-008).
**Outline delta:** CONFIRMS landscape §2 row *OpenClaw* ("WS control plane, device nodes").

### F23 — Control-plane mutations return typed uncertain outcomes and are never auto-replayed

**Claim:** For local administrative commands routed to the owning Gateway, the CLI distinguishes three outcomes:
- `OWNER_UNAVAILABLE`;
- `OWNER_REFUSED`: dispatch did not occur, or the server refused before mutation, carrying `details.mutationAccepted: false`;
- `OUTCOME_UNKNOWN`: "a dispatched operation may have taken effect".

"None of these states triggers local fallback or automatic replay." The audit ledger records an outbound send whose adapter returns no platform identity as `unknown`, "because the external side effect cannot be disproved".
**Status:** VERIFIED (docs at pin)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/versioning.md#L109-L123`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L58-L63`.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the CLI side of this routing was not read in code.
**Implication for the spec:** For R3 and the `server` part, adopt a three-way outcome (unavailable, refused before mutation, outcome unknown) for every boundary-crossing control operation. Never auto-replay an unknown outcome (REQ-POS-316). This complements pi-durable's `interrupted` (F9) and P2's `TOOL_OUTCOME_UNKNOWN`.
**Outline delta:** EXTENDS meta-plan §5 (effects and typed outcomes).

### F24 — Device nodes are capability hosts whose declared caps, commands and permissions are claims, and pairing approval escalates with command risk

**Claim:** A node is a companion device (macOS, iOS, watchOS, Android or headless) that connects with `role: "node"` and exposes `node.invoke` commands. The Gateway enforces three rules:
- the `caps`, `commands` and `permissions` a node declares are "claims", and the Gateway "enforces server-side allowlists";
- plugin and MCP tool descriptors published by a node must name a command in its approved allowlist, and are removed on disconnect;
- approving a pairing needs `operator.pairing`, plus `operator.write` for ordinary commands, plus `operator.admin` when `system.run`, `browser.proxy`, `fs.listDir` or exec-approval commands are declared.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/nodes/index.md#L13-L13`, `openclaw/openclaw@0f46faecf63c:docs/nodes/index.md#L25-L25`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L345-L352`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L420-L430`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L395-L403` and `openclaw/openclaw@0f46faecf63c:src/infra/node-pairing-authz.ts#L21-L30`.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** none found.
**Implication for the spec:** For U4 and the `identity`/`authority` parts, remote capability hosts publish claims, the server holds the allowlist, and the scope required to approve a host grows with the riskiest declared command (REQ-POS-320). This is directly reusable for Heniochos remote sandboxes and device participants.
**Outline delta:** EXTENDS landscape §2 row *OpenClaw* ("device nodes").

### F25 — The audit ledger RPC is a metadata-only, bounded, best-effort activity view, and says so

**Claim:** `audit.activity.list` (scope `operator.read`) returns a newest-first cursor-paged union of `agent_run`, `tool_action`, `inbound_message` and `outbound_message` events. They have `schemaVersion: 1`, monotonic `sequence`, closed status and outcome enums with correlated terminal codes, `redaction: "metadata_only"`, and HMAC pseudonyms for message identities. The ledger keeps 30 days and at most 100,000 rows. It stores no prompts, bodies, tool arguments, results or raw errors. Recording is on by default and message recording is off by default. Its write queue "may drop records on saturation … so this surface is not a lossless compliance archive". `audit.run.inspect` returns decision receipts for one execution.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L14-L28`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L38-L48`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L67-L82`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L89-L92`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/ledgers.md#L104-L121`.
- `openclaw/openclaw@0f46faecf63c:src/audit/audit-event-store.ts#L43-L44` (`AUDIT_EVENT_RETENTION_MS = 30 days`, `AUDIT_EVENT_MAX_ROWS = 100_000`). Identical at the v2026.10.5 tag.
- `openclaw/openclaw@0f46faecf63c:src/gateway/methods/core-descriptors.ts#L139-L139` (method, `operator.read`, since `2026.7`).
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the queue-drop behaviour was not traced in code (`audit-event-writer*.ts` not read).
**Implication for the spec:** The OpenClaw "ledger" is an audit *projection*, not a run ledger in the Heniochos sense (A3 `ledger`). Heniochos should keep the two distinct. Take three properties for the `trace` audit view (REQ-POS-315):
- an explicit lossless/lossy declaration;
- metadata-only by default, with keyed pseudonyms;
- closed terminal enums that include `unknown` for undisprovable external effects.
**Outline delta:** EXTENDS landscape §2 row *OpenClaw* ("audit ledger RPCs" from the brief): a bounded metadata view, not a durable event log.

### F26 — Multi-agent routing: isolated per-agent state, deterministic most-specific bindings, no arbitrary dispatch of unbound traffic, and bounded sub-agents

**Claim:**
- *State.* Each agent has its own workspace, state directory (`agentDir`) and SQLite session store. The workspace is "the default cwd, not a hard sandbox".
- *Routing.* Bindings resolve most-specific-first, and the first match in config order wins within a tier. With several agents and no explicit owner, an unbound message "is not given to an arbitrary first-listed agent". It is left undispatched, or dead-lettered after the retry limit.
- *Sub-agents.* Sub-agents run in their own session and announce results back to the requester. They get no session or message tools by default. Defaults are depth 5, 8 concurrent per controller session and 5 children per agent.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/concepts/multi-agent.md#L17-L21` and `openclaw/openclaw@0f46faecf63c:docs/concepts/multi-agent.md#L44-L46`.
- `openclaw/openclaw@0f46faecf63c:docs/concepts/multi-agent.md#L317-L320`.
- `openclaw/openclaw@0f46faecf63c:docs/tools/subagents.md#L12-L22`.
- `openclaw/openclaw@0f46faecf63c:src/config/agent-limits.ts#L19-L30`. Identical at the v2026.10.5 tag.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** budget (token or cost) attenuation for sub-agents was not found. The cost note recommends configuring a cheaper sub-agent model (subagents.md L24-L33).
**Implication for the spec:** For W1 and W3 (`fleet`):
- deterministic, most-specific routing with no implicit owner;
- per-agent state isolation;
- default depth and fan-out limits (REQ-POS-321, REQ-POS-322).

Budget attenuation remains a Heniochos addition (P2 REQ-POS-216).
**Outline delta:** EXTENDS landscape §2 row *OpenClaw* ("multi-agent routing").

### F27 — Sandboxing is off by default and strict when on; host exec defaults to full; plugins are trusted in-process code

**Claim:**
- *Sandbox.* `agents.defaults.sandbox.mode` resolves to `"off"`. When enabled, the backend defaults to Docker with `network: "none"` and `workspaceAccess: "none"`.
- *Host exec.* `exec.security` defaults to `full` for gateway and node hosts (`deny` for sandbox hosts). `exec.ask` defaults to `off`, and `askFallback` to `deny`. `tools.elevated` explicitly runs `exec` outside the sandbox. Tool deny policies apply before sandbox rules.
- *Plugins.* "Plugins/extensions are loaded in-process with the Gateway and are treated as trusted code"; installing them runs code.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:src/agents/sandbox/config.ts#L232-L235` and `openclaw/openclaw@0f46faecf63c:src/agents/sandbox/config.ts#L101-L101`. Identical at the v2026.10.5 tag.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/sandboxing.md#L9-L12`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/sandboxing.md#L64-L66`.
- `openclaw/openclaw@0f46faecf63c:docs/tools/exec-approvals.md#L257-L275` and `openclaw/openclaw@0f46faecf63c:docs/tools/exec-approvals.md#L283-L287`.
- `openclaw/openclaw@0f46faecf63c:SECURITY.md#L267-L273`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/security/tool-permissions.md#L74-L77`.
- `openclaw/openclaw@0f46faecf63c:README.md#L79-L81`.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** DM channels pair unknown senders by default (README L79), which is an inbound-trust control, not tool containment.
**Implication for the spec:** The patterns to take for S1, S3 and S6 are that, once enabled, the sandbox is network-none and workspace-none, and that tool deny comes before sandbox. Avoid the main-session host default. Any escape hatch (OpenClaw's `elevated`) must be a per-call authority grant on the ledger, and a sandbox can never re-enable a denied tool (REQ-POS-323).
**Outline delta:** EXTENDS landscape §4 row *OpenClaw* ("Sandbox (enforced)"): opt-in.

### F28 — Loop limits are wall-clock and loop-shape only: a 48 h run timeout, a 1,800 s exec timeout and repetition guards; no token or cost ceiling

**Claim:** OpenClaw bounds a run with:
- a 48 h default timeout (`agents.defaults.timeoutSeconds`, where `0` means unlimited);
- a 1,800 s default exec timeout;
- repeated-tool-error and critical-tool-loop guards that persist across retries;
- at most 3 overflow compactions.

No run-level token or monetary ceiling was found.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:src/agents/timeout.ts#L13-L14`. Identical at the v2026.10.5 tag.
- `openclaw/openclaw@0f46faecf63c:src/agents/exec-tool-timeout.ts#L6-L8`.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/src/types.ts#L188-L196`.
- `openclaw/openclaw@0f46faecf63c:src/agents/agent-compaction-constants.ts#L1-L16`.
- `git grep -n -E 'maxCost(Usd)?|costLimit|budgetUsd|spendLimit|maxCostUsd|costCeiling' -- 'src/**/*.ts'` (non-test) gives 11 hits. All are byte-size "cost" in `chat-history-response-page.ts` or generated config metadata.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** usage snapshots and quota reporting exist (harness `fetchUsageSnapshot`, types.ts L686-L694), but they report usage and do not enforce limits.
**Implication for the spec:** This is the third competitor without a cost ceiling (after DSH in P2 and pi in F3). It strengthens REQ-POS-200 and REQ-POS-303. Adopt loop-shape guards (repeated identical tool errors) as a separate `budget` dimension.
**Outline delta:** EXTENDS meta-plan §5 row 4.

### F29 — Persistence is SQLite-first, with fenced, compare-and-swap worker transcript commits

**Claim:**
- *Store.* Session rows and active transcript history live in a per-agent SQLite database. JSONL transcripts are legacy migration inputs, archives and exports. The repository rule is "State and caches: SQLite, not new JSON/JSONL/sidecar stores".
- *Worker commits.* Remote worker transcript commits use owner-epoch fencing, a gateway-owned session binding, base-leaf compare-and-swap and durable sequence replay. The gateway generates entry and parent ids.
**Status:** VERIFIED (docs at pin)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/concepts/agent.md#L96-L104`.
- `openclaw/openclaw@0f46faecf63c:AGENTS.md#L63-L63`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/protocol/handshake.md#L288-L291`.
- `openclaw/openclaw@0f46faecf63c:docs/openclaw-agent-runtime.md#L49-L60`: state paths.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** the session writer and SQLite schemas were not read (§What I did not examine).
**Implication for the spec:** For R1 and R4, accept writes from remote executors only through a fenced, compare-and-swap commit with server-minted ids (REQ-POS-329). The SQLite-versus-JSONL choice is R1's to make; OpenClaw's migration away from JSONL is evidence for a queryable store with JSONL as the interchange format.
**Outline delta:** EXTENDS meta-plan §5 (ledger store).

### F30 — OpenTelemetry export uses GenAI semantic conventions, with an explicit opt-in to the latest experimental revision; content is off by default

**Claim:** The bundled `diagnostics-otel` plugin depends on `@opentelemetry/semantic-conventions` 1.43.0. It emits `gen_ai.operation.name`, `gen_ai.request.model` and `gen_ai.system`, or `gen_ai.provider.name` when `OTEL_SEMCONV_STABILITY_OPT_IN` includes `gen_ai_latest_experimental`. An opaque CLI or app-server turn is labelled `invoke_agent`, separate from per-request `chat`. Raw model and tool content is not exported by default.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:extensions/diagnostics-otel/package.json#L24-L24`.
- `openclaw/openclaw@0f46faecf63c:extensions/diagnostics-otel/src/service-constants.ts#L37-L38`.
- `openclaw/openclaw@0f46faecf63c:extensions/diagnostics-otel/src/service-genai-attributes.ts#L16-L33` and `openclaw/openclaw@0f46faecf63c:extensions/diagnostics-otel/src/service-genai-attributes.ts#L151-L164`.
- `openclaw/openclaw@0f46faecf63c:docs/gateway/opentelemetry/privacy-and-trace-context.md#L47-L47`.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** none.
**Implication for the spec:** For T1, label hosted black-box turns `invoke_agent` and native requests `chat`, so their latencies are never conflated. This matches A3 F9 (facts reported by a black box differ from facts Heniochos gated). Gate the semconv revision through the standard OTel opt-in variable and record it (REQ-POS-314).
**Outline delta:** EXTENDS landscape §4 row *OpenClaw* ("Tracing / audit").

### F31 — Prompt-prefix stability is a repository invariant with a dedicated test

**Claim:** OpenClaw's repository rules require two things:
- Within a session, tool definitions, the system prompt and earlier history depend only on session and config facts, and history only appends. Per-turn facts go in that turn's message, and any change that reaches a provider request must keep `agent-tools.prefix-stability.test.ts` green.
- The same tool-result text cap applies before the first request and at persistence, "so subsequent turns replay the same bounded text".
**Status:** VERIFIED (rule and documentation; the test file exists, but it was not read)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:AGENTS.md#L22-L22` and `openclaw/openclaw@0f46faecf63c:AGENTS.md#L67-L67`.
- `openclaw/openclaw@0f46faecf63c:docs/reference/prompt-caching.md#L42-L51` and `openclaw/openclaw@0f46faecf63c:docs/reference/prompt-caching.md#L53-L61`.
- `ls src/agents/agent-tools.prefix-stability.test.ts` resolves.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** none. pi reaches the same goal by appending MCP summary changes instead of rewriting declarations (F10).
**Implication for the spec:** For K2, prefix stability becomes a testable kernel property: a conformance test fails when an earlier provider-visible byte changes outside compaction (REQ-POS-324).
**Outline delta:** EXTENDS P2 REQ-POS-205 (stable → volatile ordering) with a byte-stability test.

### F32 — Protocol roles: ACP server bridge and ACP client (acpx), MCP server and client (official SDK), OpenAI-style HTTP APIs and the Codex app-server

**Claim:** OpenClaw plays these protocol roles:
- *ACP server:* `openclaw acp` bridges ACP on stdio to Gateway sessions ("not a full ACP-native editor runtime").
- *ACP client:* it runs external harnesses (Codex, Claude Code, Gemini) through `acpx` 0.19.4, with `@agentclientprotocol/sdk` 1.8.0 in the root manifest.
- *MCP server and client:* `openclaw mcp serve` exposes channel conversations, and OpenClaw keeps a registry of outbound MCP servers, using `@modelcontextprotocol/sdk` 1.32.1.
- *Others:* it hosts the Codex app-server as a harness and offers OpenAI-compatible and OpenResponses HTTP APIs.
**Status:** VERIFIED (manifests and docs); the negotiated MCP and ACP revisions were not checked in SDK code
**Evidence class:** inspected-code (manifests), official-docs (docs at pin)
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/cli/acp.md#L9-L23`.
- `openclaw/openclaw@0f46faecf63c:docs/cli/mcp.md#L9-L15`.
- `openclaw/openclaw@0f46faecf63c:package.json#L2334-L2334`, `openclaw/openclaw@0f46faecf63c:package.json#L2349-L2349`, `openclaw/openclaw@0f46faecf63c:package.json#L2437-L2437`.
- `openclaw/openclaw@0f46faecf63c:docs/concepts/agent-runtimes.md#L46-L54` (Codex surfaces, ACP adapter).
- `docs/gateway/openai-http-api.md` and `docs/gateway/openresponses-http-api.md` exist (file listing only).
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** none.
**Implication for the spec:** For H1 and H2, OpenClaw can be hosted as an ACP participant through `openclaw acp`, or driven through Gateway WS v4. `acpx` (§6) is a candidate reference ACP client (REQ-POS-328).
**Outline delta:** EXTENDS landscape §2 row *OpenClaw* with ACP and MCP roles.

### F33 — OpenClaw's embedding seam is its protocol, not its libraries: the loop is private, and the published packages are the protocol, the client and model adapters

**Claim:** OpenClaw tells embedding hosts to "supervise the installed `openclaw` executable, use the Gateway WebSocket protocol as its control plane, and treat the child process as a replaceable runtime". Of 24 workspace packages, only `@openclaw/ai` ("Reusable model provider adapters and streaming runtime"), `@openclaw/gateway-protocol` and `@openclaw/gateway-client` are public. `@openclaw/agent-core` is private.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), local-measurement
**Evidence:**
- `openclaw/openclaw@0f46faecf63c:docs/gateway/embedding.md#L10-L13`.
- Publish status: `node -p` over `packages/*/package.json`, recorded in `P3_artifacts/measurements.md`.
- `openclaw/openclaw@0f46faecf63c:packages/agent-core/package.json#L1-L4`.
**Retrieved:** 2026-10-20T23:21:44Z–2026-10-20T23:31:34Z
**Counter-evidence:** in-process embedding exists for plugins (`openclaw/plugin-sdk/*`), but plugins run inside OpenClaw, not the reverse.
**Implication for the spec:** OpenClaw chose a *process plus protocol* boundary over library embedding. A hand-rolled harness therefore cannot adopt OpenClaw's loop or registry as parts. Its versioned protocol is the reusable asset. Heniochos should offer both modes, library parts *and* a protocol-fronted server, without making the server the only route (H7; §4).
**Outline delta:** EXTENDS OL-036.

### F34 — oh-my-pi is a second pi-derived product that forked rather than embedded

**Claim:** `can1357/oh-my-pi` (A2 PIN-080, MIT) describes itself as "Fork of Pi by @mariozechner … rewritten as a coding-first surface". It is a Bun workspace named `omp`, with native Rust crates.
**Status:** VERIFIED (self-description; vendor-claim)
**Evidence class:** vendor-claim (README at the manifest pin, fetched via the forge API)
**Evidence:** `gh api "repos/can1357/oh-my-pi/contents/README.md?ref=d24971e3fc35fbe69f451c6a8a20cfe7f540a66f"`, decoded. README lines 22, 133, 569 and 585 say "Fork of Pi" and "Originally built on … Pi". `package.json` at the same ref has `"name": "omp"` and Bun workspaces. Fetched 2026-10-20T23:30:31Z.
**Retrieved:** 2026-10-20T23:30:31Z
**Counter-evidence:** the code was not read, so whether any `@earendil-works/*` package is still consumed is unverified (`package.json` shows none at top level).
**Implication for the spec:** Two of the most visible pi-derived products forked. Together with F17 and F18, this is the empirical base for §4.
**Outline delta:** EXTENDS OL-013 (discovery; resolves the A2 PIN-080 "pi-derived per name; unverified" note).

### F35 — Derivation: the "product on a published loop SDK" pattern ends in a fork unless seams are stable, host-overridable and policy-neutral

**Claim:** pi exposes clean, injectable seams (F2), and it was still forked by its two most visible downstream products (F17, F34). The causes visible in the evidence are three:
- API churn under a "minor = breaking" policy (F18);
- duplicated policy layers (F18, nested retry);
- host needs that the public seams did not cover (F19).

A library of parts avoids the same outcome only if each part ships the four properties below.
**Status:** VERIFIED (as a derivation over the cited findings)
**Evidence class:** derivation
**Evidence:**
1. *Seam stability.* An embedder tracks every breaking change (39 release-note lines over 22 releases, F18). A part whose seams change in minors pushes the embedder towards vendoring. So parts need semver-major breaking changes and dated deprecation windows; OpenClaw applies this to its own harness contract (F20).
2. *Policy neutrality.* When a part embeds a policy the host also implements, such as retry, the two layers compound side effects (F18). So every policy inside a part must be either injectable or switchable off, and observable.
3. *Host-overridable decisions.* OpenClaw's additions (F19) are all *decision points*: batch admission, turn completion, deferred hydration and outcome observation, not new behaviour. So the kernel should expose decisions as typed seams with defaults, rather than hard-coding them.
4. *Process-boundary alternative.* When library embedding fails, products fall back to process plus protocol (F33, F14). So each Heniochos part should also be reachable across a versioned protocol, which is what `server`/`expose` already plan.

Counter-check: Mastra-style frameworks (P1) and DSH (P2) do not show this fork pattern in the evidence read, but neither has a comparably prominent downstream product. The derivation therefore rests on two cases plus their mechanisms.
**Retrieved:** 2026-10-20T23:31:34Z
**Counter-evidence:** OpenClaw's stated reason for the fork is not recorded beyond "internalize … remove legacy package dependencies" (F17). Other motives, such as performance (worker pools), ownership or licensing clarity, cannot be excluded.
**Implication for the spec:** These are U1 and K7 obligations on every part: REQ-POS-325 (stability policy), REQ-POS-326 (host decision seams), REQ-POS-327 (policy neutrality and switchable retry).
**Outline delta:** EXTENDS OL-036 (H7) and meta-plan thesis T10 (library of parts): *supports* T10 if the four properties are specified, and *weakens* it if they are not.

## 4. Embedding-pattern analysis

**Question:** what does "product built on a published loop SDK" teach the Heniochos library-of-parts design (A3 §5; OL-036/H7)?

### 4.1 The case history

```mermaid
timeline
  title pi as a published loop SDK, and what its products did
  2026-01 : OpenClaw pins and patches @mariozechner/pi-ai 0.45.7 (F18)
  2026-02 : OpenClaw realigns runner and typings to pi 0.51 and bumps all four pi packages to 0.54 (F17, F18)
  2026-04 : OpenClaw renames compaction events to track pi-coding-agent 0.66.1 (F18)
  2026-05-22 : OpenClaw internalizes the pi runtime, disables the nested pi auto-retry, keeps pi-tui (F17, F18)
  2026-08 : pi 0.84 promotes AgentHarness and v4 lane sessions into agent-core (CHANGELOG)
  2026-09 : pi 0.87 replaces shouldStopAfterTurn with finishTurn and prepareRequest (F2)
  2026-10-01 : pi 1.0 strips agent-core to the loop; durability moves to experimental pi-durable (F1, F9)
  2026-10-20 : pins - OpenClaw agent-core still carries the pre-0.87 API plus host hooks (F19); oh-my-pi is also a fork (F34)
```

### 4.2 Embedding modes observed

| Mode | pi offers | OpenClaw offers | Adoption cost for a hand-rolled harness |
|---|---|---|---|
| Loop library (in process) | `pi-agent-core`: injected `StreamFn`, projection, decision hooks (F1, F2) | none (`agent-core` is private, F33) | low to adopt; high to *track* under "minor = breaking" (F18) |
| Product SDK (in process) | `pi-coding-agent` `createAgentSession` (F14) | plugin SDK, *inside* OpenClaw only | brings the product's resource discovery, trust and session store |
| Child process plus stdio protocol | RPC JSONL, JSON events (F14) | `openclaw acp` (ACP bridge) (F32) | language-neutral; events must be lifted into the host ledger |
| Supervised service plus network protocol | none (CBOR server removed, F14) | Gateway WS v4 with versioned schemas (F22, F33) | most stable; coarsest-grained |
| Standalone utility parts | `pi-codemode`, `pi-telemetry`, `pi-mcp`, `pi-ai` (F10–F12) | `@openclaw/ai`, gateway client and protocol | cheapest; most "library of parts"-shaped |

### 4.3 Lessons, mapped to Heniochos parts

1. **The kernel is the part most likely to be forked, so its seams are its product** (F17, F19, F35). Every OpenClaw addition was a host *decision point* missing from pi's public seams. *Heniochos:* the `kernel` and `contracts` parts expose typed decision seams with defaults: request preparation, turn finish, batch admission, turn-completion override, deferred-tool hydration, post-outcome observation and loop guards (REQ-POS-300, REQ-POS-326).
2. **Seam stability is a requirement, not a courtesy** (F18). *Heniochos:* `distribution` and U1 commit to semver-major-only breaking changes on seam packages, a dated deprecation window, and a machine-checked public-API report per part (REQ-POS-325).
3. **Parts must not smuggle in policy the host also owns** (F18, nested retry). *Heniochos:* retry, compaction triggers, persistence and telemetry inside any part are injectable or switchable off, and each attempt is observable (REQ-POS-327).
4. **Durability belongs in its own part, behind the loop** (F1, F9). pi's own trajectory, with durability moved out of agent-core into `pi-durable` (which does not even depend on agent-core), matches A3's `ledger`/`effects` split from `kernel`. *Heniochos:* keep `effects` and `ledger` adoptable without the kernel, and the kernel adoptable with an in-memory ledger.
5. **Small utility parts survive; large ones get forked** (§4.2). The pi packages that remained cleanly reusable are dependency-free utilities (codemode, telemetry, mcp). *Heniochos:* prefer many narrow parts over one batteries-included runtime. A3 F12's package-per-part candidate is supported.
6. **Offer a protocol boundary as well as library parts** (F33, F35). When in-process embedding fails, products fall back to process plus protocol. *Heniochos:* the `server`/`expose` composition fronts the same parts with a versioned, negotiated protocol (REQ-POS-319). It is never the *only* adoption path (H7).
7. **Product-specific defaults stay in compositions, never in parts** (F7, F27). pi's no-sandbox default and OpenClaw's sandbox-off default are product choices that became visible "defaults" of the SDK. *Heniochos:* safe defaults (sandbox on, budgets on) live in the `reference-agent` and `sdk` compositions. Parts take explicit configuration and fail closed when it is missing.

**Thesis T10 (library of parts):** *supported*, conditional on lessons 1–3 being specified as U1/K7 acceptance criteria. Without them, the pi evidence predicts that a Heniochos part will be forked by its first serious host.

## 5. Assessment: steal / avoid / integrate

**OL-060 verdict for pi (pi-mono): compete + host + integrate (selected parts).**
- *Compete:* pi is an L2–L4 harness and SDK in Heniochos's space.
- *Host:* drive the CLI as a participant through RPC mode, or JSON mode for one-shots (F14).
- *Integrate (evaluate):* `pi-codemode` for K3's code-mode tool (F11), `pi-ai` as a candidate model-adapter backend for K4 (not audited here), and `pi-telemetry`'s conformance-suite pattern (F12).
- *Not a dependency:* `pi-durable` while it is experimental (F9).

**OL-060 verdict for OpenClaw: compete + host.**
- *Compete:* OpenClaw is an L4/L5 personal-agent gateway with a harness registry, fleet-like multi-agent routing and device nodes.
- *Host:* drive it as an ACP participant through `openclaw acp`, or through Gateway WS v4 (F22, F32).
- *Not integrate:* its loop and registry are private (F33).

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 1 | Injectable stream, projection, `prepareRequest`/`finishTurn` typed decisions | steal | kernel, contracts | F2 | K1 |
| 2 | Prompt and tool declarations recorded in the transcript, with tool-set deltas | steal | context, ledger | F2 | K2, R1 |
| 3 | Fail every tool call of a `length`-truncated response | steal | kernel, tools | F3 | K1, K3 |
| 4 | Budget-less loops (pi, OpenClaw) | avoid: budgets are envelope invariants; ship a turn-finish adapter for foreign loops | budget | F3, F28 | K1 |
| 5 | Nested tool calls re-enter the same validation, hooks and authority with a parent call id | steal | tools, authority | F4, F11 | K3, S3 |
| 6 | Whole-batch serialisation when one tool is sequential | avoid: per-call classifier (P2) | tools | F4 | K3 |
| 7 | Background compaction, per-model overrides, `stale` summaries | steal | context | F5 | K2 |
| 8 | No default bash timeout | avoid | tools | F6 | K3 |
| 9 | No permission system; trust gates resources only; project file can widen sandbox | avoid | authority, sandbox | F7 | S1, S3 |
| 10 | Sandbox as a replaceable tool decorator (sandbox-runtime example) | steal pattern | sandbox | F7 | S1 |
| 11 | Emit-then-persist session ordering (CLI) | avoid: publish after commit | ledger | F8 | R1 |
| 12 | Effect sandwich, two-key replay rule, `interrupted`/`abandoned`, `requestId`, crash-loop parking, storage conformance suite | steal | effects, ledger, testkit | F9 | R1, R3, L7 |
| 13 | MCP exposure modes (direct, deferred with search, codemode, hidden) | steal | tools, instructions | F10 | K3 |
| 14 | Hand-rolled MCP client one revision behind the standards pin | avoid: track the pinned revision, record the negotiated one | tools, interop | F10 | K3, H2, X5 |
| 15 | `pi-codemode` (QuickJS WASM, tools-only capability) | integrate (evaluate) | tools | F11 | K3 |
| 16 | Vendor-neutral telemetry contract with explicit context and adapter conformance suite | steal | trace | F12 | T1 |
| 17 | Pi-owned metric names without a semconv adapter | avoid: ship the GenAI semconv projection | trace | F12, F30 | T1 |
| 18 | Paired containerised docs-lift evals | steal pattern | experiments, evals | F16 | E1, E3 |
| 19 | In-process trusted extensions and plugins (pi, OpenClaw) | avoid | trust, compose | F13, F27 | S6, K7 |
| 20 | Event taxonomy (~35 hooks) as a coverage checklist | steal | compose | F13 | K7 |
| 21 | Product on an unstable loop SDK ends in a fork | avoid: stability policy, host decision seams, policy neutrality | all parts, distribution | F17–F19, F35 | U1, K7 |
| 22 | Host-only hooks from OpenClaw's fork (batch admission, completion override, deferred hydration, post-outcome, repetition guard) | steal | kernel | F19 | K1 |
| 23 | Harness registry with capability declarations, refusal before invocation, no fallback for explicit runtimes, no cross-runtime replay | steal | hosting | F20 | H1 |
| 24 | Per-surface runtime-ownership matrix; native tools gated by a pre-tool relay | steal | hosting, authority | F21 | H1, H3 |
| 25 | Gateway handshake: challenge-signed device, min/max, N-1 device window, closed scopes, claims against allowlists, closed worker protocol | steal | server, identity | F22, F24 | U4, W4 |
| 26 | Docs-listed scope set drifting from code | avoid: generate from code | server | F22 | U4 |
| 27 | Three-way uncertain outcomes; no auto-replay | steal | effects, server | F23 | R3 |
| 28 | Metadata-only audit view with declared lossiness and `unknown` outcomes | steal (as a projection, not the ledger) | trace | F25 | T1, R1 |
| 29 | Deterministic most-specific routing; unbound traffic never auto-assigned | steal | fleet | F26 | W3 |
| 30 | Bounded sub-agent defaults (depth 5, 8 concurrent, 5 children) | steal (plus budget attenuation) | subagents | F26 | W1 |
| 31 | Sandbox off by default; host exec `full`/`ask: off` | avoid | sandbox, authority | F27 | S1, S3 |
| 32 | When sandboxed: network none, workspace none; deny before sandbox | steal | sandbox, egress | F27 | S1, S4 |
| 33 | Fenced, compare-and-swap remote transcript commits with server-minted ids | steal | ledger | F29 | R1, R4 |
| 34 | GenAI semconv with an explicit experimental opt-in; `invoke_agent` versus `chat` | steal | trace | F30 | T1 |
| 35 | Prompt-prefix byte-stability conformance test | steal | context, testkit | F31 | K2, L7 |
| 36 | Host OpenClaw through `openclaw acp` or Gateway WS v4; reference ACP client `acpx` | integrate | hosting, expose | F32 | H1, H2 |
| 37 | Host pi through RPC JSONL or the SDK | integrate | hosting | F14 | H1 |
| 38 | Plain-text tool-call repair for weak models (`tool-call-repair`) | steal (evaluate in the repair stage) | tools, model | §3.2 tools row | K3, K4 |

## 6. Discovered projects (OL-013)

Forge metadata came from `gh api repos/<repo>` and `gh api repos/<repo>/commits/HEAD` at 2026-10-20T23:30:19Z–23:30:25Z. Self-descriptions are `vendor-claim`. The machine-readable copy is `P3_artifacts/discovered-projects.csv`. Two requested names redirected: `steipete/mcporter` → `openclaw/mcporter`, and `anthropic-experimental/sandbox-runtime` → `anthropics/sandbox-runtime`.

| repo@sha | reported licence | role (source) | suggested owner |
|---|---|---|---|
| `can1357/oh-my-pi@d24971e3fc35` (A2 PIN-080 pin; HEAD was `10b9b493f424` at probe) | MIT | "Coding agent with the IDE wired in"; README: fork of pi (F34) | P12 screen (pi-fork competitor; OL-001) |
| `openclaw/acpx@afc076b50177` | MIT | "Headless CLI client for stateful Agent Client Protocol (ACP) sessions"; OpenClaw pins `acpx` 0.19.4 (F32) | H2 (reference ACP client) |
| `openclaw/mcporter@ffeb6f0d4a1d` | MIT | "Call MCPs via TypeScript, masquerading as simple TypeScript API. Or package them as cli." | K3 or P12 screen (MCP-as-code) |
| `openclaw/clawhub@4a4ad1634c9e` | MIT | "Skill + Plugin Registry for OpenClaw" | U5 or S6 (registry and trust precedent) |
| `earendil-works/gondolin@0705083ebf71` | Apache-2.0 | "Experimental Linux microvm setup with a TypeScript Control Plane as Agent Sandbox"; pi's recommended isolation (README L94) | S2 screen |
| `anthropics/sandbox-runtime@c40cf14a65d0` | Apache-2.0 | OS-level filesystem and network restrictions for arbitrary processes; used by pi's sandbox example at 0.0.26 (F7) | S1 (probably already catalogued; check) |
| `earendil-works/pi-chat@9adbd29b40ee` | Apache-2.0 | no forge description; pi README: "For Slack/chat automation and workflows" (`earendil-works/pi@22dc6c26f3c5:README.md#L86-L86`) | P12 (low priority) |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does it implement each standard vertical slice, and what does that imply for Heniochos parts? | §2.2 (pi: 9/9 examined), §3.2 (OpenClaw: 5 examined, 4 partial), F1–F33, §5 | answered. OpenClaw's loop, context, tools and persistence slices are partial(timebox) because `src/` has 13k files; their verdicts rest on the agent-core fork, constants and in-repo docs |
| 2 | Which pi-agent-core seams enable hand-rolled harnesses, and what changed since the 2026-08 study? | F1, F2, F4, §2.3 (D1–D14), F9–F16 | answered |
| 3 | How does OpenClaw embed pi and run its harness registry, gateway WS protocol, device nodes, multi-agent routing and audit ledger RPCs? | F17–F26, F32, F33 | answered, with the premise corrected: OpenClaw no longer embeds pi (F17) |
| 4 | What does "product built on a published loop SDK" teach the library-of-parts design? | §4, F35, REQ-POS-325 to REQ-POS-327 | answered (a derivation over two fork cases) |

Acceptance checks:
- Pinned at A2 SHAs (PIN-005, PIN-006, PIN-095, PIN-047, PIN-080). `check-citations` reports no FAIL.
- All nine slices are covered for both projects; OpenClaw has four `partial(timebox)` slices with reasons.
- The steal / avoid / integrate list is mapped to A3 parts (§5).
- The deliverables are the dossier with refresh deltas (§2.3) and the embedding-pattern analysis (§4).

## What I did not examine

- **pi, not read:** `pi-ai` provider modules and the model catalogue; `pi-tui`; `pi-env`'s Rust daemon and protocol docs; `chord` internals; pi-durable source beyond `harness/tool.ts` and `harness/agent.ts`, including storage atomicity, the `requestId` path and the scheduler; `pi-codemode` VM and worker enforcement; `pi-evals` runner code; `docs/containerization.md`; the coding-agent RPC command set (`rpc-commands.md`); and all tests. *Disposition:* deferred to K4 (`pi-ai`), K3 (codemode, MCP), R1/R3 (pi-durable code paths, open question 4) and S2 (`pi-env`, Gondolin).
- **OpenClaw, not read:** `src/agents/embedded-agent-runner/run/` (172 files: attempt loop, failover, retries); the compaction algorithm; tool definitions and the tool-policy engine; the session writer and SQLite schemas; the native-hook relay code; the Codex harness plugin source (`extensions/codex`); channel plugins; the native apps (`apps/`); the Control UI; the worker runtime; the ClawHub client; the audit writer queue; and tests. *Disposition:* out of scope for the unit questions or below the slice timebox. H1/H3 should read the Codex harness and the relay (open question 3); R1 the session writer; W3 the routing code.
- **Runtime behaviour:** nothing was built or run, so the sandbox defaults, the relay gating and the pi-durable crash recovery are static readings. *Disposition:* observation obligation OBS-P3-002 (pi-durable maturity) and open question 3.
- **SDK internals:** the MCP revision negotiated by `@modelcontextprotocol/sdk` 1.32.1 and the ACP revision of `@agentclientprotocol/sdk` 1.8.0 / `acpx` 0.19.4. *Disposition:* deferred to H2 (open question 1).
- **Cloudflare `PiHarness`** (named in landscape §2 row *pi*): not examined. *Disposition:* P12 or the unit that owns Cloudflare (out of scope here).
- **Discovered projects:** only metadata, plus oh-my-pi's README and `package.json`. *Disposition:* P12 screens (§6).

## Open questions

1. Which MCP revision does OpenClaw's `@modelcontextprotocol/sdk` 1.32.1 negotiate, and do `@agentclientprotocol/sdk` 1.8.0 and `acpx` 0.19.4 implement ACP v1 as pinned? Resolver: H2.
2. When will `pi-mcp` add MCP `2026-07-28` to `SUPPORTED_PROTOCOL_VERSIONS`, and does anything break against a `2026-07-28`-only server? Resolver: K3 and X5 (OBS-P3-001).
3. Does OpenClaw's native-hook relay gate *every* Codex native tool call through OpenClaw approvals, or only fork and side-question paths? Resolver: H1/H3, by reading `src/agents/harness/native-hook-relay*.ts` or a spike.
4. Does pi-durable's storage code implement the specification's atomicity (invariant 1) and `requestId` dedupe as documented? Is it leaving experimental status? Resolver: R1/R3 (OBS-P3-002).
5. Should K4 evaluate `pi-ai` (MIT, about 45 providers, explicit compat flags) as a model-adapter backend, and should K3 evaluate `pi-codemode`? Resolver: K4 and K3. No operator decision is needed now.
6. Should Heniochos ship an import adapter for pi's JSONL v3 session tree, for hosting continuity? Resolver: H1 (low priority).

No operator decision is required. No §Q row is proposed. The landscape corrections (FND-P3-001, FND-P3-002, FND-P3-003) are coordinator-applied dispositions, not operator questions.

## Spec requirements emitted

All are proposed until synthesis dispositions them.

- REQ-POS-300 — The kernel loop takes its model stream function, message projection, request-preparation hook and turn-finish hook as injected seams. Turn-finish and request-preparation return typed decisions (`end`/`continue`; context, model and reasoning replacement). The kernel links no provider by default and converts any seam throw into a typed failure · fixture-verified · C0 · F2
- REQ-POS-301 — The system prompt and the model-visible tool declarations are recorded as ledger events in the run transcript. Changes to the executable tool set are recorded as added/removed deltas before the next model request, so replay reproduces the exact declared tool set · fixture-verified · C0 · F2
- REQ-POS-302 — When a model response stops for output-length truncation, none of its tool calls executes; each receives a typed `truncated-arguments` error result asking for re-issue · fixture-verified · C0 · F3
- REQ-POS-303 — The `budget` part ships an adapter that enforces step, token, cost and wall-clock ceilings through a foreign loop's turn-finish or request-preparation seam, so a hand-rolled loop on another SDK can adopt Heniochos budgets without the kernel · fixture-verified · C1 · F3, F28
- REQ-POS-304 — Every tool-initiated call (code-mode scripts, MCP bridges, tools calling tools) passes the same validation, authority and hook pipeline as a model-issued call. It carries its parent call id on the ledger, and nesting depth is bounded by a default limit · fixture-verified · C0 · F4, F11, F15
- REQ-POS-305 — Each tool declares a replay policy (`never` | `safe`) that is checkpointed with the call's intent before execution. On recovery the call reruns only if both the stored and the current policy are `safe`; otherwise it settles as typed `interrupted` (may have run) or `abandoned` (never started) · fixture-verified · C0 · F9
- REQ-POS-306 — Run submissions accept an idempotency key: resubmission with the same key returns the original submission and never admits it twice, across restarts · fixture-verified · C0 · F9
- REQ-POS-307 — A task or step that is cut off by process crashes a configurable number of consecutive times (default 5) is parked as blocked with a typed reason and a ledger event, and resumes only on an explicit retry · fixture-verified · C1 · F9
- REQ-POS-308 — The ledger part ships a runner-independent storage-backend conformance suite that every backend, including third-party ones, must pass · fixture-verified · C0 · F9
- REQ-POS-309 — No run state, event or document change is published to observers before its durable commit succeeds; there is no volatile publication path · fixture-verified · C0 · F8, F9
- REQ-POS-310 — MCP tools have a per-server and per-tool exposure policy (direct, deferred behind tool search, code-mode-only, hidden). Changed server summaries are appended to the conversation rather than rewriting earlier declarations · fixture-verified · C1 · F10
- REQ-POS-311 — MCP server tool annotations (`readOnlyHint`, `destructiveHint` and similar) are available to authority policy as inputs but never grant or widen authority on their own · fixture-verified · C0 · F10
- REQ-POS-312 — The code-mode tool runs model-written scripts in an isolate whose only capabilities are the injected tool calls, under a wall-clock limit. The isolate is counted as capability restriction, never as the S1 sandbox · engineered · C1 · F11
- REQ-POS-313 — The `trace` part defines a vendor-neutral span and metric contract with explicit context passing (no ambient context), a no-op default, and an adapter conformance suite. Prompt, completion, argument and result content is excluded unless explicitly enabled · fixture-verified · C0 · F12, F30
- REQ-POS-314 — The OTel adapter emits GenAI semantic conventions at a recorded semconv revision. It selects experimental attributes only through the standard opt-in variable, and it labels black-box hosted turns `invoke_agent` and native model requests `chat` (or the matching operation) · fixture-verified · C1 · F30
- REQ-POS-315 — Any audit or activity view derived from the ledger declares whether it is lossless or lossy and its retention bound. It is metadata-only by default with keyed pseudonyms, and uses closed terminal enums that include `unknown` for external effects that cannot be disproved · fixture-verified · C1 · F25, F23
- REQ-POS-316 — Every boundary-crossing control-plane mutation returns one of: `unavailable`, `refused-before-mutation` (with an explicit not-accepted flag), `outcome-unknown`, or success. An `outcome-unknown` result is never retried automatically · fixture-verified · C0 · F23
- REQ-POS-317 — The hosting registry requires each participant to declare enforceable capabilities (containment, tool-policy exactness, native compaction, auth bootstrap), and core refuses before invocation when a run needs a capability the participant lacks. Explicit selection never falls back, an `auto` fallback is a ledger event, and a started participant's failure is never replayed on another runtime · fixture-verified · C1 · F20
- REQ-POS-318 — Each hosted-participant adapter declares an ownership matrix over loop, thread state, tools, native tools, context, compaction and delivery, recorded on the ledger at run start. Surfaces the participant owns are observed through its events or native hooks, never rewritten · engineered · C1 · F21
- REQ-POS-319 — The Heniochos server protocol negotiates `minProtocol`/`maxProtocol` with a typed refusal, allows a declared N-1 window for named client classes, authenticates devices by signing a server challenge, and authorizes against a closed scope set generated from code · fixture-verified · C1 · F22
- REQ-POS-320 — Remote capability hosts (device nodes, remote sandboxes) declare capabilities and commands as claims checked against server-held allowlists. The scope required to approve a host rises with the riskiest declared command (for example, command execution needs admin) · fixture-verified · C2 · F24
- REQ-POS-321 — Inbound work routing selects an agent by the most-specific matching binding with deterministic tie-breaking, and never assigns unbound traffic to an implicit default agent · fixture-verified · C2 · F26
- REQ-POS-322 — Sub-agent spawning has default depth, per-parent concurrency and per-agent child limits. Aborting or failing a parent aborts its owned children bottom-up, with each child's compensation running before the parent's, and background children are an explicit, recorded boundary · fixture-verified · C1 · F15, F26
- REQ-POS-323 — Sandbox configuration can only be narrowed by workspace or project files, never widened. Running a command outside the sandbox is a per-call authority grant recorded on the ledger. A tool denied by policy cannot be re-enabled by sandbox configuration · fixture-verified · C0 · F7, F27
- REQ-POS-324 — A kernel conformance test asserts prompt-prefix stability: within a run, no provider-visible byte of earlier system prompt, tool declarations or history changes except through a recorded compaction, and tool-result caps are identical before the request and at persistence · fixture-verified · C0 · F31
- REQ-POS-325 — Every part's public seam package follows a stability policy: breaking changes only in a major version, a dated deprecation window for removed members, and a machine-checked public-API report published with each release · engineered · C0 · F18, F35
- REQ-POS-326 — The kernel envelope exposes host decision seams with defaults: tool-batch admission, turn-completion override, deferred-tool hydration, a post-outcome hook that also runs for calls that never executed, and loop-shape guards (repeated identical tool errors) whose state survives retries · fixture-verified · C1 · F19
- REQ-POS-327 — Every policy embedded in a part (retry, failover, compaction trigger, persistence, telemetry export) is injectable or switchable off by the host, and every attempt it makes is a ledger event, so an embedding host never gets nested retries of side effects · fixture-verified · C0 · F18, F35
- REQ-POS-328 — The hosting part provides participant adapters for pi (RPC JSONL child process, or SDK in process) and OpenClaw (ACP bridge `openclaw acp`, or Gateway WS v4) that lift their event streams onto the ledger and route approvals to Heniochos authority · live-executed · C2 · F14, F32
- REQ-POS-329 — Writes from remote executors to a run's transcript are accepted only as fenced commits: owner epoch, compare-and-swap on the base leaf, server-minted entry ids, durable sequence replay, and ownership and expiry rechecked on every call · fixture-verified · C1 · F29

## Proposed register entries

sources.csv:
```csv
SRC-P3-001,https://docs.openclaw.ai/pi,Agent runtime architecture (OpenClaw docs website),OpenClaw Foundation,2026-10-20T23:21:39Z,unversioned website; mirrors openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51 docs/agent-runtime-architecture.md,official-docs,"Website copy; the note cites the in-repo file at the pin, which outranks it"
SRC-P3-002,https://docs.openclaw.ai/gateway/protocol/,Gateway protocol index (OpenClaw docs website),OpenClaw Foundation,2026-10-20T23:26:25Z,doc-schema-version 1,official-docs,"Index page only; detail cited from in-repo docs/gateway/protocol/*.md at the pin"
SRC-P3-003,https://github.com/can1357/oh-my-pi/tree/d24971e3fc35fbe69f451c6a8a20cfe7f540a66f,can1357/oh-my-pi README and package.json at A2 PIN-080,Stencil Labs,2026-10-20T23:30:31Z,can1357/oh-my-pi@d24971e3fc35fbe69f451c6a8a20cfe7f540a66f,vendor-claim,"README and package.json only (gh api contents); HEAD at probe 10b9b493f424933af884ae434f0cb96cd74b48fd"
SRC-P3-004,https://github.com/openclaw/acpx/tree/afc076b501774c6139c9732f5487dc721d5bd757,openclaw/acpx forge metadata,OpenClaw,2026-10-20T23:30:25Z,openclaw/acpx@afc076b501774c6139c9732f5487dc721d5bd757,official-docs,Discovery lead; metadata only (MIT; description vendor-claim)
SRC-P3-005,https://github.com/openclaw/mcporter/tree/ffeb6f0d4a1deda15fdaa71f508817a5dfc2671a,openclaw/mcporter forge metadata,OpenClaw,2026-10-20T23:30:25Z,openclaw/mcporter@ffeb6f0d4a1deda15fdaa71f508817a5dfc2671a,official-docs,"Discovery lead; metadata only (MIT; requested as steipete/mcporter, redirects)"
SRC-P3-006,https://github.com/openclaw/clawhub/tree/4a4ad1634c9ed0b8d15b2b714de2ce32f2e01302,openclaw/clawhub forge metadata,OpenClaw,2026-10-20T23:30:25Z,openclaw/clawhub@4a4ad1634c9ed0b8d15b2b714de2ce32f2e01302,official-docs,Discovery lead; metadata only (MIT; description vendor-claim)
SRC-P3-007,https://github.com/earendil-works/gondolin/tree/0705083ebf7108aa00f5acc0b8ab37c1c145d365,earendil-works/gondolin forge metadata,Earendil,2026-10-20T23:30:25Z,earendil-works/gondolin@0705083ebf7108aa00f5acc0b8ab37c1c145d365,official-docs,Discovery lead; metadata only (Apache-2.0; experimental per description)
SRC-P3-008,https://github.com/anthropics/sandbox-runtime/tree/c40cf14a65d025e3cd27f071f13a73c12b3b1f92,anthropics/sandbox-runtime forge metadata,Anthropic,2026-10-20T23:30:25Z,anthropics/sandbox-runtime@c40cf14a65d025e3cd27f071f13a73c12b3b1f92,official-docs,"Discovery lead; metadata only (Apache-2.0; requested as anthropic-experimental/sandbox-runtime, redirects)"
SRC-P3-009,https://github.com/earendil-works/pi-chat/tree/9adbd29b40ee27ff1decf0fc87cbe180b40924f5,earendil-works/pi-chat forge metadata,Earendil,2026-10-20T23:30:25Z,earendil-works/pi-chat@9adbd29b40ee27ff1decf0fc87cbe180b40924f5,official-docs,Discovery lead; metadata only (Apache-2.0; no forge description)
```

findings.csv:
```csv
FND-P3-001,P3,major,"Landscape §2 rows pi and OpenClaw are stale: OpenClaw internalized (forked) the pi runtime in 2026.5.22 and depends only on pi-tui 1.1.0",open,"F17; brief question 3 premise corrected; already stale at the 2026-08 study date","A1 named-project-coverage; landscape §2 (coordinator)",docs/research/P3_pi_openclaw.md#f17--openclaw-no-longer-embeds-pi-it-internalized-forked-the-pi-runtime-in-2026522-and-keeps-only-pi-tui
FND-P3-002,P3,minor,"Landscape §2 row pi says pi refuses to own MCP; pi now ships its own MCP client (pi-mcp; latest 2025-11-25)",open,F10; study D7 CORRECTS,"landscape §2 (coordinator); K3",docs/research/P3_pi_openclaw.md#f10--pi-now-ships-its-own-mcp-client-with-exposure-modes-2025-11-25-as-its-latest-revision-and-a-typed-refusal
FND-P3-003,P3,minor,"Landscape §4 row pi Durable execution should be ◐ (experimental pi-durable), not ○",open,F9,"landscape §4 (coordinator); R1; R3",docs/research/P3_pi_openclaw.md#f9--pi-durable-is-an-experimental-durable-agent-harness-with-commit-before-show-an-effect-sandwich-replay-policy-idempotent-submissions-and-crash-loop-parking
FND-P3-004,P3,major,"Library-of-parts risk: the most visible products on pi's published loop SDK forked it (OpenClaw; oh-my-pi); parts need seam stability, policy neutrality and host decision seams",open,"F17-F19, F34, F35 derivation","U1; K7 (REQ-POS-325, REQ-POS-326, REQ-POS-327)",docs/research/P3_pi_openclaw.md#4-embedding-pattern-analysis
FND-P3-005,P3,major,"Two more competitor loops (pi, OpenClaw) have no token or cost ceiling; budget part needs a foreign-loop adapter",open,"F3, F28; strengthens FND-P2-001","K1 (REQ-POS-303)",docs/research/P3_pi_openclaw.md#f28--loop-limits-are-wall-clock-and-loop-shape-only-a-48-h-run-timeout-a-1800-s-exec-timeout-and-repetition-guards-no-token-or-cost-ceiling
FND-P3-006,P3,major,"pi-durable is a TS precedent for effects/ledger: effect sandwich, two-key replay rule, requestId idempotency, crash-loop parking, storage conformance suite",open,F9 (experimental; crash-loop guard unreleased at pin),"R1; R3; L7 (REQ-POS-305 to REQ-POS-309)",docs/research/P3_pi_openclaw.md#f9--pi-durable-is-an-experimental-durable-agent-harness-with-commit-before-show-an-effect-sandwich-replay-policy-idempotent-submissions-and-crash-loop-parking
FND-P3-007,P3,major,"OpenClaw harness registry is the hosting precedent: capability declarations, refusal before invocation, no fallback for explicit runtimes, no cross-runtime replay, ownership matrix",open,"F20, F21","H1; H3 (REQ-POS-317, REQ-POS-318)",docs/research/P3_pi_openclaw.md#f20--the-harness-registry-runs-a-versioned-capability-declaring-contract-and-refuses-explicit-runtimes-it-cannot-satisfy
FND-P3-008,P3,minor,"OpenClaw docs list 8 operator scopes as the full closed set; code defines 10 (operator.sessions.read/write); generate scope docs from code",open,F22 CONTRADICTED,"U4 (REQ-POS-319)",docs/research/P3_pi_openclaw.md#f22--the-gateway-ws-protocol-v4-challenge-signed-connect-minmax-negotiation-an-n-1-node-window-three-roles-and-a-closed-scope-set-that-the-docs-under-list
FND-P3-009,P3,minor,"pi-telemetry README says agent-core retains instrumentation; agent-core has none since 1.0.0",open,F12 CONTRADICTED,T1 (informational),docs/research/P3_pi_openclaw.md#f12--pi-telemetry-is-a-vendor-neutral-exporter-less-contract-with-a-conformance-suite-its-readme-overstates-agent-core-instrumentation
FND-P3-010,P3,minor,"pi-mcp offers MCP 2025-11-25 as latest and does not accept the pinned 2026-07-28 revision",open,F10,"K3; H2; X5 (OBS-P3-001)",docs/research/P3_pi_openclaw.md#f10--pi-now-ships-its-own-mcp-client-with-exposure-modes-2025-11-25-as-its-latest-revision-and-a-typed-refusal
FND-P3-011,P3,major,"Default authority postures to avoid: pi has no permission system or sandbox; OpenClaw sandbox off by default and host exec security=full ask=off; both load trusted in-process plugins",open,"F7, F27, F13","S1; S3; S6 (REQ-POS-323)",docs/research/P3_pi_openclaw.md#f27--sandboxing-is-off-by-default-and-strict-when-on-host-exec-defaults-to-full-plugins-are-trusted-in-process-code
FND-P3-012,P3,info,"OL-060 verdicts: pi = compete + host (RPC/SDK) + integrate selected parts (evaluate pi-codemode; pi-ai); OpenClaw = compete + host (openclaw acp or Gateway WS v4), not integrate (loop private)",open,"§5; F14, F32, F33","A1 named-project-coverage; P12; H1",docs/research/P3_pi_openclaw.md#5-assessment-steal--avoid--integrate
FND-P3-013,P3,minor,"Control-plane mutations need typed uncertain outcomes (unavailable / refused-before-mutation / outcome-unknown) with no auto-replay",open,F23,"R3; server (REQ-POS-316)",docs/research/P3_pi_openclaw.md#f23--control-plane-mutations-return-typed-uncertain-outcomes-and-are-never-auto-replayed
FND-P3-014,P3,minor,"Prompt-prefix byte stability should be a kernel conformance test (OpenClaw prefix-stability invariant)",open,F31,"K2; L7 (REQ-POS-324)",docs/research/P3_pi_openclaw.md#f31--prompt-prefix-stability-is-a-repository-invariant-with-a-dedicated-test
```

observation-obligations.csv:
```csv
OBS-P3-001,"Has pi-mcp added MCP 2026-07-28 to SUPPORTED_PROTOCOL_VERSIONS, and has OpenClaw's @modelcontextprotocol/sdk moved past 1.32.1?",K3 with X5,Next standards/landscape delta (X5) or K3 start,"delta-check output for earendil-works/pi and openclaw/openclaw; re-read of packages/mcp/src/protocol/types.ts and root package.json at new SHAs",K3 MCP adapter revision list (not blocking),Addendum to P3 or K3 note,open
OBS-P3-002,"Has pi-durable left Experimental status, and do its storage code paths implement spec invariant 1 (atomic commit) and requestId dedupe; has the crash-loop guard shipped in a release?",R1 with R3,R1 start,"Re-read of packages/durable/src/storage/* and harness scheduler at the then-current pin; git show <release tag>:packages/durable/src/harness/agent.ts for DEFAULT_RESTART_LIMIT",R1/R3 design wording for REQ-POS-305 to REQ-POS-308 (not blocking),R1 note or addendum to P3,open
OBS-P3-003,"Has OpenClaw stabilised AgentHarnessV2 (experimental at pin) and removed the V1 members whose stated removal dates (2026-10-12) have passed?",H1,H1 start,"Re-read of src/agents/harness/types.ts and docs/plugins/sdk-agent-harness.md at the then-current openclaw pin",H1 hosting-registry design (not blocking),H1 note,open
```

resource-log.csv:
```csv
P3,elapsed_minutes,23,,estimate,"P3 worker from 2026-10-20T23:19:38Z (start heartbeat) to 2026-10-20T23:42:29Z (closing sections written); static reading of two repos plus the study pin; no builds; sweeps afterwards not counted",2026-10-20T23:42:29Z
P3,inference_usd,,USD,not-measured,"Agent session for P3; no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-20T23:42:29Z
```
