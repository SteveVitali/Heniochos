# K3 — Tool system, ACI typing and per-model tool surfaces

**Stream:** K · **Kind:** design
**Researched:** 2026-10-22
**Author:** K3 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** K3
**Allocated REQ range:** REQ-KRN-400 … REQ-KRN-499
**Pins:**
- Specifications at a tag or commit:
  - `modelcontextprotocol/modelcontextprotocol@5f5440bb26a62e2cf3440b92da5a667efa03b267` (A2 PIN-086, `spec-pin`, tag `2026-07-28`; clone `~/heniochos-audits/modelcontextprotocol__modelcontextprotocol`, created in this session with `clone-pins.sh`). Read: `docs/specification/2026-07-28/changelog.mdx`, `server/tools.mdx`, `basic/versioning.mdx`, `docs/extensions/tasks/overview.mdx`, `schema/2026-07-28/schema.ts` (Tool, ToolAnnotations). Re-check at K3 start (CONVENTIONS §10): `git ls-remote` at 2026-10-22T22:08:25Z shows no tag after `2026-07-28`; main is at `80041ab0a139`, 346 commits after the pin, none touching `schema/draft` or `docs/specification/draft/server/tools.mdx` (`git log 5f5440bb26a6..80041ab0a139 -- <paths>`, empty).
  - `modelcontextprotocol/ext-tasks@b3d28aceaa6d49f5f92258e3d06b61ad6f111e84` (not in the A2 manifest; default-branch HEAD at 2026-10-22T22:00:55Z, commit 2026-10-20; latest tag `v0.2.2` = `5246bc3d0253`; the repository is also served as `experimental-ext-tasks`; clone `~/heniochos-audits/modelcontextprotocol__ext-tasks`; new row SRC-K3-001). Read: `specification/2026-07-28/tasks.md`.
- Code read at A2 pins (shared clones; HEAD checked against the pin before citing):
  - `modelcontextprotocol/typescript-sdk@46d9c9921b6542e813c1ecc5f9fc964085e8e3bb` (PIN-069; tags `v2.3.1` and `@modelcontextprotocol/client@2.3.1` contain the cited files).
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (PIN-017): code-mode crates, `tools/src/tool_spec.rs`, `apply-patch/src/seek_sequence.rs`.
  - `vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636` (PIN-021): `packages/ai/src/generate-text/parse-tool-call.ts`, `packages/mcp/src/tool/{types,mcp-client}.ts` (`@ai-sdk/mcp` 2.0.80 at the pin).
  - `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd` (PIN-007): `packages/core/src/plugin/tool-input-repair.ts`, `packages/core/src/tool.ts`.
  - `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188` (PIN-030, clone created in this session): `crates/goose/src/agents/mcp_client.rs`, `Cargo.lock`.
  - `NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb` (PIN-028, clone created in this session): `tools/mcp_tool_transport.py`, `tools/mcp_tool.py`.
  - `openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51` (PIN-006): `src/agents/agent-bundle-mcp-runtime.ts`, `package.json`.
  - `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (PIN-005): `packages/mcp/src/protocol/types.ts`.
  - `pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f` (PIN-011, clone created in this session): `uv.lock`, `pydantic_ai_slim/pyproject.toml`.
  - `microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172` (PIN-015, clone created in this session): `python/uv.lock`, `python/packages/core/pyproject.toml`.
  - `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (PIN-016, clone created in this session): `packages/agents-core/src/shims/mcp-server/node.ts`, `pnpm-lock.yaml`.
  - `open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292` (PIN-071): `model/gen-ai/registry.yaml` (tool attributes only).
  - `browserbase/stagehand@bc45be1ab9bcc196c2519b3f09b7b6a40ac60404` (the sha P2 recorded as SRC-P2-006, metadata only there; clone created in this session; default-branch HEAD was `e7804f4b3625` at 2026-10-22T22:15:00Z; new row SRC-K3-002 for the code read). Read: `LICENSE`, `README.md`, `packages/sdk-ts/package.json`, `packages/sdk-ts/src/stagehand.ts`.
- Commits read beyond a pin, for observation readouts only (fetched into the shared clones as objects; HEAD not moved; new rows SRC-K3-003 and SRC-K3-004): `earendil-works/pi@936e5f40aede9327b9142b63506ed2b68bc6b4ac` (default-branch HEAD at 2026-10-22T22:08:25Z) and `openclaw/openclaw@7951d383ff29c37aacf804ef715222e948a8d119` (same probe).
- Citation check: `check-citations.mjs` resolves `modelcontextprotocol/ext-tasks@b3d28aceaa6d` and `earendil-works/pi@936e5f40aede` only once SRC-K3-001 and SRC-K3-003 are merged into `sources.csv`; until then run it with `--allow modelcontextprotocol/ext-tasks@b3d28aceaa6d49f5f92258e3d06b61ad6f111e84 --allow earendil-works/pi@936e5f40aede9327b9142b63506ed2b68bc6b4ac` (0 FAIL with both; 8 FAIL without).
- Published packages inspected (tarballs or wheels unpacked under `~/heniochos-audits/_packages/K3/`, outside the repo; npm `dist.shasum` or PyPI/crate sha256):
  - `@modelcontextprotocol/sdk@1.30.0` dfa8a48347ec2d2c0d47917d7dc57f754e37f5ff; `@modelcontextprotocol/sdk@1.32.1` 853286b3240b6d8143f5f8e6d58af85c77d475ab;
  - `@modelcontextprotocol/client@2.0.0` 4dc18c983c7acb40040f08442123e3c5b88d6074; `@modelcontextprotocol/client@2.3.1` 3220735690d1f1609f77dfff8b969714c1da9dc7;
  - `@modelcontextprotocol/core@2.0.0` c918a4c6aef22a7c59dfb0aabc2a82c187cce157; `@modelcontextprotocol/core@2.3.1` 14e177b68558bb47b584dc1457617a2155c83e73;
  - `@modelcontextprotocol/ext-tasks@0.2.2` cd0af32a65236a99c437953d88ec9f437f5a29b7;
  - PyPI wheels (sha256): `mcp-1.28.1` 2726bca5e7193f61c5dde8b12500a6de2d9acf6d1a1c0be9e8c2e706437991df; `mcp-2.2.0` bde982589473a060ae145e3406e9a5333fe538c97229ba841f5a7f92be004f81; `mcp-2.3.0` dd0c44c089d16453e8ae31a3877a0054d7a2314caaa81f5e0541b9b1734b2377; `mcp_types-2.2.0` ea476b73ee86709ab5abc9452385ed36cc05907e582355622e294595c9a04f13; `mcp_types-2.3.0` 968efdbdaedfab06adae40d378a34395f1090c5921d4be3c9cde283aaf76d91d; `fastmcp_slim-3.4.7` 6c931a0089705f3f2935428ef9b2bc74ad94140adc64aab84d116d103e694b3a; `fastmcp_slim-4.0.5` 2bb5bc1ff0a0f3ae063b97f647ea3730d32d5481050231818c161214b9047f67;
  - crate `rmcp-3.4.1.crate` (sha256) 5b6317cd8c13e3ec9033cf2aa5aa92cd743f0f4f8a93cddc42ea0ae6ce3b8898.
  - Registry metadata only (`npm view`, 2026-10-22T22:16:26Z): `@browserbasehq/stagehand@4.3.0` 7e55d4db4bfccfba617e917c68dc5733d90f8c8f; `isolated-vm@7.0.1` a9ce60637917baad69e2c0164613135c58196a7a; `quickjs-emscripten@0.32.0` cd115a3a77ef66cae1ef91f72949766fffec58b8; `@earendil-works/pi-codemode@1.4.0` 04366481dc7fcd597ef7944e0811b500d9d98888; `@cloudflare/codemode@0.5.5` edcd2ccfaa118ea7225ced9557f62964ca3db334; `@pydantic/monty@1.2.0` d90239582bc3aa96eac981c8bb20d8125fb267e5.
- Web pages fetched (saved under `docs/planning/work/K3/fetch/` with sha256 in `fetch-log.txt`): Anthropic "Tool search tool" and "Strict tool use" (2026-10-22T22:16:46Z–22:16:47Z; "How to implement tool use" was also fetched but not read, and is not cited); OpenAI "Function calling" and "Tool search" (`developers.openai.com`, `.md` forms, 2026-10-22T22:17:29Z–22:17:30Z).
- Accepted notes read at the anchors cited (no whole-note reads): A3, A4, K1, K4, K7, R1, R2, P2, P3, P4, P4r1, P5, P6, P7, P8, P9, P11, P12, S1, L1, E1. Registers: `docs/planning/registers/observation-obligations.csv` (last row per id), `docs/planning/registers/findings.csv` (FND-K4-021).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/planning/DECISIONS.md` Q-1 … Q-15, Q-19, Q-20, Q-21, Q-35, Q-41, Q-42, Q-46, Q-47; `docs/OUTLINE_TRACE.md` rows OL-005, OL-053, OL-055, OL-096, OL-114, OL-116, OL-117; `docs/research/A2_artifacts/standards-pins.csv` (MCP, ACP, Agent Skills, AGENTS.md rows).

**Confidence overall:** medium-high for the MCP contract and the validation pipeline, which rest on the pinned specification, on code read at pins and on the published packages' own constants; medium for the registry vocabularies and the per-model surface compiler, which are derivations over verified incumbent mechanisms and two vendors' documentation; low for anything about value (edit-strategy accuracy, tool-search thresholds, code-mode cost), because nothing was run. This unit had no spike and made no paid call.

---

## 0. Scope, method and how to read this

- **Unit.** K3 designs the A3 part `tools` (`docs/design/A3_artifacts/parts.csv` row `tools`: "Tool registry; validate-repair-strict argument pipeline; built-in coding tools; MCP client. Dispatches effects through an injected ExecHandle and DecisionPoint"). It owns six things, each a part section below:
  1. **K3-A, the registry and tool definition schema (§3)**, including two closed, versioned vocabularies: the **effect class** that R3 consumes and the **capability** kinds that S3 consumes.
  2. **K3-B, the call pipeline (§4)**: intake, validate → repair → strict, routing of invalid calls, authority and effect hand-off, concurrency, timeouts, result handling and off-context handles.
  3. **K3-C, per-model tool surfaces and tool scaling (§5)**: compiling one canonical tool set into model-facing declarations per dialect and profile, deferred loading and tool search.
  4. **K3-D, the built-in tools (§6)**: file read, write and edit (exact, cascade, `apply_patch`), shell and PTY, search, web and browser.
  5. **K3-E, the MCP client contract (§7)**: revision negotiation for 2026-07-28 with legacy fallback, the Tasks extension, multi round-trip requests, exposure and trust.
  6. **K3-F, the code-mode isolate (§8)**, which answers K1 open question 7.
- **Questions routed here by accepted notes** are answered in §9: K1 open question 7 (code-mode suspension, per-tool timeouts, the concurrency classifier); K7 open question 6 (MCP for out-of-process tool providers; the component-host protocol revision and negotiation); FND-K4-021 (structured-output and final-output validation fixtures, with K6); the effect-class feed that R2 open question 3 assumes R3 will receive.
- **Not K3's.** Effect lifecycle semantics, idempotency keys, leases and replay (R3, R4); the authority model, policy language and approval channel (S3, S7); sandbox enforcement and the `ExecHandle` backends, including PTY allocation (S1, S2, with L1's helper); credentials and egress (S4); taint labels and blocking injection defence (S5); extension trust admission (S6); model adapters, dialect rendering and the capability record (K4); the profile document and its rule kinds (K4, I3); prompt assembly (K2); the loop, guards and terminal outcomes (K1); the definition format and component placement (K7); event storage and content encryption (R2); export to OTel (T1); MCP *server* exposure of Heniochos (H2); subagent tools (W1). Each is named where K3's contracts touch it.
- **Method.** Design synthesis over accepted research, plus targeted primary reads that the accepted notes left open: the MCP 2026-07-28 specification and the Tasks extension at their commits; the protocol-version constants of every MCP SDK release named in K3's observation obligations, read in the published packages; the consumer code that decides whether those SDKs negotiate 2026-07-28; the AI SDK's validate → repair → strict path; Codex's code-mode crates and tool-spec enum; Stagehand's model hook; two vendors' tool-search and strict-mode documentation. The read log with stamps is `docs/planning/work/K3/progress.md`. No subagent fan-out was available in this session (no agent-spawning tool was offered), so every read is this worker's own. No spike, no paid call, no build.
- **Supporting tables.** `docs/design/K3_artifacts/mcp-sdk-revisions.csv` (the §10 readout as a matrix: package, version, digest, revisions, default negotiation, consumers, citation) and `docs/design/K3_artifacts/builtin-tools.csv` (§6.1 as data: effect class, classifier, idempotency, requirements, placement, concurrency, stop kind, tier).
- **Vocabulary.** A3's glossary (`docs/design/A3_ontology_seed.md` §7) and K1's terms (*execution envelope*, *directive*, *run ⊃ turn ⊃ step*). Three K3 terms: a **tool definition** is the canonical, provider-neutral record of one tool in the registry; a **tool surface** is what one model sees at one step (declarations, names, schema dialect, deferral state), compiled from definitions; a **call** is one proposed invocation, which becomes an **effect** (A3) only after it validates.
- **Reading order.** §1 answers the four brief questions in brief. §2 carries findings F1–F22. §3–§8 are the six parts, each with the CONVENTIONS §3 design body. §9 answers the routed questions, §10 reads out the observation obligations, §11 lists theses. Closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was used or available. The two lessons the landscape states generically (ACI typing, off-context handles) are supported here by public sources and written derivations (F4, F8; A4 F21–F22).

## 1. Summary

1. **Registry (brief question 1; §3).** One registry holds every tool the run may call, whatever its source: built-in, package, MCP server, provider-executed or code-mode. Each **tool definition** carries:
   - a canonical model-facing core (name, description, JSON Schema 2020-12 input schema, optional output schema, input form);
   - an **effect class** from the closed vocabulary `heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`), fixed per tool or computed per call by a conservative classifier;
   - **capability requirements** from the closed vocabulary `heniochos/capability@1` (fourteen kinds such as `fs.read`, `fs.write`, `exec`, `net.fetch`, `mcp.call`, `model.call`), scoped from the call's validated arguments;
   - cost, risk, timeout, concurrency, output and observability metadata, provenance and an idempotency mode.

   Both vocabularies are closed so that R3 and S3 can be exhaustive over them, and versioned with A3's `_`-prefix extension rule. An unknown or third-party tool defaults to the most conservative values (`irreversible`, scoped `mcp.call`, `openWorld: true`), so a missing declaration narrows behaviour and never widens it (F1–F3).
2. **Validation pipeline (brief question 2; §4).** Every proposed call takes one path: **intake** (a length-truncated step executes nothing, K1 INV-4) → **resolve** the surface name to a tool id → **parse**, with syntactic JSON repair only for unparseable text → **validate** against the canonical schema → **repair**, only if validation failed, by named, schema-guided, unambiguous transforms → **strict** re-validation. A call that still fails is **rejected**: it never reaches `DecisionPoint` or the `EffectGate`, and it is answered on the same call id with a typed, specific error (rejection class, JSON pointer, expected against received). It is recorded as `tools.call.rejected` and counted by K1's consecutive-malformed guard. A valid call reaches authority byte-identical to what the model proposed, and a repaired call carries its repair ids. This reconciles the two orderings in the inputs: syntax repair has to come before validation, and schema repair after it (F4, F5).
3. **Built-ins and per-model surfaces (brief question 3; §5, §6).**
   - **C0 built-ins:** `read`, `write`, `edit` (exact, unique match, atomic multi-edit, with pre-image digests), `glob`, `grep`, `shell` (non-PTY, through `ExecHandle`) and `submit` (schema-validated final output).
   - **C1 built-ins:** `apply_patch` (Codex grammar), the drift-tolerant edit cascade, PTY sessions, `tool_search`, `read_output`, `web_fetch`, `web_search` (provider-executed or adapter), browser through a Stagehand-class MCP server or adapter, and code mode.
   - **Surface compilation.** A pure compiler turns `(registry snapshot, directive toolset, profile tool-surface rules, model capability record, exposure policy)` into a **tool surface**: provider-neutral declarations for K4 to render, a surface-name → tool-id map, the deferred index, and a digest recorded before the request (K1 INV-5). Profiles change only the surface (variant, names, descriptions, strict dialect, deferral), never the tool *set*, which stays fixed by the definition and authority (F9–F11).
4. **Scaling, code mode and MCP (brief question 4; §5.5, §7, §8).**
   - **Deferred loading** has one contract and two realizations. Where the capability record says the model supports it, deferral is provider-native (Anthropic `defer_loading` with `tool_reference`; OpenAI `tool_search` from gpt-5.4). Elsewhere a client-side `tool_search` tool searches names, descriptions and argument names. Either way, discovered tools are appended, never rewritten into earlier declarations, and hydration is recorded before the next request (F11).
   - **MCP** is first-class through `@modelcontextprotocol/client` 2.x with `versionNegotiation: auto`. The adapter prefers `2026-07-28` through `server/discover` or a modern request, accepts `2025-11-25`, `2025-06-18` and `2025-03-26`, refuses with a typed reason when there is no overlap, and records the revision per server. The v1 SDK line cannot negotiate 2026-07-28 at any released version read (F12, F13).
   - **The Tasks extension** (C1) turns a long-running `tools/call` into an effect in `dispatched` state that carries the server's durable task id. Heniochos polls, routes `input_required` to authority or the principal, cancels cooperatively and resumes polling after a crash instead of re-calling (F14).
   - **Code mode** (C1) runs model-written JavaScript in a QuickJS-in-WebAssembly isolate whose only capabilities are injected tool stubs. Each stub call suspends the script and re-enters K1's directive pipeline as a nested call with a parent id. Nested results are journaled, and resume re-runs the script deterministically, serving recorded results by ordinal (F16).
5. **Outputs.** 22 findings (F1–F22). REQ-KRN-400 … REQ-KRN-446 (47 ids). Seven observation obligations dispositioned: six MCP-revision obligations satisfied with evidence, and OBS-K1-005 carried to E2 with K3's instrumentation contribution (it stays `open` under E2). Four new obligations. Seven sources. No operator ruling is required: the one posture question that looked like one (third-party MCP servers in C0 runs before S6's trust admission exists) is already settled by Q-41's fail-closed rule (§7.7). Every open question names its resolving unit.

---

## 2. Evidence findings

Findings that rest on accepted notes cite the finding that read the code. Findings that rest on this unit's own reads cite the pinned lines. Retrieved windows are bracketed by WIP heartbeats (Q-30).

### F1 — Incumbent registries merge every tool source into one list but declare effect and authority metadata piecemeal, as hints, or not at all

**Claim:** Every audited harness registers built-in, plugin and MCP tools in one registry. The behavioural metadata on a tool, where it exists, is a scattered set of local flags rather than a declared contract that recovery and authority can be exhaustive over. pi has `replay: never | safe` and `executionMode`. DeepSeek Harness has a hidden `isConcurrencySafe` and `timeoutMs`. The Claude Agent SDK schedules by `readOnlyHint`. MCP has four optional annotations whose defaults are the cautious values and which the specification says to treat as untrusted.
**Status:** VERIFIED
**Evidence class:** inspected-code; specification; derivation
**Evidence:**
- One registry: opencode V2 (P4 §2 tools row: "One tool registry for built-ins, plugins and MCP"); Hermes (P9 tools row: "Tools register into one registry"); Cloudflare Think merges AI SDK `ToolSet`s in a fixed order (P7 tools row).
- Scattered metadata: P3 F4 (`replay`, `executionMode`, `prepareArguments`, `outputSchema`; `earendil-works/pi@22dc6c26f3c5:packages/agent/src/types.ts#L466-L499` as read by P3); P2 F3 (`isConcurrencySafe` "NEVER sent to the model"); P6 Claude row (docs-only: custom tools sequential unless `readOnlyHint`).
- MCP: `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:schema/2026-07-28/schema.ts#L1912-L1933` and `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:schema/2026-07-28/schema.ts#L1934-L1954` (`readOnlyHint` default false, `destructiveHint` default true, `idempotentHint` default false, `openWorldHint` default true); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L304-L307` ("clients **MUST** consider tool annotations to be untrusted unless they come from trusted servers").
- Derivation: an effect policy (R3) or reference monitor (S3) that receives free-form flags cannot prove it handles every case. A closed set it can switch over, with a declared conservative default, can be checked exhaustively in a fixture the way K1's terminal table is (K1 §6.3).
**Retrieved:** notes 2026-10-22T22:09:04Z–22:20:00Z; spec 2026-10-22T21:59:00Z–22:00:55Z
**Counter-evidence:** A closed vocabulary will misclassify some tools (a shell command can do anything), which is why classes may be computed per call by a conservative classifier and the default is the most cautious value. Tool authors may also mis-declare; the class is therefore an input to policy that `authority` can override toward caution, never toward permissiveness.
**Implication for the spec:** §3.4 and §3.5; REQ-KRN-400 to REQ-KRN-404.
**Outline delta:** EXTENDS meta-plan §5 row 5 (registry metadata becomes two closed vocabularies with exhaustive consumers).

### F2 — The effect class needs five values: R3's four plus `observe`, because a read is safe to repeat but not safe to recompute on replay

**Claim:** R3's brief names four effect classes (pure, idempotent, compensable, irreversible). A tool system also needs a class for calls that change nothing but whose result depends on the outside world (file reads, searches, HTTP GETs, MCP tools marked read-only). Re-running such a call after a crash is harmless, so it must not be treated as irreversible. Replay must serve the recorded result, though, because recomputing it can change the observation, so it is not pure either.
**Status:** VERIFIED (inputs); the vocabulary is a derivation
**Evidence class:** derivation; specification; inspected-code (via notes)
**Evidence:**
- R3's question: "which effect classes exist (pure, idempotent, compensable, irreversible)?" (`docs/planning/units.json` row R3).
- MCP separates "does not modify its environment" (`readOnlyHint`) from "repeated calls with the same arguments have no additional effect" (`idempotentHint`), and both from `destructiveHint` (`modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:schema/2026-07-28/schema.ts#L1918-L1943`).
- Replay serves recorded results rather than recomputing: Cloudflare codemode's durable log is "the replay spine" (P7 F4); pi's `replay: "never" | "safe"` with P3 REQ-POS-305 (rerun only if both policies are `safe`, otherwise `interrupted` or `abandoned`).
- Boundary-crossing emissions need withholding or compensation (P2 F25, the Cordis paper's own scope statement).
- R2 records `exec_code` as an effect (`docs/design/R2_ledger_design.md` §8.2), so even code mode needs a class.
- Derivation: the class answers one question for R3, which is what the runtime may do when it does not know whether a call ran.
  - `pure`: recompute from inputs; nothing outside changes.
  - `observe`: re-execute if needed, but replay serves the recorded result.
  - `idempotent`: re-execute with the same arguments or key; the world ends in the same state.
  - `compensable`: run the declared compensation, then decide.
  - `irreversible`: never re-execute; surface `unknown` to the effect policy.

  No two of these share an action, and no common tool falls outside them.
**Retrieved:** 2026-10-22T21:59:00Z–22:20:00Z
**Counter-evidence:** "Idempotent" and "compensable" are not exclusive: a file write is idempotent and also undoable from its pre-image. The class is therefore single-valued and names the cheapest safe recovery action, and compensation availability is a separate field. R3 may still fold `observe` into `pure` and carry replay fidelity elsewhere; K3 then maps `observe` → `pure` plus `replay: 'serve'` with no information lost.
**Implication for the spec:** §3.4 (`heniochos/effect-class@1`); REQ-KRN-401, REQ-KRN-402.
**Outline delta:** EXTENDS meta-plan §5 row 2 (effect classes for tools); input to R3.

### F3 — Authority needs capability requirements computed from each call's validated arguments; tool-level grants are too coarse and declared-but-unenforced grants are a known failure

**Claim:** Approval scoped to a bare tool name over-grants. The incumbents that get approvals right bind them to the call (a canonical fingerprint, a recorded request id, an argument pattern). A sandbox or isolate that cannot enforce a declared per-host grant silently widens it. So a tool must declare *what its call needs* in a vocabulary the reference monitor understands, scoped by the call's own arguments, and the declaration must be evaluated after validation and before dispatch.
**Status:** VERIFIED (by the cited findings); the vocabulary is a derivation
**Evidence class:** inspected-code (via notes); derivation
**Evidence:**
- P5 REQ-POS-519 (standing approvals "scoped narrower than a bare tool name … plus an argument pattern") and REQ-POS-520 (approval valid only against a recorded request id for the exact call).
- P6 REQ-POS-603 (decisions keyed by a canonical fingerprint of the normalised call).
- P11 §5.1 R3: `authority` "cannot tell a read from a write inside an approved shell command", so file reads and writes need typed tools.
- P7 F5: Cloudflare extension network lists are "a declaration of intent", so any non-empty list inherits full network.
- S1 REQ-SEC-112: running outside the sandbox is a per-call one-shot approval that auto-approval cannot grant.
- P2 REQ-POS-221: declared component dependencies are metadata, not grants.
**Retrieved:** 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** A capability vocabulary is S3's to own, and K3 proposing one risks pre-empting S3's policy language. K3 therefore proposes only the *requirement* side (kinds plus scopes a tool needs) as a closed list, and leaves grants, attenuation, policy and decision semantics to S3. S3 may rename or split kinds in `@2`.
**Implication for the spec:** §3.5 (`heniochos/capability@1`); REQ-KRN-403, REQ-KRN-404.
**Outline delta:** EXTENDS meta-plan §5 row 9 (minimal capability checks get a typed input from every tool).

### F4 — "Validate → repair → strict" and "repair → validate → strict" are both in the inputs; the incumbents show syntax repair must precede validation and schema repair must follow a failed validation

**Claim:** The brief, OL-116 and A4 give the order validate → repair → strict. P5 REQ-POS-507 gives repair → validation → strict rejection. The code shows why both appear:
- Pydantic's and pi's pre-validation repairs operate on raw text or raw arguments: JSON syntax, or a per-tool shim. Nothing can be schema-validated before it parses.
- The AI SDK runs its repair callback only after parsing and schema validation fail (`NoSuchToolError` or `InvalidToolInputError`), then re-parses the repaired call strictly, and returns an `invalid` call if that fails.
- opencode's repair rules are schema-guided and fire only "when the input schema unambiguously supports them".
- Hermes keeps the original when a coercion is ambiguous. Gemini CLI and DeepSeek Harness have no repair stage at all.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L54-L69` (parse and validate; repair only on the two error kinds) and `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L70-L96` (the repair callback; `ToolCallRepairError` on repair failure) and `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L98-L111` (re-parse of the repaired call) and `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/parse-tool-call.ts#L112-L134` (the call returned with `invalid: true` and the error).
- `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/tool-input-repair.ts#L7-L16` (nine schema-guided repair rules, "only when the input schema unambiguously supports them") and `anomalyco/opencode@d898c048ae85:packages/core/src/plugin/tool-input-repair.ts#L21-L36` (applied in the `execute.before` hook; the code-mode `execute` tool is skipped, its nested calls are repaired normally).
- P5 F8 (Pydantic `json-repair` in `before_tool_validate`, then normal validation and retries); P3 F4 (`prepareArguments` before TypeBox validation); P9 Hermes tools row (coercion "keeps the original when a repair is ambiguous"); P4r1 F3 (Gemini: validation at build, no repair); P2 F6 (DeepSeek Harness: no repair stage).
- A4 F22 (Anthropic: instructive `is_error` results; strict tool use guarantees schema-matching inputs).
**Retrieved:** code 2026-10-22T22:09:04Z–22:12:47Z; notes 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** Repairs hide model mistakes that an eval may want to count. Repairs are therefore recorded per call with their rule ids, so evals can score "valid as proposed" separately from "valid after repair". A model-based repair (the AI SDK's callback) is a second model call with its own cost; it is opt-in and recorded as a `validation`-purpose call (K1 REQ-KRN-133).
**Implication for the spec:** The pipeline in §4.3: parse (syntactic repair only for unparseable text) → validate → schema-guided repair only on failure → strict. A call that validates is never altered. REQ-KRN-410 to REQ-KRN-413.
**Outline delta:** CONFIRMS OL-116 (with the ordering resolved); CORRECTS P5 REQ-POS-507's wording ("repair, then validation") to apply to syntactic repair only.

### F5 — Invalid calls must be answered on the same call id with a typed, specific error, and two error channels must stay distinct

**Claim:** MCP separates protocol errors (unknown tool, malformed request) from tool execution errors (`isError: true`, "actionable feedback that language models can use to self-correct"). The Tasks extension keeps the same split (`failed` only for JSON-RPC errors; a tool result with `isError` is `completed`). OpenAI Agents JS defaults to a generic "An error occurred while running the tool. Please try again." Anthropic's guidance is instructive errors with two or three retries. Heniochos needs a typed outcome per call that keeps "the call was never valid" apart from "the tool ran and failed", because K1 counts them with different guards and evals score them differently.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code (via notes); official-docs (via notes)
**Evidence:**
- `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L740-L758` and `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L760-L785` (two mechanisms; clients SHOULD pass execution errors to the model).
- `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L833-L840` (`failed` MUST NOT represent `isError` results).
- P6 F3 (generic default message) and REQ-POS-602 (typed class and specific message; strict by default).
- A4 F22 (SRC-A4-042).
- K1 §5.9 and §6.3 row 28 (unparseable calls and unknown tools count toward the consecutive-malformed guard; tool errors toward the tool-error guards); P4r1 REQ-POS-702 (consecutive invalid-argument failures end the step typed).
**Retrieved:** spec 2026-10-22T21:59:00Z–22:00:55Z; notes 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** A detailed validation message can leak schema internals or long enumerations into context. The message is therefore bounded: at most five errors, each a JSON pointer with expected and received kinds, plus the tool's input schema digest.
**Implication for the spec:** §4.4 `CallOutcome`; REQ-KRN-414, REQ-KRN-415.
**Outline delta:** EXTENDS OL-116 (routing of invalid calls).

### F6 — Parallel execution needs a per-call, default-exclusive classifier under the run's cap; whole-batch serialisation and unbounded fan-out are both shipped and both wrong

**Claim:** The audited loops cover three policies:
- *Unbounded:* opencode V2 forks every streamed call (no classifier); OpenAI Agents JS has no cap.
- *Batch-coarse:* in pi, one sequential tool serialises the batch; Gemini CLI batches contiguous parallel-safe calls, but shell calls are parallel by default.
- *Per-call:* DeepSeek Harness uses a hidden classifier where only `true` opts in (default 10 parallel); Qwen Code is kind-and-argument based, with unknown tools serial.

K1 already fixes `maxParallelCalls` (default 4) in the execution envelope and leaves the classifier to K3.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes)
**Evidence:** P4 F3 (opencode, no tool-level limit); P3 F4 (pi batch rule); P4r1 F3 (Gemini batches; `wait_for_previous`; shell parallel by default); P2 F3 (DeepSeek Harness classifier; default 10); P4 Qwen tools row (`coreToolScheduler.ts` kinds; unknown sequential); P6 F1 (Agents JS unbounded) as cited in K1 §5.11; K1 §5.3 (`maxParallelCalls`) and §5.11 (default 4).
**Retrieved:** 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** A per-call classifier costs a function call per proposal and can be wrong for tools that share hidden state. That is why it returns resource keys as well as a mode: two writes to different files run together, and two writes to the same path do not. Unknown keys are exclusive.
**Implication for the spec:** §4.6; REQ-KRN-418. This answers part of K1 open question 7.
**Outline delta:** EXTENDS meta-plan §5 row 5.

### F7 — Whether a tool timeout is hard or cooperative is decided by where the tool runs, and an unacknowledged cooperative timeout leaves the effect possibly in flight

**Claim:** In-process tools can only be asked to stop: an `AbortSignal` cannot stop code that ignores it (DeepSeek Harness says its timeouts "cannot hard-stop downstream work"). Commands under the sandbox and out-of-process tools can be killed. MCP `tasks/cancel` is explicitly cooperative, and the server "is not obligated to actually stop the work". The shipped defaults vary widely:
- pi has "no default timeout" on bash;
- OpenClaw sets exec to 1,800 s;
- Gemini CLI uses a 300 s *inactivity* timeout reset by output, not a wall clock;
- Agents JS offers `error_as_result` or `raise_exception`.

So the tool, not the kernel, knows which kind of stop is possible. A cooperative timeout the tool did not acknowledge means the side effect may still happen after the call is answered.
**Status:** VERIFIED (inputs); the in-flight consequence is a derivation
**Evidence class:** inspected-code (via notes); specification; derivation
**Evidence:** P2 F3 (DeepSeek Harness timeout policy README); P3 F6 (pi bash: no default timeout) and K1 §5.11 citing P3 F28 (OpenClaw 1,800 s); P4r1 F5 (Gemini 300 s inactivity, reset on output); P6 F3 (two timeout behaviours); `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L404-L408` (cancellation is cooperative; status may reach a non-`cancelled` terminal state); K1 §5.8 (the kernel reports hard against cooperative; a cooperative timeout is never reported as hard).
**Retrieved:** notes 2026-10-22T22:09:04Z–22:20:00Z; spec 2026-10-22T22:00:55Z
**Counter-evidence:** Treating every unacknowledged in-process timeout as `unknown` may make R3's policy stop runs that would have been fine. It applies only to effect classes above `observe`; `pure` and `observe` calls simply time out.
**Implication for the spec:** §4.7; REQ-KRN-419, REQ-KRN-420. This answers part of K1 open question 7.
**Outline delta:** EXTENDS K1 §5.8 (who knows the stop kind).

### F8 — Output caps vary by an order of magnitude, every incumbent spills to a file, and only a durable, printed, run-monotonic handle survives compaction and resume

**Claim:** Model-visible output caps in the audited tools vary widely:
- pi and opencode: 2,000 lines or 50 KB;
- the AI SDK bash tool and Letta Code: 30,000 characters;
- Gemini CLI: 40,000 characters, then a 64 KB recap;
- Pydantic Harness: 10,000 characters, then spill;
- Deep Agents: 20,000 tokens, then eviction to a file;
- goose: 200,000 characters;
- OpenHands: 50,000 characters;
- Codex `unified_exec`: 10,000 tokens per read.

Every one that keeps the full output writes it to a file path. A4 F21's lesson is that the handle must be printed in the observation, durable, monotonic per run and stable across resume. A temp-file path satisfies the first property only.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); derivation
**Evidence:** P3 F6; P4 opencode tools row; P7 F18; P9 Letta Code and goose rows; P4r1 F5; P5 F8 and F21; P8 OpenHands row; P6 F20; A4 F21 and REQ-SCOPE-305; R2 §4 (content store; captured content by keyed reference, encrypted under the conversation scope); P4r1 REQ-POS-705 (output above a threshold stored as a ledger artifact with an id, bounded recap names it).
**Retrieved:** 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** A file the agent can `cat` is the cheapest handle, and in a coding workspace it works. Heniochos keeps that path as an option for workspace-native tools, but spilled *tool output* goes to the content store, because a workspace file is an unrecorded side effect, and the sandbox may forbid it.
**Implication for the spec:** §4.8 (spill policy and `out:<n>` handles); REQ-KRN-421, REQ-KRN-422.
**Outline delta:** CONFIRMS OL-055 (off-context handles) for tool output.

### F9 — Edit contracts: exact-unique matching dominates, cascades are shrinking, and `apply_patch` has its own three-level matcher

**Claim:** The exact, unique-match `old`/`new` replacement is the shared default:
- Pydantic Harness adds atomic multi-replacement;
- Deep Agents, DeepSeek Harness and goose use the plain form;
- Letta Code adds `expected_replacements`.

Fuzzy cascades exist but differ:
- opencode V2 cut its cascade from nine replacers to three stages;
- Gemini CLI has four stages plus an LLM fixer that is off by default;
- Hermes has nine strategies, with the similarity ones refused under `replace_all`;
- Zed uses a streaming fuzzy matcher that treats two exact matches as ambiguous.

Codex's `apply_patch` locates context exactly, then ignoring trailing whitespace, then ignoring both ends' whitespace, with end-of-file anchoring. P11 recommends selecting the edit contract per model and never using line numbers. P4r1 sets five rules for any cascade.
**Status:** VERIFIED
**Evidence class:** inspected-code (via notes and one direct read)
**Evidence:** P5 F8 and F22; P2 F6; P9 goose, Letta Code and Hermes rows; P4 F9; P4r1 F4 and REQ-POS-703; P8 Zed row; `openai/codex@c465563aa962:codex-rs/apply-patch/src/seek_sequence.rs#L1-L11`; P11 §5.1 R5 and REQ-POS-1311.
**Retrieved:** code 2026-10-22T22:12:47Z; notes 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** No incumbent publishes accuracy per strategy (P11 Observation 4: "no accuracy measured"), so the default is a judgement. The cascade and `apply_patch` are therefore C1 variants behind a knob with an effect test, and E2 measures them (OBS-K3-002).
**Implication for the spec:** §6.2; REQ-KRN-427 to REQ-KRN-429.
**Outline delta:** CONFIRMS P11 R5; EXTENDS it with pre-image digests that make file edits idempotent (§6.2).

### F10 — The two C0 dialects expose different tool input forms and different "strict" semantics, and one of them degrades silently

**Claim:** OpenAI's Responses API accepts five kinds of tool entry, and Codex's `ToolSpec` enum carries the same set:
- function tools with a JSON schema;
- custom tools with free-text input, optionally constrained by a Lark or regex grammar;
- namespaces;
- a `tool_search` tool, hosted or client-executed;
- a hosted `web_search`.

OpenAI strict mode requires `additionalProperties: false` and every property required. When a schema cannot be normalised, Responses "will fall back to non-strict, best-effort function calling", showing `strict: false` only on the returned tool. Anthropic strict mode is grammar-constrained sampling over a documented JSON Schema subset. Deep Agents' profiles may rewrite descriptions and exclude tools "model-facing" only. K4's `tool-surface` rule kind already reserves exactly these choices for K3's semantics.
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code
**Evidence:**
- OpenAI "Function calling" (`https://developers.openai.com/api/docs/guides/function-calling.md`, fetched 2026-10-22T22:17:29Z, saved copy L1095-L1114 on strict mode and silent fallback; L1650-L1652 custom tools; L1785-L1789 Lark and regex grammars).
- `openai/codex@c465563aa962:codex-rs/tools/src/tool_spec.rs#L19-L56` (`Function`, `Namespace`, `ToolSearch { execution }`, `WebSearch`, `Freeform`); `openai/codex@c465563aa962:codex-rs/core/src/tools/code_mode/execute_spec.rs#L5-L26` (code mode declared as a freeform tool with a Lark grammar).
- Anthropic "Strict tool use" (`https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md`, fetched 2026-10-22T22:16:47Z, saved copy L7 and L371: grammar-constrained sampling; schema limitations).
- P5 F15 (Deep Agents profile fields; exclusions "not a security boundary").
- K4 §4.4 (`tool-surface`: descriptions, model-facing exclusions, schema dialect, eager input streaming; "may not touch … the tool *set*"); K4 §3.7 (capability record `tools: { supported, parallel, forcedChoice, strictSchemas }`).
**Retrieved:** docs 2026-10-22T22:16:46Z–22:17:30Z; code 2026-10-22T22:15:00Z–22:20:00Z
**Counter-evidence:** Vendor documentation is not a measurement; the silent-fallback behaviour was not observed here. The design does not depend on it: it records the strict state the provider echoes and refuses to assume strict.
**Implication for the spec:** §5.3 and §5.4; REQ-KRN-423 to REQ-KRN-425.
**Outline delta:** EXTENDS OL-116 (strict is a per-dialect surface property, not a pipeline guarantee).

### F11 — Deferred loading is provider-native on both C0 dialects and client-side elsewhere; both keep the cached prefix by appending discovered tools

**Claim:** Anthropic's tool search lets a request carry up to 10,000 tools with `defer_loading: true`:
- deferred tools are excluded from the system-prompt prefix;
- discovered tools are appended inline as `tool_reference` blocks, "so prompt caching is preserved";
- a custom client-side search may return `tool_reference` blocks from an ordinary tool;
- `defer_loading` and `cache_control` cannot be combined on one tool;
- Anthropic recommends search above about 10 tools or 10k tokens of definitions.

OpenAI's `tool_search` (gpt-5.4 and later) is hosted or client-executed, injects discovered tools "at the end of the context window" to preserve the cache, and shows only namespace names and descriptions up front. pi exposes MCP tools as `deferred` behind its own `tool_search` and appends changed summaries "so earlier messages stay cached". P11 R4 recommends deferral above about 15 tools, with the threshold a profile parameter.
**Status:** VERIFIED (vendor documentation; pi as read by P3)
**Evidence class:** official-docs; inspected-code (via notes)
**Evidence:**
- Anthropic "Tool search tool" (`https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool.md`, fetched 2026-10-22T22:16:46Z; saved copy L63-L78 mechanics, L569-L602 deferral rules, L664-L682 custom search, L786-L790 caching conflict, L817-L836 limits and when to use).
- OpenAI "Tool search" (`https://developers.openai.com/api/docs/guides/tools-tool-search.md`, fetched 2026-10-22T22:17:30Z; saved copy L5-L7, L16-L24, L64-L74).
- P3 F10 (pi exposure modes `codemode`, `deferred`, `direct`, `hidden`) and REQ-POS-310; P11 §5.1 R4.
- K1 §3.3 (`hydrateDeferredTool` seam, C1) and INV-5 (the model-visible set equals the recorded set; changes recorded before the next request).
**Retrieved:** 2026-10-22T22:16:46Z–22:17:30Z (docs); notes 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** Anthropic's figures (85 % reduction, accuracy loss above 30–50 tools) are vendor claims and not load-bearing. Native deferral binds a run to a provider feature, so a run that switches model mid-conversation has to re-realise deferral. The surface is recompiled per model and recorded.
**Implication for the spec:** §5.5; REQ-KRN-426.
**Outline delta:** CONFIRMS meta-plan §5 row 5 (tool search C1); EXTENDS it with the two-realisation contract.

### F12 — MCP 2026-07-28 is stateless and handshake-free; six of its changes bind the client design

**Claim:** At the pinned tag, MCP 2026-07-28 changes nine things that bind a client:
- it removes protocol sessions, so list results "no longer vary per-connection";
- it removes the `initialize` handshake: every request carries its version and client capabilities in `_meta`;
- servers must implement `server/discover`, and a version mismatch returns `UnsupportedProtocolVersionError` (`-32022`) listing the supported versions;
- it replaces server-initiated requests with multi round-trip `InputRequiredResult` retries;
- it moves Tasks to an extension;
- it removes SSE resumability, so "a broken response stream loses the in-flight request", and clients must re-issue it as a new request;
- `tools/list` should be deterministic and carries `ttlMs` and `cacheScope`;
- tool lists "**MAY** vary by the authorization presented on the request";
- Roots, Sampling and Logging are deprecated.

The versioning page defines era detection per transport:
- on stdio, probe with `server/discover` and fall back on any non-modern error;
- on Streamable HTTP, attempt a modern request and inspect a 400 body;
- cache the era for the server process or origin.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/changelog.mdx#L12-L28` (major changes 1–9), `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/changelog.mdx#L34-L36` (deterministic order; `ttlMs`, `cacheScope`), `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/changelog.mdx#L73-L80` (deprecations); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/versioning.mdx#L41-L78` (per-request negotiation, `-32022`, `server/discover` optional for clients) and `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/basic/versioning.mdx#L126-L152` (era detection; cache per server); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L62-L74` (list may vary by authorization, not by connection; deterministic order).
**Retrieved:** 2026-10-22T21:59:00Z–22:00:55Z
**Counter-evidence:** None against the reading. The A2 standards row already states the negotiation rule; this finding adds the consequences for effects (re-issue = re-execution) and for caching (authorization-dependent lists).
**Implication for the spec:** §7.2 to §7.5. A broken HTTP stream for a call whose class is above `observe` becomes an `unknown` effect, never an automatic re-issue. Cached tool lists are keyed by server and credential identity. REQ-KRN-433 to REQ-KRN-437.
**Outline delta:** CONFIRMS OL-096 and the A2 MCP row; EXTENDS them with the effect consequence of change 9.

### F13 — OBS readout: no v1 `@modelcontextprotocol/sdk` release can negotiate 2026-07-28; the v2 `client` can, opt-in, and keeps `SUPPORTED_PROTOCOL_VERSIONS` legacy-only by design

**Claim:** Read in the published packages:
- `@modelcontextprotocol/sdk` 1.30.0 and 1.32.1 (the latest v1 on npm) have `LATEST_PROTOCOL_VERSION = '2025-11-25'` and `SUPPORTED_PROTOCOL_VERSIONS` of `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05` and `2024-10-07`.
- `@modelcontextprotocol/core` 2.0.0 and 2.3.1 keep exactly the same public constants.
- `@modelcontextprotocol/client` 2.0.0 and 2.3.1 add an internal `SUPPORTED_MODERN_PROTOCOL_VERSIONS = ['2026-07-28']`, "deliberately separate" so a modern string never leaks into a 2025 handshake, behind `versionNegotiation` whose default is `'legacy'`; `'auto'` probes `server/discover` and `{ pin: '2026-07-28' }` fails loudly otherwise.

The literal A2 question ("does a release list 2026-07-28 in `SUPPORTED_PROTOCOL_VERSIONS`?") therefore has the answer *no, by design*. The operational answer is that client 2.0.0 and later can negotiate it when asked.

Consumers at their pins:
- OpenAI Agents JS passes `mode: 'auto'` on its stdio server class, with client 2.0.0 locked.
- OpenClaw passes `'auto'` only for its native-context bundle path and `'legacy'` elsewhere, with client 2.3.1.
- goose's `rmcp` 3.4.1 keeps legacy `serve`, but goose opts into `Auto` with `2026-07-28` preferred.
- Hermes, on Python `mcp` 2.3.0, tries `initialize` first and falls back to `server/discover`, unless configured `stateless`.
- Python `mcp` 2.x (`mcp-types` 2.2.0 and 2.3.0) lists `2026-07-28` in `MODERN_PROTOCOL_VERSIONS`, and its `Client` defaults to `mode = "auto"`.
- Pydantic AI's default `[mcp]` extra locks `fastmcp-slim` 3.4.7 with `mcp` 1.28.1 (no 2026-07-28); its `[mcp-tasks]` extra locks `fastmcp-slim` 4.0.5 with `mcp` 2.2.0 (auto by default).
- MAF locks `mcp` 2.3.0.
- pi's hand-rolled client still lists only four legacy revisions at its default-branch HEAD.
- `@ai-sdk/mcp` 2.0.80 already prefers 2026-07-28 with discovery on by default (P7 F18).
**Status:** VERIFIED (constants and call sites); runtime negotiation against live servers was not exercised
**Evidence class:** inspected-code (published packages and pinned code)
**Evidence:**
- `npm:@modelcontextprotocol/sdk@1.30.0:package/dist/esm/types.js#L2-L4` and `npm:@modelcontextprotocol/sdk@1.32.1:package/dist/esm/types.js#L2-L4` (also `dist/esm/spec.types.js` L12 `LATEST_PROTOCOL_VERSION = "DRAFT-2026-v1"`, a types-only draft); no `server/discover` string in `dist/esm` of 1.32.1.
- `npm:@modelcontextprotocol/core@2.3.1:package/dist/auth-BNDyLTqp.mjs#L4-L12`; `npm:@modelcontextprotocol/core@2.0.0:package/dist/auth-CUe6YdwF.mjs#L4-L12`.
- `npm:@modelcontextprotocol/client@2.3.1:package/dist/src-WCy6ifGf.mjs#L469-L485` (`FIRST_MODERN_PROTOCOL_VERSION`, `SUPPORTED_MODERN_PROTOCOL_VERSIONS`, the separation comment); `npm:@modelcontextprotocol/client@2.0.0:package/dist/src-D_zzAWoS.mjs#L444-L451`; `npm:@modelcontextprotocol/client@2.0.0:package/dist/index.mjs#L2441-L2470` (`DEFAULT_VERSION_NEGOTIATION_MODE = "legacy"`; `pin` must be modern; `auto` plan).
- Source at the PIN-069 pin, which tag `v2.3.1` contains: `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/core/src/constants.ts#L1-L3` and `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/client/src/client/client.ts#L199-L234` (the option's documented semantics).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/shims/mcp-server/node.ts#L463-L471`; `openai/openai-agents-js@9687b544c8c8:pnpm-lock.yaml#L2778-L2778`.
- `openclaw/openclaw@0f46faecf63c:src/agents/agent-bundle-mcp-runtime.ts#L365-L373`; `openclaw/openclaw@0f46faecf63c:package.json#L2346-L2350`.
- `crate:rmcp@3.4.1:src/model.rs#L169-L188` (`LATEST = V_2025_11_25`; `KNOWN_VERSIONS` includes `V_2026_07_28`); `crate:rmcp@3.4.1:src/service/client.rs#L636-L654` ("Existing `ServiceExt::serve` behavior remains legacy initialization"; `Discover`, `Auto`); `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/mcp_client.rs#L535-L557`; `aaif-goose/goose@9920efa16d07:Cargo.lock#L8620-L8621`.
- `NousResearch/hermes-agent@7f84237298f1:tools/mcp_tool_transport.py#L211-L224`; `NousResearch/hermes-agent@7f84237298f1:tools/mcp_tool.py#L80-L84`.
- `pypi:mcp-types@2.3.0:mcp_types/version.py#L33-L51` (identical in 2.2.0, `diff` of L1–L60 empty); `pypi:mcp@2.3.0:mcp/client/client.py#L335-L340` (`mode: ConnectMode = "auto"`); `pypi:mcp@1.28.1:mcp/shared/version.py#L1-L3` with `mcp/types.py` L27 (`LATEST_PROTOCOL_VERSION = "2025-11-25"`); `pypi:fastmcp-slim@3.4.7:fastmcp_slim-3.4.7.dist-info/METADATA#L37` (`mcp<2.0,>=1.24.0`); `pypi:fastmcp-slim@4.0.5:fastmcp_slim-4.0.5.dist-info/METADATA#L20` and L38 (`mcp-types`, `mcp<3.0.0,>=2.0.0`); `pypi:fastmcp-slim@4.0.5:fastmcp/client/client.py#L124-L130` (`"auto"` default).
- `pydantic/pydantic-ai@1935d2890277:uv.lock#L2047-L2048`, `pydantic/pydantic-ai@1935d2890277:uv.lock#L2105-L2106`, `pydantic/pydantic-ai@1935d2890277:uv.lock#L3971-L3972`, `pydantic/pydantic-ai@1935d2890277:uv.lock#L4010-L4011`; `pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pyproject.toml#L134-L146`.
- `microsoft/agent-framework@08851e69d722:python/uv.lock#L2944-L2945`; `microsoft/agent-framework@08851e69d722:python/packages/core/pyproject.toml#L38-L38`.
- `earendil-works/pi@22dc6c26f3c5:packages/mcp/src/protocol/types.ts#L4-L9` and the same lines at `earendil-works/pi@936e5f40aede:packages/mcp/src/protocol/types.ts#L4-L9`.
- `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/types.ts#L9-L17`; `vercel/ai@bc1a2e9879ce:packages/mcp/src/tool/mcp-client.ts#L249-L259`.
**Retrieved:** packages 2026-10-22T22:02:27Z–22:05:45Z; pinned code 2026-10-22T22:05:45Z–22:09:04Z and 2026-10-22T22:20:00Z
**Counter-evidence:** Constants are not behaviour: a client may offer 2026-07-28 and still fall back on a server it misclassifies. The MAF and Pydantic call sites that choose `ClientSession` or `Client` were not read, so their default era is the SDK default, not a verified call-site choice. The `@modelcontextprotocol/client` modern list is internal ("not part of the public API surface"), so a Heniochos test that reads it would couple to internals; the negotiated revision must be read from the connected client instead (§7.2).
**Implication for the spec:** Adopt `@modelcontextprotocol/client` 2.x (not the v1 `sdk` line) as the MCP session layer, always with `versionNegotiation` set explicitly, and record the negotiated revision from the connection (§7.2). REQ-KRN-433. Readouts in §10.
**Outline delta:** CORRECTS the A2 MCP row's SDK signal ("2026-07-28 absent"): it is absent from the public constant but negotiable in client 2.0.0 and later. EXTENDS P4 F12 and P6 F20 with the remaining consumers.

### F14 — The Tasks extension gives long-running tool calls a durable server-side handle with polling, cooperative cancel and a strict failed-against-isError split; the library support is young

**Claim:** In `io.modelcontextprotocol/tasks` (spec at `ext-tasks@b3d28aceaa6d`, package `@modelcontextprotocol/ext-tasks` 0.2.2):
- only `tools/call` is task-augmentable;
- the server alone decides per request whether to return `CreateTaskResult` (`resultType: "task"`), and must not do so for a client that did not declare the extension on that request;
- the task must be durably created before the response;
- clients poll `tasks/get` at `pollIntervalMs`, should persist task ids "so that polling can resume after a crash or restart", answer `input_required` through `tasks/update`, and cancel cooperatively;
- `failed` carries only JSON-RPC errors, while a tool result with `isError` is `completed`;
- task ids may be bearer tokens.

The `@modelcontextprotocol/ext-tasks` client works with legacy servers. For a 2026-07-28 Tasks server it requires `rawDispatch` and `v2RequestFraming`, "without them, session creation throws". `@ai-sdk/mcp` 2.0.80 has no Tasks code at its pin.
**Status:** VERIFIED
**Evidence class:** specification; official-docs (package README); inspected-code
**Evidence:** `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L59-L63` (server decides; MUST NOT return to a non-declaring client), `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L85-L91` (supported methods), `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L298-L310` (durable creation; polling; persist ids), `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L404-L408` (cooperative cancel), `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L833-L840` (failed against completed), `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L900-L905` (security); `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/extensions/tasks/overview.mdx#L44-L73` (flow); `npm:@modelcontextprotocol/ext-tasks@0.2.2:package/README.md#L19-L40` (requester API; 2026-07-28 requirements); `git grep "tasks/get"` over `vercel/ai@bc1a2e9879ce:packages/mcp/src` (no hits).
**Retrieved:** 2026-10-22T22:00:55Z–22:05:45Z
**Counter-evidence:** A4 F12 cites the TypeScript SDK 2.3.0 release note ("`tasks/get` and `tasks/cancel` of the Tasks extension can be served and called on a 2026-07-28 connection"); the SDK at PIN-069 has the Tasks request schemas but leaves polling to the extension package. The extension repository is "experimental-ext-tasks" by redirect and at 0.2.x, so its API may move.
**Implication for the spec:** §7.6. A task-backed call is one effect whose `dispatched` state carries the server's task id. Polling, input and cancellation are Heniochos-owned and ledger-recorded. Heniochos declares the extension only on runs whose effects are durable. REQ-KRN-438, REQ-KRN-439.
**Outline delta:** CONFIRMS OL-096 (Tasks first-class); EXTENDS it with the effect mapping.

### F15 — MCP tool metadata is third-party input: annotations, descriptions and names need trust, labelling and namespacing

**Claim:** The specification says:
- annotations are untrusted unless the server is trusted;
- clients aggregating servers "SHOULD implement a disambiguation strategy such as prefixing tool names with a server identifier", and `serverInfo.name` should not be relied upon for that;
- tools with invalid `x-mcp-header` must be excluded on HTTP;
- clients should validate structured results against `outputSchema` and "Validate tool results before passing to LLM";
- input requests carried by tasks get "the same trust model" as elicitation.

pi exposes annotations to permission extensions, and P3 REQ-POS-311 rules that they inform policy but never widen it.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code (via notes)
**Evidence:** `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L304-L307`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L322-L332`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L362-L368`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L509-L515`, `modelcontextprotocol/modelcontextprotocol@5f5440bb26a6:docs/specification/2026-07-28/server/tools.mdx#L787-L803`; `modelcontextprotocol/ext-tasks@b3d28aceaa6d:specification/2026-07-28/tasks.md#L905-L905`; P3 F10 and REQ-POS-311; S5 (blocking injection defence) is C2 (meta-plan §5 row 33).
**Retrieved:** 2026-10-22T21:59:00Z–22:00:55Z
**Counter-evidence:** Treating every server's metadata as untrusted makes well-behaved first-party servers look as risky as unknown ones. S6 trust admission (C1) is the mechanism that lifts this, per server and digest.
**Implication for the spec:** §7.7. REQ-KRN-440, REQ-KRN-441.
**Outline delta:** EXTENDS meta-plan §5 rows 21 and 33 (tool metadata is an injection surface before S5 exists).

### F16 — Code mode: three shipped designs agree that scripts reach the world only through injected tool calls that suspend the script; they differ on durability, and the TS isolate choice is QuickJS-in-WebAssembly

**Claim:**
- **Codex** runs model JavaScript in a V8 runtime inside a separate code-mode host process. The host has a versioned handshake. Cells have yield windows (default 10 s) and heap and yield limits. Each nested tool call is a `CodeModeNestedToolCall` delegated back to the core, which gives it a fresh call id and dispatches it through the same tool runtime. A cell can stop as `Pending` with `pending_tool_call_ids`.
- **Cloudflare** codemode isolates have no network by default (`globalOutbound: null`) and reach the host only through RPC bindings. Every call is logged, and an approval-requiring call aborts the run and replays from the log on resume (P7 F4, F5).
- **pi-codemode** runs QuickJS in WebAssembly, with injected tools as its only capability; nested calls carry `parentToolCallId` through the session's hooks (P3 F11).
- **opencode** has a CodeMode `execute` tool whose nested calls are repaired normally (F4 evidence).

Registry metadata on the candidates (`npm view`, 2026-10-22T22:16:26Z):
- `@earendil-works/pi-codemode` 1.4.0, MIT, now depends on `quickjs-wasi` 3.6.2;
- `quickjs-emscripten` 0.32.0, MIT, WebAssembly packages only;
- `isolated-vm` 7.0.1, ISC, a native addon built with `node-gyp`;
- `@cloudflare/codemode` 0.5.5, MIT, aimed at Workers;
- `@pydantic/monty` 1.2.0, MIT, a Python sandbox in subprocess workers with per-platform native binaries.

L1 rules out N-API addons for Heniochos helpers, and Q-46 keeps core parts on `node:` APIs.
**Status:** VERIFIED (Codex code; Cloudflare and pi via notes); PARTIALLY VERIFIED (candidate isolation properties are registry and README claims)
**Evidence class:** inspected-code; inspected-code (via notes); official-docs (registry metadata)
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/runtime.rs#L15-L26` (yield and output defaults; `ExecuteRequest`), `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/runtime.rs#L80-L88` (`Pending { pending_tool_call_ids }`), `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/runtime.rs#L110-L134` (`Yielded`, `Terminated`, `Result`), `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/runtime.rs#L187-L194` (`CodeModeNestedToolCall`); `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/session.rs#L28-L31` (`max_yield_time_ms`, `max_heap_size_bytes`).
- `openai/codex@c465563aa962:codex-rs/code-mode-host/src/delegate.rs#L26-L50` (nested calls delegated to the client peer); `openai/codex@c465563aa962:codex-rs/core/src/tools/code_mode/delegate.rs#L316-L333` and `openai/codex@c465563aa962:codex-rs/core/src/tools/code_mode/delegate.rs#L334-L357` (fresh call id; dispatch through the broker; cancellation) and `openai/codex@c465563aa962:codex-rs/core/src/tools/code_mode/delegate.rs#L444-L465` (`submit_nested_tool` over the session's `ToolCallRuntime`).
- P7 F4, F5; P3 F11 and REQ-POS-304, REQ-POS-312; K1 F16, §4.4 (the model-query function suspends the script and queues a `subcall` directive) and REQ-KRN-127.
- L1 summary item 3 ("no N-API addon"); Q-46.
**Retrieved:** code 2026-10-22T22:10:00Z–22:12:47Z; registry 2026-10-22T22:16:26Z; notes 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** V8 isolates are much faster than an interpreter for heavy scripts, and RLM's own environment is a Python REPL (K1 F16). QuickJS has its own escape history, and an interpreter is a capability restriction, not a sandbox. That is why the isolate runs with no ambient capability and, for third-party or long-running scripts, inside a component-host process under the sandbox (§8.5). Its performance is unmeasured (OBS-K3-003).
**Implication for the spec:** §8 (suspend-on-call semantics, journaled replay, QuickJS-WASM default). REQ-KRN-442 to REQ-KRN-444.
**Outline delta:** EXTENDS meta-plan §5 row 5 (code mode C1) with a concrete isolate choice and replay rule.

### F17 — Browser automation: Stagehand v4 can hand its model calls back to the host, runs on local Chrome or a hosted browser, and is also offered as an MCP server

**Claim:** At `bc45be1ab9bc`, Stagehand is MIT and `@browserbasehq/stagehand` 4.3.0. Its `act`, `observe` and `extract` are natural-language browser actions with schema-validated extraction, and the README says `observe` "returns real selectors, so credentials never reach the model". Local runs need Chrome installed, and a hosted Browserbase MCP server exposes `navigate`, `act`, `observe` and `extract` to any MCP client. In the TypeScript SDK, a `model` option with a `generate` function registers a handler for the worker's `llmGenerate` requests, so the host serves Stagehand's model calls itself.
**Status:** VERIFIED (code and README at the sha); PARTIALLY VERIFIED (behaviour claims such as self-healing are README vendor claims)
**Evidence class:** inspected-code; vendor-claim
**Evidence:** `browserbase/stagehand@bc45be1ab9bc:LICENSE#L1-L3`; `browserbase/stagehand@bc45be1ab9bc:packages/sdk-ts/package.json#L2-L3`; `browserbase/stagehand@bc45be1ab9bc:README.md#L55-L87` (example; selectors keep credentials out of the model); `browserbase/stagehand@bc45be1ab9bc:README.md#L289-L289` (local Chrome); `browserbase/stagehand@bc45be1ab9bc:README.md#L378-L388` (hosted MCP); `browserbase/stagehand@bc45be1ab9bc:packages/sdk-ts/src/stagehand.ts#L211-L216` (client-side `llmGenerate` handler) and `browserbase/stagehand@bc45be1ab9bc:packages/sdk-ts/src/stagehand.ts#L371-L372` (`source: "client"` sent to the worker); P2 §6 discovery row (SRC-P2-006); P12 §8 (browser and computer use "integrate behind `tools` and `sandbox`").
**Retrieved:** 2026-10-22T22:15:00Z–22:16:26Z
**Counter-evidence:** Anthropic also documents provider-native `browser_toolset_20260801` and `computer_toolset_20260801` client toolsets (tool-search page, saved copy L599–L602), so one dialect offers a model-trained browser surface that a third-party driver does not. The hosted Browserbase path needs an account, which is an operator decision under Q-17 before any spike.
**Implication for the spec:** §6.6. The browser is a C1 integration: an MCP server (local Stagehand-class or hosted) by default, and a C2 in-process adapter that routes Stagehand's model calls through `ModelClient` with purpose `tool`. The browser runs under the sandbox and egress policy. REQ-KRN-431.
**Outline delta:** EXTENDS landscape row L14 (Stagehand as the candidate browser dependency) with the integration shape.

### F18 — Interactive shells are bounded by yield windows and output caps, and Node has no PTY of its own

**Claim:** Codex's `unified_exec` uses yield windows of 250 ms to 30 s, 10,000 output tokens per read, a 1 MiB buffer and at most 64 processes. Agents JS's sandbox shell takes `yield_time_ms` and a model-supplied `max_output_tokens`. Gemini CLI can background a command and return its PID. Node's `child_process` has no pseudo-terminal option, `node-pty` 1.1.0's macOS prebuild failed as published, and L1 places PTY allocation in the Rust exec helper.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); local-measurement (via L1)
**Evidence:** P6 F20; P6 F3; P4r1 F5; L1 F4 and summary item 3; P6 REQ-POS-622 (`ExecHandle` as an RPC-able contract including PTY).
**Retrieved:** 2026-10-22T22:09:04Z–22:20:00Z
**Counter-evidence:** Bun has a built-in PTY (Q-46 question text), but Bun gets no C0 promise.
**Implication for the spec:** §6.4. C0 `shell` is non-interactive through `ExecHandle.exec`. PTY sessions are C1 and depend on the sandbox part's PTY capability (S1/S2 with L1's helper). REQ-KRN-430.
**Outline delta:** none (confirms the tiering in meta-plan §5 row 5).

### F19 — Tool facts fit R1's families with five small K3 kinds for three missing facts; everything else rides on effect events

**Claim:** R2 measured a tool call at five durable events of about 1.4 KB, in two commit groups around dispatch, with arguments and outputs as captured content by keyed reference. Three tool facts have no home in R1's families:
- calls rejected before they become effects, which K1's guard counters must be derivable from (INV-10);
- the model-visible tool surface and its changes, which INV-5 and P3 REQ-POS-301 require on the record;
- per-server MCP connection facts (negotiated revision, server identity), which P2 REQ-POS-222, P4 REQ-POS-419 and P6 REQ-POS-616 require.
**Status:** UNVERIFIED (design derivation; event volume not measured for the new kinds)
**Evidence class:** derivation
**Evidence:** R2 F11 and §3.5 commit groups; R2 §4 (captured content; structural artifacts such as "tool declarations rendered from the plan" use plain `sha256`); R1 §5.2 families 5 and 11; K1 §5.6 INV-5 and INV-10, §7.1 (directives ride in executing events); R2 §8.2 (`exec_code` rides on `effects.effect.intended`).
**Retrieved:** 2026-10-22T21:56:47Z–21:59:00Z
**Counter-evidence:** A `tools.call.rejected` kind adds one event per invalid call. These are rare in a working run but common in a degenerate one; the consecutive-malformed guard bounds them.
**Implication for the spec:** §3.7 (kinds and payloads). R2 decides retention and confirms. REQ-KRN-406.
**Outline delta:** EXTENDS OL-030 and OL-046 (tool facts on the one record).

### F20 — Final-output validation needs the same pipeline as arguments, plus detection of silent provider downgrades

**Claim:** Final outputs arrive by one of two routes:
- native structured output (OpenAI `response_format`, Anthropic `output_config.format`, both rendered by K4);
- a final-output tool: goose's `recipe__final_output` validates with `jsonschema` and returns the errors for repair.

Agents JS types an invalid final output as a recoverable error, and K1 bounds repair at `maxRepairAttempts`. Provider strict modes either restrict the schema subset (Anthropic) or fall back to best effort without failing (OpenAI Responses). So a final output can never be trusted as schema-valid because strict was requested. FND-K4-021 routes these fixtures to K3 and K6.
**Status:** VERIFIED (inputs); the fixture set is a derivation
**Evidence class:** inspected-code (via notes); official-docs; derivation
**Evidence:** P9 goose tools row (`final_output_tool.rs#L154-L177` as read by P9); P6 F1 (`invalidFinalOutput`); K1 §5.9 and REQ-KRN-120; F10 (OpenAI silent fallback; Anthropic subset); K4 open question and `docs/planning/registers/findings.csv` FND-K4-021 ("the structured-output fixtures were deferred to the loop unit with K3"); A4 F22 ("Final or submit outputs are validated the same way").
**Retrieved:** 2026-10-22T21:56:47Z–22:20:00Z
**Counter-evidence:** None found. K6 owns acceptance of what a final output *means*. K3 owns only whether it is well-typed.
**Implication for the spec:** §9.3 (fixture list) and `submit` (§6.1). REQ-KRN-416, REQ-KRN-417.
**Outline delta:** EXTENDS OL-116 to final outputs.

### F21 — Out-of-process tool providers should be MCP; the component host can reuse Codex's code-mode host handshake shape

**Claim:** K7 asks whether out-of-process tool providers should be MCP servers wherever possible, and which host-protocol revision and negotiation rule C1 should adopt. MCP already gives a versioned, negotiated, typed tool-provider protocol with discovery, caching, errors, an extension mechanism and long-running tasks. Codex's code-mode host is the one audited out-of-process component protocol. It shows the negotiation shape a non-tool component host needs:
- a client hello with offered versions and required and optional capabilities (overlapping required and optional is an error);
- a host hello naming the selected version and capability set;
- typed rejections: `noCompatibleVersion` with the supported list, `missingRequiredCapability`, `invalidHello`;
- operation request, cancel and yield messages;
- delegate request and response for callbacks;
- integer protocol versions starting at `V1`.
**Status:** VERIFIED (Codex protocol shape); the recommendation is a derivation
**Evidence class:** inspected-code; derivation
**Evidence:** `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/host/message.rs#L104-L127` (`HostHello { selected_version, capabilities }`), `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/host/message.rs#L129-L160` (`connection/hello`, `operation/request`, `operation/cancel`, `operation/yield`, `delegate/response`, `connection/ready`, `connection/rejected`); `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/host/error.rs#L7-L19` (reject reasons); `openai/codex@c465563aa962:codex-rs/code-mode-protocol/src/host/mod.rs#L16-L19` (named capabilities); K7 §4.4 and open question 6; CONVENTIONS §10 negotiation rule.
**Retrieved:** 2026-10-22T22:10:00Z–22:12:47Z
**Counter-evidence:** MCP is heavier than a private pipe protocol (JSON-RPC framing, per-request `_meta`). K7 F8 already accepts per-call serialisation for out-of-process components, and a tool provider already pays a sandboxed spawn.
**Implication for the spec:** §9.2. REQ-KRN-445.
**Outline delta:** EXTENDS OL-053 (one more versioned protocol, Heniochos-owned).

### F22 — The OTel GenAI conventions at the pin define tool-call span attributes, all at development stability, with arguments and results marked sensitive

**Claim:** `registry.yaml` at PIN-071 defines the following, each "development" stability:
- `gen_ai.tool.name`;
- `gen_ai.tool.call.id` ("if and only if one was supplied");
- `gen_ai.tool.description` (may be sensitive);
- `gen_ai.tool.type` (`function`, `extension`, `datastore`);
- `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result` (sensitive);
- `gen_ai.tool.definitions`;
- the `execute_tool` operation.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L516-L547` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L548-L556`; `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L683-L684`.
**Retrieved:** 2026-10-22T22:12:47Z–22:16:26Z
**Counter-evidence:** None. T1 owns the mapping and the semconv revision.
**Implication for the spec:** The tool definition carries what T1 needs (canonical name, surface name, call id from the provider, a `type` mapping, content capture policy). §3.3 `observability`; REQ-KRN-407.
**Outline delta:** none (input to T1).

---

## 3. Part K3-A — the tool registry and the tool definition schema (`tools`)

### 3.1 Responsibility and boundary

- **Owns.**
  - The `ToolDefinition` schema.
  - The two closed vocabularies `heniochos/effect-class@1` and `heniochos/capability@1` (requirement side).
  - The `ToolProvider` contract that fills K7's `tools/provider` slot.
  - The `ToolRegistry` that merges providers into an immutable, digested snapshot per run.
  - The name-conflict rule.
  - The registry's ledger kinds (§3.7).
- **Does not own.**
  - What a capability grants, or how it is attenuated (S3).
  - What R3 does with an effect class.
  - Trust admission of third-party providers (S6).
  - The definition document that selects providers (K7).
  - Rendering declarations into a provider dialect (K4).
- **Boundary rule.** The registry describes. It never grants, dispatches or renders. A definition is a *claim* by its provider; only `authority` turns a claim into a decision (A3 REQ-ARCH-103). A missing or unknown field resolves to the most cautious value (F1), so a provider that says nothing gets the least behaviour, never the most.

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| Free-form per-tool flags (replay hint, concurrency boolean, timeout) | pi `replay`/`executionMode` (P3 F4); DeepSeek Harness `isConcurrencySafe` (P2 F3) | **Rejected as the contract; kept as inputs.** Consumers cannot be exhaustive over free flags (F1). Each flag maps into a declared field below. |
| MCP annotations as the effect model | MCP `ToolAnnotations` (F1, F2) | **Rejected as authority; mapped as hints.** They are untrusted by specification, optional, and cannot express compensation or idempotency keys. The mapping is in §7.7. |
| Tool-level permission strings (`allow: ["edit"]`) | most CLIs' allowlists (P5 F26 as summarised in REQ-POS-519) | **Rejected.** Too coarse (F3). Requirements are computed from the validated arguments. |
| A capability *policy* language inside `tools` | Cloudflare Think `permissions` checked before approval (P7 F4) | **Rejected.** That is S3's. `tools` emits requirements; S3 evaluates them. |
| **Chosen:** a typed definition with two closed, versioned vocabularies, per-call derivation functions, and conservative defaults | F1–F3 | **Adopted.** |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only (A3 REQ-ARCH-113). Vocabulary ids are recorded on every run that uses them.
type EffectClass = 'pure' | 'observe' | 'idempotent' | 'compensable' | 'irreversible'      // 'heniochos/effect-class@1' (§3.4)
type CapabilityKind =                                                                      // 'heniochos/capability@1' (§3.5)
  | 'fs.read' | 'fs.write' | 'exec' | 'exec.unsandboxed' | 'net.fetch' | 'net.search' | 'browser'
  | 'mcp.call' | 'model.call' | 'secret.use' | 'principal.ask' | 'spawn' | 'code.exec' | 'state.write'
  | `_${string}`                                                                           // extension kinds (A3 §7.3)
interface CapabilityRequirement {
  kind: CapabilityKind
  scope: JsonObject                       // kind-specific, §3.5; derived from validated arguments
  derivedFrom: JsonPointer[]              // which argument paths produced the scope (for previews and audits)
}

interface ToolDefinition {
  id: ToolId                              // stable, namespaced: 'heniochos.fs.edit', 'mcp.<serverId>.<toolName>', '<pkg>.<name>'
  version: SemVer
  provenance: ToolProvenance
  model: ModelFacingCore                  // canonical, provider-neutral (§5 renders it per model)
  effect: EffectSpec                      // §3.4
  authority: AuthoritySpec                // §3.5
  execution: ExecutionSpec                // §4.6, §4.7
  output: OutputSpec                      // §4.8
  cost: CostSpec
  observability: ObservabilitySpec        // F22
  validation: ValidationSpec              // §4.3
  family?: { id: string; variant: string } // e.g. { id: 'edit', variant: 'exact-unique' | 'drift-tolerant-cascade' | 'apply-patch' }
  knobs: KnobSpec[]                       // K7 §3.3: every configurable field has an effect test (K7 §5.6)
  tier: 'C0' | 'C1' | 'C2'
}

type ToolProvenance =
  | { kind: 'builtin'; package: PackageRef }                                    // first-party
  | { kind: 'package'; package: PackageRef; implDigest: Digest; admission?: AdmissionRef }   // S6 record for in-process placement (K7 §4.4)
  | { kind: 'mcp'; server: McpServerId; toolName: string; listDigest: Digest; revision: McpRevision; trust: 'admitted' | 'unadmitted' }
  | { kind: 'provider'; dialect: Dialect; providerTool: string }                  // executed by the model provider (K4 'provider_tool' event)
  | { kind: 'host'; seam: 'kernel' | 'verify' }                                   // host-authored tools such as 'submit' (§6.1)

interface ModelFacingCore {
  name: string                            // canonical name; the surface may rename per dialect (§5.3)
  description: string                     // canonical; a profile 'tool-surface' rule may override per model (K4 §4.4)
  input:
    | { form: 'json'; schema: JsonSchema2020 }                                    // the default; root type 'object'
    | { form: 'text'; grammar?: { syntax: 'lark' | 'regex'; definition: string };  // free-text tools (F10), e.g. apply_patch, code
        json: JsonSchema2020 }                                                    // the JSON wrapping used on dialects without free-text tools
  outputSchema?: JsonSchema2020           // validated on every result (§4.8); MCP 'outputSchema' maps here
}

interface EffectSpec {
  class: EffectClass                      // the declared class: the ceiling for a classifier, and the class used when none runs
  classify?: (args: ValidatedArgs) => EffectClass   // pure, total, may only return a class at or below 'class' in caution order (§3.4)
  idempotency: 'natural' | 'precondition' | 'key' | 'none'   // how a repeat is made safe; 'precondition' = pre-image digest check (§6.2)
  compensation?: { tool: ToolId; from: 'preimage' | 'result' }   // availability, separate from class (F2 counter-evidence)
  boundary: 'none' | 'workspace' | 'host' | 'external'   // what the effect reaches (P2 REQ-POS-223); 'none' only for pure
}

interface AuthoritySpec {
  requires: (args: ValidatedArgs, ctx: CallContext) => CapabilityRequirement[]   // pure and total; [] only for 'pure' tools
  risk: 'low' | 'medium' | 'high'         // a hint to S3's presets; never a grant
  openWorld: boolean                      // reaches entities outside the workspace and the run (MCP openWorldHint semantics)
  outputTrust: 'trusted' | 'untrusted'    // the label results carry into context (S5 consumes it; C0 records it)
  preview: (args: ValidatedArgs) => ApprovalPreview   // what a human approves; never a truncation of what executes (P7 F4)
}

interface CostSpec {
  kind: 'none' | 'compute' | 'model' | 'metered'      // 'model': the tool calls a model (Stagehand, LLM fixer); 'metered': a paid API
  dimensions: BudgetDimension[]           // K1 §5.3 dimensions the call charges: always 'tool_calls'; plus 'sandbox_ms', 'cost_usd', ...
  estimate?: (args: ValidatedArgs) => Partial<BudgetVector>   // for the guard's pre-dispatch admission; absent = unpriced (K1 rule 4)
}

interface ObservabilitySpec {
  otelType: 'function' | 'extension' | 'datastore'    // gen_ai.tool.type (F22)
  capture: { args: 'content' | 'digest' | 'none'; result: 'content' | 'digest' | 'none' }   // R2 captured content; default 'content'
  attributes: string[]                    // non-sensitive span attributes this tool adds (allowlist)
}

interface ToolProvider {                  // fills K7's 'tools/provider' slot (K7 §3.4)
  readonly id: ProviderId                 // 'heniochos.coding', 'mcp:<serverId>', '<pkg>#<export>'
  list(ctx: ProviderContext): Promise<ToolDefinition[] | Refusal>
  onChange?(listener: (reason: 'list_changed' | 'reconnected') => void): () => void   // MCP notifications (§7.4)
  close(): Promise<void>
}

interface ToolRegistry {
  readonly digest: Digest                 // sha256 over JCS of the sorted definitions' structural fields (R2 F14)
  readonly vocabularies: { effectClass: 'heniochos/effect-class@1'; capability: 'heniochos/capability@1' }
  get(id: ToolId): ToolDefinition | undefined
  list(filter?: { family?: string; provenance?: ToolProvenance['kind'] }): ToolDefinition[]
  refresh(provider: ProviderId): Promise<RegistryDelta>   // a new snapshot; recorded before the next model request (§3.7)
}
declare function createToolRegistry(
  providers: ToolProvider[],
  o: { conflicts: 'refuse' | 'namespace'; sink?: EventSink; clock?: MonotonicClock }
): Promise<ToolRegistry | Refusal>        // duplicate ids → typed refusal; never last-writer-wins
```

### 3.4 The effect-class vocabulary `heniochos/effect-class@1` (consumed by R3)

| Class | Meaning | What R3 may do when it does not know whether the call ran | Replay rule | Typical tools |
|---|---|---|---|---|
| `pure` | No I/O beyond its inputs; result is a function of arguments | Recompute | Recompute or serve; both must agree | `submit`, JSON transforms, code-mode script body (its nested calls are separate effects, §8) |
| `observe` | Reads external state; changes nothing | Re-execute | **Serve the recorded result** (the world may have changed) | `read`, `glob`, `grep`, `web_fetch` (GET), MCP tools with an admitted `readOnlyHint` |
| `idempotent` | Changes state; repeating with the same arguments or key leaves the same state | Re-execute with the same arguments or idempotency key | Serve | `write`; `edit` and `apply_patch` with pre-image digests (§6.2); MCP tools with an admitted `idempotentHint` |
| `compensable` | Changes state that is not safe to repeat but has a declared compensation | Run the compensation, then let the effect policy decide | Serve | package tools that declare an undo tool |
| `irreversible` | Changes state; cannot be safely repeated or undone | Never re-execute; settle `unknown` and surface it | Serve | `shell` (default), browser actions, unadmitted MCP tools, `spawn` |

Rules:
1. **Order of caution.** `pure < observe < idempotent < compensable < irreversible`. A per-call `classify` may return a class *at or below* the declared `class` (for example `shell` classifies an allowlisted read-only command as `observe`). It may never return a higher one, because the declared class is the ceiling that authority and the effect policy plan for. Classifier errors return the declared class.
2. **Defaults.** A definition without an effect spec is refused at registry construction for first-party and package tools. MCP and other foreign tools get `irreversible` unless trust-admitted mappings apply (§7.7).
3. **Separate fields.** Compensation availability and the idempotency mode are separate fields (F2 counter-evidence). R3 decides what each class means for delivery semantics (at-least-once with key, at-most-once with confirmation) and may refine the mapping in its note; K3's contract is that every tool has exactly one class per call, recorded on `effects.effect.intended`.
4. **Versioning.** `@1` is closed. New classes need `@2`, recorded per run, and a consumer that sees an unknown class treats it as `irreversible`.

### 3.5 The capability vocabulary `heniochos/capability@1` (consumed by S3)

| Kind | Scope fields (derived from validated arguments) | Example tool | Notes |
|---|---|---|---|
| `fs.read` | `paths: PathPattern[]` (resolved, workspace-relative or granted root) | `read`, `glob`, `grep` | S1 enforces reads at the OS layer where the backend can (P4 F14 counter: Kilo confines writes, not reads) |
| `fs.write` | `paths`, `mode: 'create' \| 'modify' \| 'delete'` | `write`, `edit`, `apply_patch` | Writes go through `ExecHandle` so the OS boundary applies (P4 REQ-POS-409) |
| `exec` | `program`, `argv?`, `cwd`, `network: 'none' \| 'proxy'`, `pty: boolean` | `shell` | Always under the sandbox (Q-41) |
| `exec.unsandboxed` | same as `exec` | `shell` with an explicit unsandboxed request | Named weaker mode; one-shot; never auto-grantable (S1 REQ-SEC-112) |
| `net.fetch` | `hosts: HostPort[]`, `methods` | `web_fetch` | Through the egress proxy (S1 REQ-SEC-105) |
| `net.search` | `provider` | `web_search` | Provider-executed or adapter |
| `browser` | `origins`, `actions: ('navigate' \| 'act' \| 'extract')[]` | browser tools | Browser process under the sandbox |
| `mcp.call` | `server: McpServerId`, `tool` | every MCP tool | Plus any kind an admitted server's mapping adds (§7.7) |
| `model.call` | `purpose`, `maxCost?` | Stagehand adapter, LLM edit fixer, code-mode `llm()` | Charged to the run's budget, purpose-tagged (K1 REQ-KRN-133) |
| `secret.use` | `name` | tools that need a credential | Resolved by S4 outside model context; only the name is in the requirement |
| `principal.ask` | `channel` | MCP elicitation, clarification | Routed through S7's approval channel |
| `spawn` | `definition`, `carve` | W1's subagent tools | W1 owns the tool; K3 only reserves the kind |
| `code.exec` | `isolate`, `limits` | code mode `exec` | The isolate itself; nested calls carry their own requirements (§8) |
| `state.write` | `store: 'memory' \| 'skills' \| _string` | K5's memory and skill writes | K5 owns those tools |

Rules:
1. `requires` runs after strict validation and before `DecisionPoint` (§4.2). It is pure and total.
2. It returns an empty list only for `pure` tools. It never returns a scope wider than the arguments justify; for example `shell` with `cd /` still scopes `fs.*` to the sandbox's roots, because the sandbox policy, not the argument, bounds it.
3. Scopes are data the reference monitor can match. Free-text scopes are not allowed.
4. The vocabulary is K3's proposal for the requirement side only. S3 owns grants, attenuation for children (W1), the policy language and decision points, and may restructure kinds in `@2` (open question 2). Unknown kinds are denied by S3's default (P11 REQ-POS-1303 applied to kinds).

### 3.6 Standalone-adoption story

The `tools` part depends on `contracts` only (K7 REQ-KRN-204 correction), plus the seams it is given. A hand-rolled loop of about 100 lines, with no kernel, no `compose` and no ledger, can:
1. `createToolRegistry([codingTools({ exec }), mcpToolbox({ servers })])` and call `compileSurface(...)` (§5) to get declarations for any model SDK. The AI SDK is the common case; the surface renders to its `tools` record through a thin adapter.
2. On each model response, call `intake(proposals, surface)` (§4) to get typed `PreparedCall`s: valid, repaired or rejected, with the error text to send back.
3. For each valid call, read `call.effectClass` and `call.requires`, ask its own permission prompt or a `DecisionPoint`, then `dispatch(call, { exec, signal })`.
4. Optionally pass an `EventSink` (an in-memory one is enough) to get `tools.call.rejected` and `effects.*` records for later evals.

What it loses without other parts: durable effects (no `EffectGate`: a crash loses in-flight calls), enforced authority (no `DecisionPoint`: the loop's own prompt decides) and budgets (no guard). What it keeps: the typed pipeline, the vocabularies, the built-in tools under the sandbox, and the MCP client. The conformance kit runs exactly this loop (K7 §6, S0–S4; AC-K3-2).

### 3.7 Data model and ledger events

The registry snapshot and each compiled surface are **structural artifacts** (plain `sha256`, R2 §4.3), because they contain no captured content and must compare across runs (T3). Tool arguments, results and spilled outputs are **captured content** (keyed digests, encrypted under the conversation scope, R2 F13). MCP tool descriptions from unadmitted servers are structural but carry `trust: 'unadmitted'`.

| Kind | Owner | When | Key payload | Durability / retention | Tier |
|---|---|---|---|---|---|
| `tools.surface.recorded` | tools | before the first model request of a run, and before any request whose surface differs from the last recorded one (hydration, list change, model change) | `surfaceDigest`, `registryDigest`, `reason: 'initial' \| 'hydrated' \| 'list_changed' \| 'model_changed' \| 'toolset_changed'`, `added`, `removed`, surface artifact ref, `profileRules: id[]`, `strictState` per tool | dur / replay | C0 |
| `tools.call.rejected` | tools | a proposed call that fails intake (§4.4) | `surfaceName`, `toolId?`, `rejection`, `errors: { pointer, expected, received }[]` (≤5), `repairsTried`, raw arguments ref (content) | dur / eval | C0 |
| `tools.mcp.connected` | tools | an MCP server connection reaches a usable era | `server`, `era: 'modern' \| 'legacy'`, `revision`, `serverInfo`, capabilities and extensions digest, `listDigest`, `transport` | dur / audit | C0 |
| `tools.mcp.refused` | tools | negotiation finds no overlap, or the server is unusable | `server`, `offered`, `supported`, `code` | dur / audit | C0 |
| `tools.task.status` | tools | an MCP task changes status (not every poll) | effect ordinal, `taskId` (surface field), `status`, `pollIntervalMs`, `ttlMs` | dur / audit | C1 |

Everything else rides on events other parts own:
- `effects.effect.intended` carries the call's tool fields in its body: `toolId`, `toolVersion`, `surfaceName`, provider call id as a `surface` field (R2 §3.5: never a join key), `argsRef`, `repairs: RuleId[]`, `effectClass`, `requires`, `concurrency`, `timeoutMs`, `parentEffect?` and the directive (K1 §7.1).
- `effects.effect.settled` carries `outcome` (§4.4), `resultRef`, `structuredRef?`, `spill?: { handle, bytes, shown }` and `stop?: 'hard' | 'cooperative'`.
- `sandbox.exec.*` carries commands.
- `model.call.requested` carries the request digest, whose structural prefix includes the rendered declarations (R2 §4.3).

R2 decides retention and whether `tools.surface.recorded` folds into `model.call.requested` (open question 3).

```mermaid
stateDiagram-v2
  [*] --> loading: createToolRegistry(providers)
  loading --> refused: duplicate id / required provider refused (typed)
  loading --> ready: snapshot + digest
  ready --> compiled: compileSurface(model, toolset, profile) → tools.surface.recorded
  compiled --> compiled: same surface for next request (no event)
  compiled --> changed: hydration / list_changed / model change
  changed --> compiled: new surface recorded BEFORE the next request (K1 INV-5)
  ready --> [*]: close()
  refused --> [*]
```

### 3.8 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| `tools` consumes | `compose` · K7 | the `tools/provider`, `tools/args` and `tools/output` slot fillers and their knobs |
| | `model` · K4 | the capability record (`tools.strictSchemas`, `parallel`, deferral support), dialect, `tool_call` events |
| | `profiles` · K4/I3 | resolved `tool-surface` rules (§5.3) |
| | `sandbox` · S1/S2 | `ExecHandle` for every file and command tool; PTY at C1 |
| | `authority` · S3/S7 | `DecisionPoint.decide(ProposedEffect)` where `ProposedEffect` carries `requires`, `effectClass`, `preview` |
| | `effects` · R3 | `EffectGate.begin/settle`; the effect class and idempotency mode as inputs |
| | `ledger` · R2 | `EventSink`; content store for arguments, results and spills |
| | `egress`, `trust` · S4, S6 | credentials by handle for MCP and web tools; admission records for packages and MCP servers |
| Consumers of `tools` | `kernel` · K1 | `ToolRuntime` (surface, intake, plan, dispatch); typed `CallOutcome` for guards |
| | `effects` · R3 | effect class per call; compensation refs; MCP task handles |
| | `authority` · S3 | capability requirements; risk; previews |
| | `trace` · T1 | `execute_tool` spans with name, call id, type, capture policy (F22) |
| | `evals`, `experiments` · E1, E2 | rejected-call and repair records (tool-call validity), surface digests and edit variants as factors |
| | `context` · K2 | spill handles and recaps; surfaces for prompt-size accounting |
| | `hosting` · H1 | the same vocabularies, to label hosted participants' reported tool calls (`mediation: reported`) |

### 3.9 Failure and recovery

- **Duplicate tool id or surface name.** Refused at construction with both providers named. With `conflicts: 'namespace'`, MCP tools are already namespaced by configured server id (§7.7), and two packages exporting the same id are still refused.
- **A required provider fails** (an MCP server named as required by the definition cannot connect or negotiate): `refused/unsupported_requirement` at admission (K1 §6.3 row 40). An optional provider's failure is recorded (`tools.mcp.refused`) and its tools are absent from the surface.
- **Invalid foreign definitions.** These cover an MCP tool whose `inputSchema` is not a valid JSON Schema, that violates `$ref` bounds, or whose `x-mcp-header` is invalid on HTTP. Such a tool is excluded individually, with a warning on `tools.mcp.connected` (`excluded: [{ tool, reason }]`), as the specification requires (F15); the rest of the server stays usable.
- **List change mid-run.** A new registry snapshot is taken, and the next surface is recorded before the next request. Calls already in flight keep the definition they were admitted under (their `toolVersion` and `listDigest` are on the intent).
- **Resume.** The registry is rebuilt from providers. Recorded effects are resolved by R3's policy against the *recorded* definition fields on the intent, not against whatever the server now lists. A new proposal naming a tool that disappeared is `unknown_tool`.

### 3.10 Authority and security obligations

- The registry confers no authority. `risk`, `effect.class`, `openWorld` and MCP annotations are inputs to S3, never grants (P3 REQ-POS-311).
- A provider cannot declare its tools less cautious than its provenance allows: unadmitted package and MCP tools are capped at `irreversible`, `openWorld: true`, `outputTrust: 'untrusted'` (§7.7).
- Tool descriptions and schemas from third parties enter the model's context. They are recorded as structural artifacts with their provenance, so S5 (C2) can label them and evals can attribute injection attempts (X2 scenario S-e).
- Package tools that run in-process need an S6 admission record at an exact `implDigest` (K7 §4.4). Otherwise they are placed `component-host` or refused.

### 3.11 Resource expectations

- Registry construction is one pass over provider lists, plus JCS hashing per definition: milliseconds for tens of tools. Hundreds of MCP tools mean one `tools/list` per server, cached by `ttlMs` (§7.4). Not measured.
- Per call, `classify`, `requires` and `concurrency` are pure functions over validated arguments: negligible next to dispatch (hypothesis).
- One `tools.surface.recorded` per run plus one per change. One `tools.call.rejected` per invalid call.

### 3.12 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-1 | Every shipped built-in and every MCP-imported tool in the conformance fixtures has exactly one effect class and a non-empty capability requirement list (empty only for `pure`). A definition missing either is refused (first-party) or defaulted to `irreversible` plus `mcp.call` (foreign), asserted per row. | fixture-verified | C0 |
| AC-K3-2 | The standalone kit (§3.6) runs a hand-rolled loop with `tools` plus `sandbox` only, against recorded model responses, and produces the typed outcomes of §4.4 with no kernel installed (K7 S0–S4). | fixture-verified | C0 |
| AC-K3-3 | Changing any structural field of any definition (schema, class, classifier version, requirements function version, knob value) changes the registry digest; changing only a display title does not. | fixture-verified | C0 |
| AC-K3-4 | An effect-class classifier that throws or returns a class above the ceiling yields the ceiling and a recorded warning. | fixture-verified | C0 |

### 3.13 Tier hypothesis, build round and theses

C0 (build round 1): the definition schema, both vocabularies at `@1`, the registry, built-in and MCP providers, `tools.surface.recorded`, `tools.call.rejected`, `tools.mcp.*`. C1: package providers placed `component-host`, admitted MCP annotation mappings (with S6), `tools.task.status`. Theses: T2 supports (every tool call carries the inputs enforcement needs), T1 supports (tool facts on the one record), T7 supports conditionally (§3.6; the kit must pass).

---

## 4. Part K3-B — the call pipeline: intake, validate → repair → strict, dispatch and results

### 4.1 Responsibility and boundary

- **Owns.**
  - The `ToolRuntime` seam K1 calls (`declarations`, `validate`, `dispatch` in K1 §3.3, refined below).
  - The intake and validation pipeline, the named repair rules, and the typed `CallOutcome`.
  - The concurrency planner, timeout behaviour per placement, and result handling: output schema validation, model-visible budget, spill to handles.
  - The `tools/args` chain and `tools/output` strategy slots (K7 §3.4).
- **Does not own.**
  - The guards that count outcomes (K1 §5.5), the decision (S3), the effect lifecycle (R3).
  - The command execution and kill (S1/S2).
  - The final acceptance of outputs (K6).
- **Boundary rule.** Nothing reaches `DecisionPoint` or `EffectGate` unless it passed strict validation. Nothing reaches `ExecHandle` or a server unless `DecisionPoint` permitted it and `EffectGate` recorded the intent (K1 INV-2).

### 4.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Repair before validation, always | Pydantic `json-repair` in `before_tool_validate` (P5 F8); pi `prepareArguments` (P3 F4) | **Partly adopted:** for syntax only (unparseable text). Applied to schema-valid calls, it can change a valid call's meaning (F4). |
| Validate, then fail with no repair | Gemini CLI (P4r1 F3); DeepSeek Harness (P2 F6) | **Rejected as default.** It wastes model round-trips on mechanical type slips (`"20"` for `20`) that a schema can resolve unambiguously. It remains available: the repair chain is removable (K7 §3.4). |
| A model-based repair callback | AI SDK `repairToolCall` (F4); Gemini LLM edit fixer (P4r1 F4) | **Opt-in only.** A second model call has cost and its own failure modes; when enabled it is a `validation`-purpose model call recorded on the ledger. |
| Generic error string to the model | Agents JS default (P6 F3) | **Rejected** (F5). |
| **Chosen:** parse (syntax repair) → validate → schema repair on failure → strict, then authority, effect and dispatch | AI SDK ordering (F4) plus opencode's unambiguity rule and Hermes' keep-original rule | **Adopted.** |

### 4.3 The pipeline, stage by stage

```text
for each tool_call in the step's proposals (K4 ModelEvent 'tool_call': name, argumentsJson, parsed | { malformed }):
  0. INTAKE        if the step's stop reason is 'max_tokens'      → reject 'truncated_arguments' (K1 INV-4); no later stage runs
                   if the call is provider-executed ('provider_tool') → record only; it already ran at the provider (§6.5)
  1. RESOLVE       surface name → ToolId via the surface's name map (§5.3)
                   miss → name repair if exactly one candidate under the rules N1–N3 below, else reject 'unknown_tool'
                          (the error lists up to five nearest surface names)
  2. PARSE         argumentsJson → value; for form 'text' tools, the raw text is the value (grammar-checked in stage 3)
                   unparseable → syntactic repair S1–S4 (below); still unparseable → reject 'unparseable'
  3. VALIDATE      value against the canonical input schema (JSON Schema 2020-12; $ref and composition bounds per MCP SEP-2106)
                   plus the tool's semantic checks (e.g. a regex compiles; a line range is ordered)
                   valid → stage 6 with repairs = [] (a valid call is NEVER altered)
  4. REPAIR        only after a validation failure: apply the tool's enabled schema-guided rules R1–R7, each only where
                   the schema admits exactly one reading; an ambiguous repair keeps the original value
                   optional 'model' repair (off by default): one validation-purpose model call, recorded
  5. STRICT        re-validate the repaired value against the same schema and semantic checks
                   fail → reject 'invalid_arguments' with ≤5 errors (JSON pointer, expected, received)
  6. DERIVE        effectClass := classify(args) ≤ class; requires := requires(args, ctx); concurrency := concurrency(args);
                   timeoutMs := min(args.timeoutMs?, tool.maxMs) or tool.defaultMs; preview := preview(args)
  7. HAND-OFF      → K1 'dispatch' directive admission (guard counters) → DecisionPoint.decide → EffectGate.begin → dispatch
```

**Name repair** (only when exactly one tool matches):
- N1: case-folding;
- N2: a dialect's reserved-prefix normalisation (for example a model dropping an `mcp__server__` prefix that exactly one tool carries);
- N3: aliases the tool declares.

**Syntactic repair** (only for unparseable text, never after a `max_tokens` stop):
- S1: trailing commas;
- S2: unescaped control characters inside strings;
- S3: one level of double-encoding (a JSON string that parses to an object);
- S4: code-fence or prose wrapping around a single JSON object.

**Schema-guided repair** (each a named transform, `tools/args` chain components, individually removable):
- R1: a stringified object or array → the parsed value, where the schema expects object or array;
- R2: a numeric or boolean string → number or boolean, where the schema expects exactly that type;
- R3: `null` or `{}` for an optional property → omitted;
- R4: a scalar → a one-element array, where the schema expects an array of that scalar type;
- R5: additional properties on a closed object → dropped, *only* if none is within edit distance 2 of a declared property (otherwise reject, because the model probably misspelt a field);
- R6: an enum value differing only in case → the declared value;
- R7: a typed dictionary's values coerced by R2.

These follow opencode's nine rules (F4) minus the positional-tuple rule, with Hermes' keep-original rule on ambiguity. The rule set is versioned (`heniochos/repair-rules@1`), and each applied rule id is recorded.

### 4.4 Interfaces

```ts
// contracts
type Rejection = 'truncated_arguments' | 'unknown_tool' | 'unparseable' | 'invalid_arguments'
type CallOutcome =                                                   // exactly one per proposed call; K1's guards read these
  | { kind: 'rejected'; rejection: Rejection; errors: ArgError[] }    // never dispatched; counts toward maxConsecutiveMalformed
  | { kind: 'denied'; decision: DecisionRef }                         // DecisionPoint said deny (or approval expired, K1 §5.8)
  | { kind: 'ok'; result: ToolResult }
  | { kind: 'tool_error'; errorClass: ToolErrorClass; message: string; result?: ToolResult }   // ran and failed; tool-error guards
  | { kind: 'timeout'; stop: 'hard' | 'cooperative'; acknowledged: boolean }                  // K1 REQ-KRN-119
  | { kind: 'cancelled'; stop: 'hard' | 'cooperative' }               // run or parent cancel (K1 §5.10)
  | { kind: 'unknown' }                                              // may have run; R3's effect policy owns what happens next
type ToolErrorClass =
  | 'execution_failed'   // the tool's own error (MCP isError: true; non-zero exit is NOT an error: exit code is data)
  | 'output_invalid'     // result violated the declared output schema (§4.8); cause is the tool, not the model
  | 'precondition_failed'// e.g. edit pre-image digest mismatch (§6.2)
  | 'provider_unavailable' | 'remote_protocol_error' | 'sandbox_refused' | 'resource_limit' | `_${string}`
interface ArgError { pointer: JsonPointer; expected: string; received: string }

interface ToolRuntime {                          // K1 §3.3 'ToolRuntime', refined
  surface(req: SurfaceRequest): ToolSurface      // K1 'declarations()' (§5)
  intake(step: StepProposals, surface: ToolSurface): PreparedCall[]   // K1 'validate(call)', for the whole step, in source order
  plan(calls: PreparedCall[], cap: number): Batch[]                   // §4.6; cap = execution envelope maxParallelCalls
  dispatch(call: AdmittedCall, s: DispatchSeams): Promise<CallOutcome>   // K1 'dispatch(call, { decide, exec, effects })'
}
type PreparedCall =
  | { valid: true; toolId: ToolId; args: ValidatedArgs; repairs: RuleId[]; effectClass: EffectClass;
      requires: CapabilityRequirement[]; concurrency: Concurrency; timeoutMs: number; preview: ApprovalPreview;
      providerCallId: string; parent?: EffectOrdinal }
  | { valid: false; outcome: Extract<CallOutcome, { kind: 'rejected' }>; providerCallId: string; modelText: string }
interface DispatchSeams { decide: DecisionPoint; effects: EffectGate; exec?: ExecHandle; model?: ModelClient;
                          sink: EventSink; content: ContentWriter; signal: AbortSignal; credentials?: CredentialSource }
```

**Model-visible error text** (one template per rejection, versioned with the surface):
- `invalid_arguments`: "`edit` rejected: `/edits/0/old_text` expected string, received number; `/path` is required." This names the tool, gives at most five pointer errors, and suggests nothing beyond the schema.
- `unknown_tool`: "no tool `edti`; did you mean `edit`?"
- `truncated_arguments`: "your response hit the output limit before this call was complete; re-issue it with shorter arguments" (P3 REQ-POS-302).

Every rejection is answered on the same provider call id (A4 F22), so the transcript stays well formed for providers that require a result per call.

### 4.5 Guard mapping (K1 §5.5 rule 8; §6.3 rows 20, 24, 28)

| `CallOutcome` | Counts toward | Why |
|---|---|---|
| `rejected` (any) | `maxConsecutiveMalformed` | The model did not form a valid call (K1 §5.9; P4r1 REQ-POS-702) |
| `tool_error`, `timeout` | `maxConsecutiveToolErrors`; `maxIdenticalToolErrors` keyed by `(toolId, errorClass)` | The call was valid and the world refused or failed |
| `denied` | `maxIdenticalToolErrors` keyed by `(toolId, 'denied')` only | Repeatedly asking for a denied thing is a loop; one denial is information |
| `ok`, `cancelled`, `unknown` | resets the consecutive counters (`ok` only) | — |

K1 owns the thresholds and the terminal reasons. K3's contract is that every proposed call yields exactly one `CallOutcome` recorded on the ledger (`tools.call.rejected` or `effects.effect.settled`), so the counters are ledger-derivable (K1 INV-10).

### 4.6 Concurrency (answers part of K1 open question 7)

- **Classifier.** Each tool declares `concurrency(args) → { mode: 'shared' | 'exclusive'; keys?: ResourceKey[] }`, not model-visible (P2 F3). An absent classifier, a thrown classifier or an unknown tool means `exclusive` (P4 REQ-POS-404).
- **Keys.** `fs:<resolved path>`, `proc:<session>`, `mcp:<server>`, `browser:<context>`, or `*`. `read`, `glob` and `grep` are `shared` with `fs:` keys. `write`, `edit` and `apply_patch` are `exclusive` on their path keys. `shell` is `exclusive` on `*`, unless its classifier proves a read-only command, in which case it is `shared` on `*`-read. MCP tools are `exclusive` on `mcp:<server>` unless admitted `readOnlyHint` (§7.7).
- **Planner.** `plan(calls, cap)` walks proposals in source order and builds batches:
  - a call joins the current batch if it is `shared` and no call already in the batch holds a conflicting key (exclusive against anything on the same key, or `*`);
  - otherwise it starts the next batch;
  - a batch never exceeds `cap` (K1 `maxParallelCalls`, default 4);
  - results are reported in source order (pi's ordering, P3 F4);
  - the per-call rule replaces pi's whole-batch rule (P3 F4 implication).
- **Model ordering hints.** A dialect or tool argument asking to wait for previous calls (Gemini's `wait_for_previous`, P4r1 F3) may only *split* batches further. It never merges them.
- **Batch admission.** K1's C1 seam `admitToolBatch` receives the planned batches and may serialise further. It may not parallelise what the planner made exclusive.
- **Effects stay per call.** Each call in a batch has its own intent, decision and settle. A parallel batch means concurrent dispatch, never one combined effect.

### 4.7 Timeouts and cancellation (answers part of K1 open question 7)

| Placement | `stop` on timeout or cancel | Mechanism | `acknowledged: false` means |
|---|---|---|---|
| `sandboxed-exec` (shell, file tools through `ExecHandle`) | `hard` | `ExecHandle` kills the process group; S1 `--die-with-parent`, PID namespace | n/a (a hard stop is always acknowledged by the kill) |
| `component-host`, MCP stdio server | `hard` for the host process; `cooperative` for the request | cancel the request, then kill the host if it does not answer within `graceMs` | the server may have completed the call |
| MCP over HTTP | `cooperative` | `notifications/cancelled`, or `tasks/cancel` for a task (F14) | the server may have completed the call |
| `in-process` (pure helpers, `submit`) | `cooperative` | `AbortSignal` | the code may still be running |
| `isolate` (code mode) | `hard` | QuickJS interrupt handler and worker termination (§8.4) | n/a |
| `provider` | n/a | the provider bounds it | — |

Rules:
1. Each tool declares `timeout: { defaultMs, maxMs }`. The run's `toolCallMs` (K1 §5.8, default 120 s) applies when a tool declares none. A model-supplied `timeoutMs` is clamped to `maxMs`.
2. `stop` is derived from placement, never declared by the tool, so a tool cannot claim a hard stop it cannot deliver (K1 REQ-KRN-119).
3. A `cooperative` stop that the tool or server did not acknowledge within `graceMs` (default 5 s) settles the call `unknown` when its effect class is above `observe`, and `timeout` otherwise (F7). R3's policy then decides; the kernel never re-dispatches it.
4. Wall time includes approval waits for `turn_wall_ms` (K1 §5.5 rule 6), but `toolCallMs` starts at dispatch, not at the decision.
5. Inactivity-style timeouts (Gemini's) are a per-tool option for long-running shells (`idleMs`), reported as `timeout` with `stop: 'hard'` when the sandbox kills the process.

### 4.8 Results: output validation, budgets and off-context handles

1. **Normalise.** A result is `{ content: Part[]; structured?: JsonValue; isError?: boolean; exitCode?: number }`. Parts are `text`, `image`, `audio`, `resource_link` or `file`. Media and files are stored as artifacts and referenced, never inlined in the ledger (R2 D7).
2. **Validate output.** If the tool declares `outputSchema`, `structured` must conform (MCP: "Clients SHOULD validate", F15). A violation is `tool_error/output_invalid`: the model sees the text content plus a note that the structured result was discarded, and the cause is recorded as the tool's.
3. **Structured channel.** `structured` is model-invisible by default (pi's channel, P3 F4). It is delivered to programmatic callers (code mode, `verify`, strategies) and to the model only if the tool sets `structured: 'model-visible'`.
4. **Budget.** The `tools/output` strategy (K7 §3.4) gives each tool a model-visible budget: default 30,000 characters or 2,000 lines, whichever comes first. A tool may declare a different budget; the K3 default sits between Pydantic's 10,000 and opencode's 50 KB (F8). The budget is a knob with an effect test.
5. **Spill.** Output over budget is written once to the content store (R2 §4, captured content), and the model sees the head and tail (default 40 % and 40 % of the budget) plus a line naming the handle and the full size, for example `[output truncated: 412,881 chars; full output at out:17 — read_output("out:17", offset, limit)]`.
6. **Handles.** `out:<n>` is a run-local ordinal: monotonic per run, assigned from the folded ledger state (like R2's effect ordinals), printed in the observation, and stable across resume and compaction (A4 REQ-SCOPE-305). `read_output(handle, offset, limit)` (C1; C0 exposes the same through `read` with a `handle` argument) pages it under the same budget. K2 must keep handles intact when compacting (K2 consumes this rule).
7. **Previews for humans are not truncations.** An approval preview shows the authoritative arguments in full or by reference (P7 F4). Truncation applies only to what the model sees.
8. **Exit codes are data.** A non-zero exit from `shell` is `ok` with `exitCode`; only a failure to run is a `tool_error` (K1 §6.3 row 23).

### 4.9 Data model and ledger events

The per-call commit groups are R2's (§3.5): `[effects.effect.intended{directive, tool fields}, authority.decision.recorded, effects.effect.dispatched]` before dispatch and `[sandbox.exec.completed?, effects.effect.settled{outcome, resultRef, spill}]` after it. A rejected call adds one `tools.call.rejected` in the step's closing group (it precedes no external action). Repairs, the effect class and requirements ride on the intent, so a replay can recompute intake from the recorded raw arguments and compare (K1 REQ-KRN-109 analogue for intake).

### 4.10 State transitions (one proposed call)

```mermaid
stateDiagram-v2
  [*] --> intake: tool_call proposed
  intake --> rejected: max_tokens stop (truncated_arguments)
  intake --> resolving
  resolving --> rejected: unknown_tool (no unique name repair)
  resolving --> parsing
  parsing --> rejected: unparseable after S1–S4
  parsing --> validating
  validating --> deriving: valid (no change)
  validating --> repairing: invalid
  repairing --> strict
  strict --> deriving: valid (repairs recorded)
  strict --> rejected: invalid_arguments
  deriving --> admitted: K1 guard admits the dispatch directive
  admitted --> denied: DecisionPoint deny / approval expired
  admitted --> awaiting: ask (durable pending-approval effect, K1 §6.3 row 21)
  awaiting --> intended: permit
  awaiting --> denied: deny / deadline
  admitted --> intended: permit (EffectGate.begin → intent durable)
  intended --> running: dispatched
  running --> settled_ok: ok / tool_error
  running --> timed_out: timeout (hard, or cooperative acknowledged)
  running --> unknown: cooperative stop not acknowledged (class > observe) / broken stream (§7.5)
  rejected --> [*]: tools.call.rejected
  denied --> [*]: effects settled 'denied'
  settled_ok --> [*]
  timed_out --> [*]
  unknown --> [*]: R3 effect policy
```

### 4.11 Producers and consumers, failure and recovery

- **Producers and consumers.** K1 calls every stage. S3 receives `ProposedEffect { toolId, effectClass, requires, preview, risk, openWorld }`. R3 receives the intent and settle with class and idempotency mode. E1 and E2 read rejections and repairs as validity metrics: "valid as proposed" and "valid after repair" are separate rates.
- **Validator faults.** A schema the validator cannot compile (a foreign tool) excludes the tool at registry time (§3.9). A validator that throws at call time is `failed/seam_fault` with seam `tools.validate` (K1 F3), never "valid".
- **Crash between intent and settle.** This is R3's: the intent carries the class and idempotency mode it needs. K3 adds nothing at resume except re-deriving outcomes from recorded results.
- **Resume mid-intake.** Intake is a pure function of the recorded proposals and the recorded surface, so it is recomputed, not stored separately.

### 4.12 Authority and security obligations

- Repairs never change which tool is called beyond N1–N3, and never add a capability: the requirements are derived *after* repair, from the repaired arguments, and the preview shows the repaired arguments with the repairs listed.
- Rejected calls never reach `DecisionPoint`, so a malformed call cannot be used to probe policy.
- Output from tools with `outputTrust: 'untrusted'` (web, browser, MCP unadmitted) is labelled on the settle event. S5 (C2) consumes the label. At C0 the label is recorded, and K2 delimits it in context as defence in depth, never as the boundary (P11 pattern 28).

### 4.13 Resource expectations

JSON Schema validation with a compiled validator costs microseconds to low milliseconds per call (hypothesis; L7 adds a microbenchmark, OBS-K3-004). Repairs run only on failure. Spill writes one content blob per over-budget result. Per-call events are R2's five (F19) plus one per rejection.

### 4.14 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-5 | A fixture set of 40 recorded proposals across the two C0 dialects drives every stage. It covers valid, repairable (R1–R7, S1–S4, N1–N3), ambiguous (kept original, then rejected), unknown tool, truncated and invalid calls. Each yields the expected `CallOutcome`, the expected repair ids, and no `DecisionPoint` call for any rejection. | fixture-verified | C0 |
| AC-K3-6 | A valid call's arguments at `DecisionPoint` are byte-identical (JCS) to the model's parsed arguments. | fixture-verified | C0 |
| AC-K3-7 | The planner never places two calls with conflicting keys in one batch and never exceeds the cap; a model's wait hint only splits. | fixture-verified | C0 |
| AC-K3-8 | A sandboxed command that ignores SIGTERM is killed at its timeout and reported `stop: 'hard'`. An in-process tool that ignores its `AbortSignal` is reported `stop: 'cooperative', acknowledged: false`, and its effect settles `unknown` if its class is above `observe`. | fixture-verified (live kill in AC-K3-20) | C0 |
| AC-K3-9 | An over-budget output yields a printed `out:<n>` handle that resolves after a simulated crash and resume, and after a K2 compaction. | fixture-verified | C0 |

### 4.15 Tier hypothesis, build round and theses

C0 (build round 1): the whole pipeline (S1–S4, R1–R7, N1–N3), typed outcomes, the guard mapping, the concurrency planner, placement-derived stop kinds, output budgets and spill with `out:<n>` handles (paged through `read`). C1: model-based repair (opt-in), `read_output`, `admitToolBatch`. Theses: T2 supports (invalid calls never reach authority; previews are authoritative); T6 supports weakly (typed outcomes give validators and critics evidence, not prose); T3 supports (repairs and rejections are recorded factors for E2).

---

## 5. Part K3-C — per-model tool surfaces and tool scaling (`tools`, with `profiles` and `model`)

### 5.1 Responsibility and boundary

- **Owns.** `compileSurface`, a pure compiler from the run's tool *set* to what one model sees at one step.
- **Inputs.**
  - The registry snapshot.
  - The directive's `toolset` (K1 `model_step.toolset: 'all' | 'none' | ToolName[]`).
  - The resolved profile's `tool-surface` rules (K4 §4.4).
  - The model's capability record (K4 §3.7).
  - The per-server exposure policy for MCP tools (§7.8).
  - The run's hydration state (which deferred tools have been discovered).
- **Output.** A `ToolSurface`: provider-neutral `ToolDeclaration[]` that K4 renders into the dialect, a name map, a deferred index, per-tool strict state, and a digest.
- **Boundary rule.** The tool *set* (what may be dispatched) is fixed by the agent definition, narrowed by the directive and enforced by authority. The *surface* (how the set is presented) is what profiles and capabilities change. A profile can hide a tool from the model (K4: "model-facing exclusions, never a security boundary"). It cannot add one, re-enable one the definition removed, or change a tool's effect class or requirements (K4 §4.4; P5 F15). Plan and read-only modes remove write tools from the *set*, not only from the surface (P11 REQ-POS-1306).

### 5.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| One declaration per tool for every model | the paper's scaffold (P11 F9) and most SDKs | **Rejected.** Dialects differ in input forms, strict semantics and deferral (F10, F11), and P11 R2 and R5 call for per-model contracts. |
| Model-family forks in tool code (substring-keyed) | opencode V2 model plugins (P4 F11) | **Rejected:** P4 REQ-POS-423. Variants are data in the profile, matched on the K7 selector. |
| Profile rules as opaque code that rewrites requests | — | **Rejected:** K4 §4.2. Rules are data; code only through identified `model/request` components. |
| **Chosen:** canonical definitions plus declared variants, compiled by a pure function whose inputs are all recorded | F10; K4 §4.5 | **Adopted.** |

### 5.3 What a profile's `tool-surface` rules may set (K3 owns the semantics, K4 owns the rule kind)

| Knob path (on the `tools/provider` component or a tool) | Values | Effect (observable for the K7 effect test) |
|---|---|---|
| `family.edit.variant` | `exact-unique` (default) \| `drift-tolerant-cascade` (C1) \| `apply-patch` (C1) | which edit tool the surface declares (§6.2); request bytes differ |
| `tool.<id>.description` | string, or `{ append: string }` | model-visible description bytes |
| `tool.<id>.name` | string matching the dialect's name rules | the surface name; the name map changes |
| `tool.<id>.exclude` | boolean | the tool is absent from the surface (still in the set; a call to it is `unknown_tool` for that model) |
| `strict` | `auto` (default: on where the capability record says `strictSchemas: true` and the schema is representable) \| `off` | the rendered `strict` flag and schema transform |
| `inputForm.<id>` | `json` \| `text` | free-text tools on dialects that support them (F10); JSON wrapping otherwise |
| `eagerInputStreaming` | boolean | K4 F9's Anthropic flag, made explicit |
| `deferral.mode` | `off` \| `native` \| `client` \| `auto` (default) | §5.5 |
| `deferral.threshold` | `{ tools: number; tokens: number }` (default 15 tools or 10,000 tokens of declarations) | which tools are deferred |
| `deferral.pinned` | `ToolId[]` (default: the C0 coding tools) | always-loaded tools (vendor tip: keep the 3–5 most used tools loaded, F11) |
| `parallelToolCalls` | boolean | the dialect's parallel flag, where the capability record allows it |

Every row is a `KnobSpec` with an effect test (K7 §5.6). A rule that sets a knob carries an assumption-debt record (K4 §4.6). Two worked rules, as illustrations whose debts point at E2 experiments:
- "use `apply-patch` on gpt-5.x coding profiles" (`because: vendor-guidance`, F10, with an E2 removal test);
- "use `exact-unique` on Claude profiles" (`because: observed-behaviour`, P11 Observation 4; evidence pending OBS-K3-002).

### 5.4 Compilation and dialect rendering

```ts
interface SurfaceRequest {
  registry: ToolRegistry; toolset: 'all' | 'none' | ToolName[]
  model: ModelRef; capabilities: ModelCapabilities; dialect: Dialect
  profile: ResolvedProfile                      // K4 §4.5 output: applied tool-surface rules with ids
  exposure: ExposurePolicy                      // §7.8
  hydrated: ReadonlySet<ToolId>                 // deferred tools already discovered in this run (from the ledger)
}
interface ToolSurface {
  digest: Digest                                // sha256(JCS(declarations, nameMap, deferred, strictState)); R2 F14
  declarations: ToolDeclaration[]               // provider-neutral: what K4's ModelRequest.tools carries (K4 §3.3)
  deferred: { mode: 'none' | 'native' | 'client'; index?: DeferredIndex; searchTool?: ToolId }
  nameMap: Record<SurfaceName, ToolId>          // stage 1 of intake resolves through this
  strictState: Record<ToolId, 'requested' | 'not-requested' | 'unrepresentable'>   // what was asked; the echo is recorded per call (§5.4 rule 4)
  rules: ProfileRuleId[]                        // which profile rules changed this surface
}
interface ToolDeclaration {                     // K4 renders this; it adds nothing (K4 §3.1 boundary rule)
  surfaceName: string; description: string
  input: { form: 'json'; schema: JsonSchema; strict: boolean } | { form: 'text'; grammar?: Grammar }
  defer?: boolean                               // native deferral only
  providerOptions?: JsonObject                  // e.g. eager_input_streaming; each key a declared knob (K4 §3.3)
}
declare function compileSurface(req: SurfaceRequest): ToolSurface | Refusal   // pure; no I/O
```

Rules:
1. **Order and stability.** Declarations are sorted by `(pinned first, provider order, tool id)` and are byte-stable for an unchanged input. Prompt-cache prefixes depend on it (P3 REQ-POS-324; MCP's deterministic-order rule, F12).
2. **Names.** Surface names satisfy the strictest rule among the C0 dialects: `[A-Za-z0-9_-]{1,64}`. Dots in MCP or package names become `__`. Zed caps names at 64 (P8 Zed row); MCP allows up to 128 characters and dots (F15). Collisions after mangling are a compile refusal, never a silent suffix.
3. **Strict.** Where `strict` resolves on and the schema is representable in the dialect's strict subset, the compiler emits the dialect transform:
   - OpenAI: every property required, optional ones made nullable, `additionalProperties: false`;
   - Anthropic: within the documented subset.

   Otherwise the tool is `unrepresentable` and is sent non-strict. Heniochos's own strict stage (§4.3 stage 5) always validates against the *canonical* schema, whatever the provider did. Provider strict is an optimisation that lowers the rejection rate, never the guarantee (F10).
4. **Downgrade detection.** K4 records the provider's echoed strict state per tool in `model.call.completed` (OpenAI returns `strict: false` on fallback, F10). K3 compares it with `strictState`, and a mismatch is a recorded warning on the call (no silent degradation, OL-118). This is a surface fixture (§9.3).
5. **Free-text tools.** Where `inputForm` is `text` and the dialect supports custom tools with grammars (OpenAI Responses, Codex's `Freeform`), the declaration carries the grammar. Elsewhere the tool is rendered as JSON with one string property, and intake unwraps it.
6. **Provider-executed tools** (`web_search`, `tool_search` hosted) are declared only where the capability record lists them. Their calls arrive as K4 `provider_tool` events and are recorded, never dispatched by Heniochos (§6.5).
7. **Recording.** `compileSurface` runs before every `model_step`. When the digest differs from the last recorded one, `tools.surface.recorded` is appended in the step's pre-dispatch commit group, before `model.call.requested` (K1 INV-5).

### 5.5 Tool scaling: deferred loading and tool search

- **One contract.** A tool is *loaded* (its declaration is in the surface) or *deferred* (it is in the set, searchable, and absent from the surface's prefix).
- **Deferral rule.** Tools are deferred when `deferral.mode` is not `off` and the loaded set would exceed `deferral.threshold`. Pinned tools and every tool the current directive names explicitly stay loaded.
- **Two realisations**, chosen by `deferral.mode: auto` from the capability record:

  | Realisation | When | Mechanism | Hydration |
  |---|---|---|---|
  | **native** | the dialect supports provider-side deferral (Anthropic `defer_loading` with `tool_search_tool_*`; OpenAI `tool_search` on gpt-5.4+) | all declarations are sent with `defer: true` on the deferred ones; the provider searches and expands `tool_reference` blocks inline, appended to the conversation, prefix untouched (F11) | the provider reports discovered names in its search result block (K4 `provider_tool`); K3 adds them to `hydrated` and records `tools.surface.recorded{reason:'hydrated'}` before the next request |
  | **client** | otherwise, or when the deferred catalogue depends on run state (OpenAI's own criterion for client-executed search, F11) | a built-in `tool_search` tool (C1) searches the deferred index (BM25 over names, descriptions, argument names and argument descriptions; regex mode for exact patterns), returning at most `limit` (default 5) tool names with one-line descriptions | the discovered tools' declarations are **appended** to the surface for later steps (never inserted earlier); on Anthropic the result may be returned as `tool_reference` blocks, which the API expands (F11 custom search) |

- **Invariants.**
  - The surface a request carries is always the recorded one (INV-5).
  - Hydration only appends.
  - Hydration never loads a tool outside the set.
  - Hydration is per run and survives resume: it is folded from `tools.surface.recorded`.
  - K1's C1 seam `hydrateDeferredTool(name)` resolves through the same index, so a strategy can pre-load tools it plans to use.
- **State transitions (one tool across a run's surfaces).**

```mermaid
stateDiagram-v2
  [*] --> loaded: pinned, named by the directive, or below threshold
  [*] --> deferred: above threshold and not pinned
  deferred --> discovered: provider search result / tool_search hit / hydrateDeferredTool
  discovered --> loaded: declaration appended, surface recorded (reason hydrated) before the next request
  loaded --> hidden_for_model: profile exclude (still in the set)
  loaded --> removed: definition, directive or list change removes it from the set (recorded)
  deferred --> removed: list change removes it
  removed --> [*]
```

- **Not compatible.** Native deferral and per-tool `cache_control` cannot be combined on Anthropic (F11). The compiler refuses a profile that asks for both on the same tool, with a typed issue naming the rule.
- **Measured, not assumed.** The threshold defaults come from vendor guidance (≥10 tools or >10k tokens, F11) and the paper's ∼15 (P11 R4). Both are hypotheses. E2 runs the switch-over experiment (OBS-K3-001).

### 5.6 Standalone-adoption story

`compileSurface` and the renderers are pure functions in `tools` and `model`. A hand-rolled AI SDK loop calls `compileSurface` with a hand-built `ResolvedProfile` (or `resolveProfile(...)` from `profiles`, K4 §4.8), passes `surface.declarations` through the K4 renderer for its provider, and resolves returned names through `surface.nameMap`. It gets per-model edit variants and deferral without the kernel or `compose`.

### 5.7 Failure and recovery

- An unknown selector or a missing capability record yields the empty profile and `strict: off`, recorded (K4 §4.11).
- A profile rule that names a tool outside the set is a compile issue. The rule is skipped and recorded, and the run continues.
- A dialect that rejects the rendered declarations (HTTP 400 at the provider) is K4's `invalid_request` error. K3's fixture set includes one malformed-schema case per dialect to keep this from being the first discovery.
- A model change mid-run (a fallback endpoint, a child on another model) recompiles the surface and records `reason: 'model_changed'`.

### 5.8 Authority, resources, acceptance and tier

- **Authority.** Surface choices never change authority (§5.1). A hidden tool is still denied or permitted by S3 if a model names it anyway; the call resolves `unknown_tool` for that surface, so it never dispatches.
- **Resources.** Compilation is a pure function over tens to hundreds of definitions: under a millisecond to a few milliseconds (hypothesis). With client deferral the surface shrinks from all declarations to the pinned set plus discoveries.
- **Acceptance.**

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-10 | For each C0 dialect (Anthropic Messages, OpenAI Responses), the same registry compiles to declarations that the K4 wire recorder replays byte-identically, with `strict` requested where representable and the provider echo recorded. A forced fallback fixture (an unrepresentable schema) records `unrepresentable` and still rejects invalid arguments locally. | fixture-verified | C0 |
| AC-K3-11 | Changing `family.edit.variant` changes the surface digest and the request bytes (the knob's effect test); changing a debt record's status does not (K4 AC-K4-11 analogue). | fixture-verified | C1 |
| AC-K3-12 | With 200 synthetic MCP tools, client deferral keeps the surface at the pinned set until `tool_search` runs; discovered tools appear only at the end; the earlier prefix bytes are unchanged; and hydration survives a resume. | fixture-verified | C1 |
| AC-K3-13 | One live call per C0 dialect with a strict-declared tool, recording the provider's echoed strict state. | live-executed | C0 (build round 1 live leg) |

- **Tier.** C0: compilation, naming, strict rendering and downgrade detection for the two C0 dialects. C1: free-text tools, variants other than `exact-unique`, deferral (native and client), the Gemini dialect (with K4).
- **Theses.** T3 supports (the surface digest is a recorded factor); T5 supports (tool-surface rules carry debt).

---

## 6. Part K3-D — the built-in tools

### 6.1 Responsibility, boundary and the list

- **Responsibility.** The built-ins are one first-party `ToolProvider` (`heniochos.coding`) plus small single-purpose providers (`heniochos.web`, `heniochos.browser`, `heniochos.code`).
- **Execution path.** Every file and command tool executes through the injected `ExecHandle`, so the sandbox's path, network and process policy bounds it. No built-in touches the host filesystem from the Node process (P4 REQ-POS-409; Q-41).
- **The list is small on purpose.** P11 R3 says to add tools only on observed failure, and R17 says not to wrap every API. Typed file tools exist because `authority` cannot tell a read from a write inside a shell command (F3).

| Tool (surface name) | Family · variant | Input (canonical, abridged) | Effect class | Capability requirement | Placement | Concurrency | Tier |
|---|---|---|---|---|---|---|---|
| `read` | file | `path`, `offset?`, `limit?`, or `handle` (an `out:<n>`) | `observe` | `fs.read{paths:[path]}` | sandboxed-exec (`ExecHandle.readFile`) | shared `fs:path` | C0 |
| `write` | file | `path`, `content`, `expectPreimage?: Digest \| 'absent'` | `idempotent` (precondition) | `fs.write{paths, mode:'create'\|'modify'}` | sandboxed-exec | exclusive `fs:path` | C0 |
| `edit` | edit · `exact-unique` | `path`, `edits: { old_text, new_text, replace_all? }[]` (atomic) | `idempotent` (precondition) | `fs.write{paths, mode:'modify'}` | sandboxed-exec | exclusive `fs:path` | C0 |
| `edit` | edit · `drift-tolerant-cascade` | same | same | same | same | same | C1 |
| `apply_patch` | edit · `apply-patch` | Codex patch text (free-text with grammar on OpenAI; JSON-wrapped elsewhere) | `idempotent` (precondition, per file) | `fs.write{paths from the patch headers, mode}` | sandboxed-exec | exclusive on every touched path | C1 |
| `glob` | search | `pattern`, `path?` | `observe` | `fs.read{paths:[root]}` | sandboxed-exec (`rg --files`) | shared | C0 |
| `grep` | search | `pattern`, `path?`, `glob?`, `context?`, `max?` | `observe` | `fs.read{paths:[root]}` | sandboxed-exec (`rg`) | shared | C0 |
| `shell` | exec | `command` (string) or `argv`, `cwd?`, `timeoutMs?`, `background?` (C1) | `irreversible`; classifier may lower to `observe` (§6.4) | `exec{program, argv, cwd, network}`; `exec.unsandboxed` only on explicit request | sandboxed-exec | exclusive `*` (shared if classified read-only) | C0 |
| `pty_start` / `pty_write` / `pty_read` | exec · interactive | `command`; then `session`, `input` / `session`, `yieldMs` | `irreversible` | `exec{…, pty:true}` | sandboxed-exec with PTY (S1/S2 + L1 helper) | exclusive `proc:session` | C1 |
| `read_output` | handle | `handle`, `offset`, `limit` | `pure` (content-store read of this run) | `[]` | in-process | shared | C1 (C0 via `read{handle}`) |
| `tool_search` | scaling | `query` or `pattern`, `limit?` | `pure` | `[]` | in-process | shared | C1 |
| `web_fetch` | web | `url`, `format: 'markdown' \| 'text' \| 'raw'`, `maxBytes?` | `observe` | `net.fetch{hosts:[host:port], methods:['GET']}` | sandboxed-exec through egress (S4) | shared `net:host` | C1 |
| `web_search` | web | `query`, `domains?` | `observe` | `net.search{provider}` | provider-executed where the dialect offers it, else an adapter through egress | shared | C1 |
| browser tools | browser | `navigate`, `act`, `observe`, `extract(schema)` | `irreversible` (`observe` and `extract` classify `observe`) | `browser{origins, actions}`; `model.call{purpose:'tool'}` for the in-process adapter | MCP server (C1) or in-process adapter driving a sandboxed browser (C2) | exclusive `browser:context` | C1 / C2 |
| `exec` (code mode) | code | JavaScript source (free-text with grammar where supported) | `pure` for the script; nested calls are their own effects | `code.exec{isolate, limits}` | isolate (§8) | exclusive per cell | C1 |
| `submit` | final output | the task's final-output schema | `pure` | `[]` | in-process (host) | exclusive | C0 |

**Not built in:** todo or plan tools (plans are strategy state, K1 `plan-execute`); subagent spawn tools (W1 owns them, with the `spawn` capability kind); memory and skill tools (K5, `state.write`); `ask_user` (K1's `await_input` directive covers it; MCP elicitation routes through §7.6).

### 6.2 File editing

- **Default edit contract.** `exact-unique`, the dominant family (F9), with three refinements:
  - **Atomic multi-edit.** `edits` apply in order to an in-memory copy. Each `old_text` must match exactly once (or every occurrence with `replace_all`). Any failure writes nothing (Pydantic's rule, P5 F8). An empty `old_text` is allowed only to initialise an empty or absent file (Deep Agents, P5 F22).
  - **Pre-image digests make edits idempotent.** The tool reads the file through `ExecHandle`, computes `pre = sha256(bytes)`, applies the edits, computes `post`, and writes. The intent records `pre` and the edit list.
    - If the file's current digest equals the recorded `post` when a recovery re-executes, the call reports `ok{alreadyApplied:true}`.
    - If it equals `pre`, it applies.
    - Otherwise it is `tool_error/precondition_failed`.

    So `edit`, `write` (with `expectPreimage`) and `apply_patch` are `idempotent` with `idempotency: 'precondition'`, and their compensation is "restore the pre-image" from the captured pre-image content (R3 decides whether to use it).
  - **Errors are specific.**
    - Zero matches: "`old_text` not found; the closest region starts at line N" (goose's "did you mean" hint, P9 goose row).
    - Several matches: "matches 3 times; add surrounding context or set `replace_all`".
    - Never line-number-addressed edits (P11 R5).
- **State transitions (one file mutation, including recovery re-execution).**

```mermaid
stateDiagram-v2
  [*] --> reading: ExecHandle.readFile, pre = sha256(bytes)
  reading --> applying: digest = recorded pre (or first execution)
  reading --> already_applied: digest = recorded post (re-execution after a crash)
  reading --> precondition_failed: digest is neither (file changed underneath)
  applying --> failed_nothing_written: an edit has 0 or several matches
  applying --> writing: all edits matched, post = sha256(new bytes)
  writing --> ok: ExecHandle.writeFile (the sandbox may refuse with sandbox_refused)
  already_applied --> ok_already: ok, alreadyApplied true
  ok --> [*]
  ok_already --> [*]
  precondition_failed --> [*]: tool_error/precondition_failed
  failed_nothing_written --> [*]: tool_error/execution_failed
```

- **Drift-tolerant cascade** (C1, knob value `drift-tolerant-cascade`):
  - **Stages.** Exact, then Unicode-punctuation and whitespace normalisation of the match view with offsets mapped back (opencode V2's three stages, P4 F9), then a bounded fuzzy stage. The fuzzy stage takes a minimum search length of 10 characters, a maximum weighted difference of 10 %, a complexity bound, and refusal when two candidates tie (Gemini's guards and Zed's ambiguity rule, P4r1 F4, P8 Zed row).
  - **Recording.** The winning stage is recorded on the settle event, so E2 can measure cascade value (P4r1 REQ-POS-703).
  - **No similarity stages under `replace_all`** (Hermes, P9 row).
  - **LLM fixer.** An opt-in model-based fixer is a separate knob (`edit.modelFixer`, default off), recorded as a `validation`-purpose model call with `model.call` in the requirements.
- **`apply_patch`** (C1, knob value `apply-patch`). Codex's patch format, with its context matcher: exact, then trailing whitespace ignored, then both ends ignored, with end-of-file anchoring (F9). It is declared as a free-text tool with a grammar on dialects that support it (§5.4 rule 5). Paths come from the patch headers, and each touched path is a requirement scope and a concurrency key. A patch that touches a path outside the sandbox's writable roots is refused by the sandbox, not by the tool.
- **Diagnostics after edits** (an LSP hook) is C2 (P4r1 REQ-POS-704). It is not an opencode V2 differentiator at the pin (P4 F9).

### 6.3 Search

`glob` and `grep` run ripgrep inside the sandbox. They respect `.gitignore` by default, with an argument to include ignored files, and cap matches at 200 files or 2,000 lines by default. Over-budget results spill (§4.8). There is no vector index over code at C0 (P11 REQ-POS-1308), and `context` keeps the seam for a later retrieval part.

### 6.4 Shell and PTY

- **`shell` (C0)** runs one command through `ExecHandle.exec` under the default-on sandbox. It is refused with a typed `sandbox_refused` when enforcement is unavailable (Q-41, S1 REQ-SEC-101). Its parameters:
  - **Arguments.** `argv` is preferred and is passed without a shell. `command` runs under `/bin/sh -c` inside the sandbox.
  - **Environment.** An explicit allowlist (S1 REQ-SEC-108).
  - **Timeout.** Default 120 s, maximum 30 min, `stop: 'hard'`.
  - **Output.** stdout and stderr interleaved with stream labels, under the §4.8 budget.
  - **Exit code** as data.
  - **Effect-class classifier.** `observe` only for an allowlisted read-only program set (`ls`, `cat`, `head`, `tail`, `wc`, `git status`, `git diff`, `git log`, `rg`, `find` without `-exec` or `-delete`, `pwd`, `which`, `echo`), parsed as `argv` with no redirection, pipes to non-allowlisted programs, or command substitution. Everything else is `irreversible`.
  - **Policy is S3's.** The classifier is conservative by construction: a parse it does not understand is `irreversible`. It is not a security control. Syntax-aware command permissioning (P11 pattern 27) is S3's policy concern and consumes the parsed `argv` from the requirement.
  - **Background.** `background: true` (C1) returns a `proc:<n>` handle, and output is read through `pty_read` semantics without a TTY.
- **PTY sessions (C1).** `pty_start` returns a model-visible `proc:<n>` handle. `pty_write` and `pty_read` take a `yieldMs` window (250 ms to 30 s, default 1 s) and return at most 10,000 tokens per read (Codex's bounds, F18), with up to 16 live sessions per run (a knob). They depend on the sandbox part's PTY capability: `ExecHandle` declares `pty: true` only where S1/S2 provide it. On Node that means L1's helper, because Node has no PTY of its own (F18). Sessions are killed when the run ends or is cancelled (K1 §5.10 step 2).

### 6.5 Web fetch and web search

- **`web_fetch` (C1)** issues a GET through the egress proxy. Hosts must be granted (S1 REQ-SEC-105; S4). Redirects are re-checked per hop. HTML is converted to Markdown, responses are capped at 5 MB before conversion, and the result is labelled `outputTrust: 'untrusted'`. It is `observe` because a GET is not supposed to change state. That is a protocol convention, not a guarantee, so `openWorld: true` and the host grant carry the risk.
- **`web_search` (C1)**: where the model's capability record lists a provider-executed search (OpenAI `web_search`, F10; Anthropic's server tools), the surface declares the provider tool.
  - Its calls and results arrive as K4 `provider_tool` events.
  - They are recorded as `effects.effect.*` with `mediation: 'reported'` and `placement: 'provider'`, because Heniochos neither decides nor executes them.
  - A profile or policy that forbids provider-executed tools drops the declaration and falls back to a search adapter through egress (a package tool, not built in).

### 6.6 Browser (Stagehand-class integration)

- **Default (C1): an MCP server.** A local Stagehand-class server driving a Chrome inside the sandbox (S2 for remote browsers), or a hosted browser MCP server, configured like any MCP server (§7). Its tools are unadmitted until S6 admits them, so they get `irreversible` and `mcp.call`, plus a `browser{origins}` requirement that the server mapping adds once admitted (§7.7). The hosted path needs a third-party account: an operator approval under Q-17 before any spike (F17 counter-evidence).
- **In-process adapter (C2).** An adapter around `@browserbasehq/stagehand` passes `model: { generate }` (F17) so that every Stagehand model call goes through Heniochos's `ModelClient`:
  - priced and budgeted under purpose `tool` (open question 4);
  - recorded as `model.call.*`.

  `act` is `irreversible`; `observe` and `extract` classify `observe`. Extraction schemas are validated by the §4.8 output pipeline.
- **Credentials and outputs.** Credentials for logged-in sites are `secret.use` and are filled by selector, never shown to the model (Stagehand's own pattern, F17). Page text is `untrusted` output. Provider-native browser toolsets (Anthropic `browser_toolset_20260801`, F17 counter-evidence) are C2 candidates behind the same requirement kinds.

### 6.7 `submit` (final output)

`submit` is declared only when the task contract or the agent definition declares a final-output schema, and the profile chooses the tool route over native structured output (§9.3). Its input schema is the final-output schema, validated by the same pipeline. A valid `submit` ends the strategy's turn with `finish{reason:'submitted', result}` (K1 §4.3), and K6's validators still decide acceptance. `submit` repairs count toward K1's `maxRepairAttempts` for final outputs (K1 §5.9).

### 6.8 Standalone story, failure, authority, resources, acceptance and tier

- **Standalone.** `codingTools({ exec })` works with any `ExecHandle`, including a hand-rolled loop's (§3.6).
- **Failure.** Sandbox refusal is `tool_error/sandbox_refused` with S1's typed reason. A missing `rg` binary inside the sandbox image is `tool_error/provider_unavailable`, detected by the start-up probe (S1 REQ-SEC-110 extended with a tool probe). A file larger than `read`'s limit returns the first page plus a continuation offset.
- **Authority.** Write tools refuse paths outside the workspace before calling `ExecHandle`, as defence in depth; the sandbox is the boundary. `.git`, harness configuration and hook paths are read-only to sandboxed processes (S1 REQ-SEC-104), so `edit` on them fails at the OS layer.
- **Resources.**
  - `read`, `glob` and `grep` cost one sandboxed spawn each, about 10 ms on macOS (S1 F22 via K7 F8). Batching reads into one helper invocation is an S1/L1 optimisation.
  - Edits cost one read, one write and two digests.
- **Acceptance.**

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-14 | Atomic multi-edit: a three-edit call whose second edit fails leaves the file byte-identical; a re-executed successful edit reports `alreadyApplied`; a changed file reports `precondition_failed`. | fixture-verified | C0 |
| AC-K3-15 | `shell` outside an enforceable sandbox is refused with S1's typed reason; a non-zero exit is `ok` with `exitCode`; the classifier lowers only allowlisted read-only `argv` forms. | fixture-verified | C0 |
| AC-K3-16 | The cascade records its winning stage and refuses ties; `apply_patch` applies Codex fixture patches with whitespace drift. | fixture-verified | C1 |
| AC-K3-17 | A PTY session survives three `pty_read` windows and is killed on run cancel, with `kernel.interrupt.applied` recorded. | live-executed | C1 |

- **Producers and consumers.** The built-ins consume `ExecHandle` (S1/S2), egress and credentials (S4), `ModelClient` (K4, for the browser adapter and the opt-in edit fixer) and the content store (R2). They are consumed by the kernel and hand-rolled loops through `ToolRuntime`, by U2's reference agent (its C0 tool set), by K6's validators (test commands run through the same `shell` path as sandboxed effects) and by E2 (edit-variant and cascade-stage records).
- **Tier.** C0: `read`, `write`, `edit` (`exact-unique`), `glob`, `grep`, `shell` (non-PTY) and `submit`, which together are the reference coding agent's tool set (Q-21 G1-5). C1: the rest of the §6.1 table, apart from the in-process browser adapter (C2).
- **Theses.** T2 supports (every built-in executes under the sandbox through `ExecHandle`); T9 unchanged (PTY needs L1's helper); T10 supports (seven C0 built-ins).

---

## 7. Part K3-E — the MCP client contract (`tools`, MCP provider)

### 7.1 Responsibility and boundary

- **Owns.** The MCP *client* role, as one `ToolProvider` per configured server:
  - connection and revision negotiation;
  - tool listing, caching and change handling;
  - call mapping into the §4 pipeline;
  - result and error mapping;
  - multi round-trip input requests;
  - the Tasks extension;
  - exposure policy;
  - trust defaults for server metadata.
- **Not owned.**
  - Heniochos as an MCP *server* (H2).
  - MCP prompts and resources as context sources (K2 and K5 may consume them through the same connection; out of K3's tool scope).
  - OAuth token custody (S4).
  - Server trust admission (S6).
- **Boundary rule.** An MCP tool is an ordinary tool definition with `provenance.kind: 'mcp'`. It passes the same intake, authority, effect and output pipeline as a built-in (P3 F10: "every MCP call passes the tool pipeline").

### 7.2 Revision negotiation (CONVENTIONS §10 rule, applied)

| Element | Rule |
|---|---|
| Preferred revision | `2026-07-28` (A2 pin; F12) |
| Older revisions accepted | `2025-11-25`, `2025-06-18`, `2025-03-26` (P4r1 REQ-POS-722 requires down to `2025-06-18`; `2025-03-26` adds Streamable HTTP's first revision). `2024-11-05` is accepted on stdio only, behind a per-server flag, because that lineage still exists (P11 F13: cline's stdio path pins it). `2024-10-07` is not offered. |
| Detection | Per transport, as the specification defines (F12): **stdio:** `server/discover` first, fall back to `initialize` on any non-modern error or a probe timeout. **Streamable HTTP:** a modern request first, inspect a `400` body, fall back to `initialize` only when it carries no recognised modern error. The era is cached per server process (stdio) or origin and credential (HTTP), and re-probed if the cached era later fails. |
| Library | `@modelcontextprotocol/client` 2.x (2.3.1 read here) with `versionNegotiation: { mode: 'auto' }`, or `{ pin: '2026-07-28' }` when a server is configured modern-only. Never the v1 `@modelcontextprotocol/sdk` line, which cannot negotiate 2026-07-28 (F13). The option is always set explicitly, because the library default is `'legacy'` (F13). |
| Per-server override | `protocol: 'auto' \| 'legacy' \| '2026-07-28'` (opencode's three modes, P4 F12; P4 REQ-POS-419). The default is `auto`. |
| Typed refusal | No overlap, or `UnsupportedProtocolVersionError` (`-32022`) whose `supported` list has no accepted revision → `tools.mcp.refused{offered, supported, code: 'no_common_revision'}`. The server's tools are absent; if the definition marks the server required, the run is `refused/unsupported_requirement` (K1 §6.3 row 40). Never an echo of the peer's version and never a silent fall-back to the newest revision (P5 REQ-POS-511). |
| Recording | `tools.mcp.connected{era, revision, serverInfo, capabilitiesDigest, extensions, listDigest}`, with the revision read from the connected client, not from SDK constants (F13 counter-evidence). Every MCP effect intent carries `revision`. Ledger and spans both carry it (P5 REQ-POS-509; P2 REQ-POS-222). |
| Draft revisions | Only behind explicit negotiation and a feature flag (CONVENTIONS §10). No draft is offered by default. |
| Deprecated features | Roots, Sampling and Logging are not *offered* on the modern era (A2 rule; F12). On a legacy connection, Roots may be answered from the workspace manifest when a server requires it; Sampling is refused (§7.6). |

### 7.3 Transports and placement

- **stdio servers** are processes Heniochos spawns. They run as `sandboxed-exec` placement (K7 §4.4), under the default-on sandbox, with an explicit environment allowlist and no ambient credentials (S1 REQ-SEC-108; K7 §4.10). Network is denied unless the server's configuration names hosts that `authority` grants (Q-41: weaker modes are named, recorded grants). One process per server per run, restarted within a restart budget; K7's component-host state machine applies (K7 §4.6).
- **Streamable HTTP servers** are reached through the egress proxy. Hosts must be granted, and credentials are injected by S4 outside the model context, keyed by issuer as the 2026-07-28 authorization rules require (changelog minor change 9, F12 evidence).
- **HTTP+SSE** (deprecated since 2025-03-26) is not supported. A server that offers only it is `tools.mcp.refused{code:'transport_unsupported'}`. pi and opencode made the same choice (P3 F10, P4 F12).

### 7.4 Listing, caching and change

- `tools/list` is paginated to completion at connect. On the modern era it is cached for its `ttlMs` with `cacheScope` honoured. The cache key is `(server, credential identity)`, because a modern list may vary by authorization (F12). The list digest is over the server's order, which the server should keep deterministic (F12).
- Each tool becomes a `ToolDefinition` (§3.3):
  - `id`: `mcp.<serverId>.<toolName>`, with surface name `mcp__<serverId>__<toolName>` after §5.4 mangling;
  - `model.input`: the tool's `inputSchema` (JSON Schema 2020-12 by default; `$ref` resolution per the specification);
  - `outputSchema` and `description` from the listing;
  - `effect`, `authority` and `execution` from §7.7.
- **Change.** `toolsListChanged`, via `subscriptions/listen` on the modern era or `notifications/tools/list_changed` on legacy, triggers `refresh(provider)`. The next surface is recorded before the next request (§3.7). Changed tool *summaries* are appended for the model, never rewritten into earlier declarations (P3 REQ-POS-310).

### 7.5 Calling and result mapping

1. **Arguments.** Arguments pass §4 intake against the listed `inputSchema`. `x-mcp-header` parameters are mirrored into `Mcp-Param-*` headers on HTTP by the library. Tools whose header annotations are invalid were excluded at listing (§3.9).
2. **Results.**

   | Server answer | `CallOutcome` |
   |---|---|
   | `resultType: 'complete'` (or absent on legacy, treated as complete), `isError: false` | `ok`: content parts mapped (§4.8); `structuredContent` validated against `outputSchema` (F15) |
   | `isError: true` | `tool_error/execution_failed`, content passed to the model, which the specification recommends for self-correction (F5) |
   | JSON-RPC error | `tool_error/remote_protocol_error`, except `-32602` naming an unknown tool, which triggers `refresh` and `tool_error/provider_unavailable` |
   | `resultType: 'input_required'` | §7.6 |
   | `resultType: 'task'` | §7.6 (C1); at C0 the extension is not declared, so a compliant server cannot return it |

3. **Broken response streams.** On the modern era a broken stream loses the request, and the client must re-issue it as a new request (F12). K3 re-issues automatically only when the call's effect class is `pure` or `observe`, or `idempotent` with `idempotency: 'natural'`. Otherwise the call settles `unknown` and R3's policy decides (F12 implication; K1 §5.7: the kernel never retries a side effect).
4. **Timeouts.** The run's `toolCallMs` or the tool's declared timeout. Cancellation is `notifications/cancelled`, cooperative (§4.7).

### 7.6 Multi round-trip requests and the Tasks extension

- **`InputRequiredResult` (MRTR).** The library's auto-fulfilment is switched off (`inputRequired: { autoFulfill: false }`, as OpenClaw does for its native path, F13 evidence). Heniochos routes each input request itself:
  - `elicitation/create` (form or URL mode) is a `principal.ask` requirement decided by `DecisionPoint` and presented through S7's approval channel. The answer becomes `inputResponses` on a retry with a new JSON-RPC id and the server's `requestState`. Each round is a ledger event on the same effect (`effects.effect.*`, R3 names the sub-state), and the retry count is bounded (default 3). At C0 the channel is not wired, so an input request settles `tool_error/execution_failed` with the reason `input_required_unsupported`, and the model is told why.
  - `sampling/createMessage` is refused. Sampling is deprecated, and serving it would be an unbudgeted model call outside the run's purpose accounting. A C2 option may serve it through `ModelClient` under `model.call{purpose:'tool'}` with a carve.
  - `roots/list` is answered from the workspace manifest on legacy connections only.
- **The Tasks extension (C1).**
  1. **Declaration.** `io.modelcontextprotocol/tasks` is declared in the per-request client capabilities only when the run's `effects` part is durable (a ledger plus an `EffectGate`), because the specification requires the client to persist task ids (F14). Hand-rolled loops without effects never declare it, so compliant servers never return tasks to them.
  2. **Creation.** A `CreateTaskResult` moves the effect to `dispatched` with surface fields `{ taskId, ttlMs, pollIntervalMs }` on a durable event (`tools.task.status{status:'working'}`) *before* the call is answered to the strategy. The task id is a bearer-like secret (F14 security), so it is stored as captured content, not in the envelope metadata.
  3. **Polling.** `tasks/get` runs at `pollIntervalMs`, bounded below by 1 s and above by the run's `toolCallMs` budget for the call. Polls are not ledgered; status *changes* are (`tools.task.status`). The call's wall time counts toward `turn_wall_ms` like any tool wait (K1 §5.5 rule 6).
  4. **`input_required`.** The task's `inputRequests` are routed like MRTR, and the answers go back through `tasks/update`.
  5. **Terminal states.**
     - `completed` → its `result` is mapped as in §7.5; a result with `isError` is `tool_error`, never `failed` (F14).
     - `failed` → `tool_error/remote_protocol_error` with the JSON-RPC error.
     - `cancelled` → `cancelled{stop:'cooperative'}`.
  6. **Cancellation.** Run cancel or timeout sends `tasks/cancel`, which is cooperative (F14). The effect settles `cancelled` only when the server reports `cancelled`. Otherwise it stays `dispatched` until a terminal state or TTL expiry, and the run's cancellation does not wait for it (K1 §5.10). The R3 policy records it as `unknown` at run end.
  7. **Resume.** After a crash, a `dispatched` effect with a task id resumes *polling*, never re-calls (F14: ids are durable handles). A task the server no longer knows (`-32602`, expired) settles `unknown` for classes above `observe`, and `tool_error/provider_unavailable` otherwise.
  8. **Library.** `@modelcontextprotocol/ext-tasks` 0.2.2 is the reference implementation, and the fixtures run against it. Heniochos's poller is thin and owns its state on the ledger: three methods plus the status machine, over the client's raw request API. The library's own session state cannot be the system of record (R3), and its 2026-07-28 path needs host framing anyway (F14). L3 reviews this own-versus-adopt choice (open question 5).

### 7.7 Trust, naming and annotations

| Server status | Effect class | Requirements | Concurrency | Output trust |
|---|---|---|---|---|
| **Unadmitted** (C0 default; any server without an S6 record at its configured identity and, for stdio, its binary digest) | `irreversible`; annotations ignored | `mcp.call{server, tool}` | exclusive `mcp:<server>` | `untrusted` |
| **Admitted** (C1, S6) | `readOnlyHint: true` → `observe`; else `idempotentHint: true` → `idempotent` (natural); else `irreversible` (`destructiveHint: false` alone does not lower the class: additive is not reversible) | `mcp.call` plus any kinds the admission record maps (for example `browser{origins}`, `net.fetch{hosts}`) | `readOnlyHint` → shared `mcp:<server>`; else exclusive | as admitted (default `untrusted` when `openWorldHint` is true or absent) |

Rules:
1. **Annotations** inform policy and scheduling only for admitted servers, and never widen authority (P3 REQ-POS-311; F15).
2. **Names** are namespaced by the *configured* server id, never by `serverInfo.name` (F15).
3. **Descriptions and schemas** from servers are third-party text in the model's context. They are recorded with provenance (§3.10), and evals can attribute injection attempts to them (X2 S-e).
4. **C0 posture (Q-41 applies; no new ruling).** A user may configure any MCP server in a C0 run. It runs unadmitted, under the sandbox (stdio) or the egress proxy (HTTP). Any network or credential it needs is a named grant decided by `authority` and recorded. This is the same posture as any other command, so no operator decision is pending.

### 7.8 Exposure policy

Per server and per tool: `direct` | `deferred` (behind `tool_search`, §5.5) | `code-only` (callable only from code mode, §8) | `hidden` (P3 F10 and REQ-POS-310). The default is `direct` up to the deferral threshold and `deferred` beyond it. `code-only` and `hidden` tools are still in the *set*: a code-mode script may call a `code-only` tool, and a `hidden` tool is callable only by host-authored `invoke` directives (K1 §4.3).

### 7.9 Interfaces

```ts
interface McpServerConfig {
  id: McpServerId                               // configured, unique per definition; the namespace (§7.7)
  transport: { kind: 'stdio'; command: string; args: string[]; env: EnvAllowlist; cwd?: WorkspacePath; binaryDigest?: Digest }
           | { kind: 'http'; url: string; auth?: { credential: CredentialRef; issuer?: string } }   // S4 resolves; never inline
  protocol?: 'auto' | 'legacy' | '2026-07-28'   // default 'auto' (§7.2)
  acceptLegacy2024?: boolean                    // stdio only (§7.2)
  required?: boolean                            // absent tools refuse the run when true
  exposure?: ExposurePolicy | Record<string, ExposurePolicy>
  tasks?: 'auto' | 'off'                        // declare the extension when the run's effects are durable (§7.6)
  timeouts?: { connectMs: number; callMs: number }
}
declare function mcpToolbox(servers: McpServerConfig[], deps: {
  exec?: ExecHandle; egress?: EgressHandle; credentials?: CredentialSource; sink?: EventSink; trust?: TrustRecords
}): ToolProvider[]                              // one provider per server; a missing 'exec' refuses stdio servers (typed)
```

### 7.10 State transitions (one server connection)

```mermaid
stateDiagram-v2
  [*] --> spawning: stdio (sandboxed) / http (via egress)
  spawning --> refused: sandbox cannot enforce (Q-41) / binary digest mismatch / host not granted
  spawning --> probing: process up / origin reachable
  probing --> modern: DiscoverResult or modern error listing an accepted revision
  probing --> legacy: non-modern error / stdio probe timeout → initialize handshake
  probing --> refused: no common revision (-32022 with no overlap)
  modern --> listing
  legacy --> listing
  listing --> ready: tools/list complete → tools.mcp.connected
  ready --> ready: tools/call (pipeline §4)
  ready --> listing: list_changed / ttl expired
  ready --> degraded: process exit / transport error (restart budget left)
  degraded --> spawning: restart
  degraded --> closed: restart budget spent → tools absent (or run fails if required)
  ready --> closed: run end
  refused --> [*]: tools.mcp.refused
  closed --> [*]
```

### 7.11 Producers and consumers, failure, authority, resources

- **Producers and consumers.** Consumes `sandbox` (stdio placement), `egress` and `credentials` (S4), `trust` (S6), `authority` (decisions, `principal.ask`) and `effects` (task handles). Produces tool definitions, `tools.mcp.*` and `tools.task.status`. H2 reuses the same revision rules for Heniochos's own MCP server so that both sides of an MCP edge negotiate identically.
- **Failure.** Covered in §7.2, §7.5, §7.6 and §7.10. A server that returns a malformed result (fails the `CallToolResult` schema) yields `tool_error/remote_protocol_error`. A server whose `tools/list` changes faster than once per step is rate-limited by `ttlMs` and a minimum refresh interval (a knob, default 5 s).
- **Authority.** §7.7. OAuth flows that need a browser hand-off are `principal.ask` through S7. A token never enters the model context, the ledger, a span or a definition (K4 REQ-KRN-316 analogue; S4).
- **Resources.** One sandboxed spawn per stdio server per run (about 10 ms on macOS plus the server's start-up). Modern-era requests carry the `_meta` envelope on every request (F12), so there are no session costs, but each call re-sends client capabilities. Not measured.

### 7.12 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-18 | A fixture matrix of four servers (modern-only, dual-era, legacy `2025-11-25`, legacy `2025-06-18`), on stdio and Streamable HTTP, negotiates `2026-07-28`, `2026-07-28`, `2025-11-25` and `2025-06-18` respectively. A modern-only server with a disjoint version list yields `tools.mcp.refused{no_common_revision}`. Each negotiated revision is recorded. | fixture-verified | C0 |
| AC-K3-19 | An unadmitted server's tool with `readOnlyHint: true` is still `irreversible` and exclusive. The same server admitted (fixture S6 record) yields `observe` and shared. | fixture-verified | C0 (unadmitted) / C1 (admitted) |
| AC-K3-20 | Live: one reference-agent coding run calls a stdio MCP server under the default-on sandbox (macOS and Linux), with the negotiated revision recorded. The same run kills a sandboxed `shell` command at its timeout and records `stop: 'hard'`. | live-executed | C0 (build round 1) |
| AC-K3-21 | A Tasks fixture server returns `CreateTaskResult`. A process kill during polling, then resume, polls the same task id and never re-calls. `isError` results land as `tool_error`, never `failed`. A `tasks/cancel` that the server ignores leaves the effect `unknown` at run end. | fixture-verified | C1 |
| AC-K3-22 | An `input_required` elicitation is presented through the approval channel, and the retry carries `inputResponses` and `requestState` with a new JSON-RPC id. | fixture-verified | C1 |

**Tier.** C0: stdio and Streamable HTTP; negotiation with legacy fallback; tools only; unadmitted defaults; MRTR refused with a typed reason. C1: Tasks, MRTR elicitation routing, admitted-server mappings, exposure policies beyond `direct`. C2: optional sampling service.

**Standalone story.** `mcpToolbox(servers, { exec })` is usable by any loop: it returns `ToolProvider`s whose definitions pass the same intake and carry the same vocabularies, so a team that adopts only Heniochos's MCP client gets negotiation, revision recording, conservative trust defaults and Tasks polling without the kernel. Without an `EffectGate` it never declares the Tasks extension (§7.6). **Theses:** T8 supports (official client, pinned revision, Tasks); T2 supports (unadmitted metadata cannot widen anything; stdio servers run sandboxed); T1 supports (negotiated revisions on the record).

---

## 8. Part K3-F — the code-mode isolate (`tools`, `code` provider; answers K1 open question 7)

### 8.1 Responsibility and boundary

- **Owns.**
  - The `exec` tool that K1's `code-mode` strategy uses (K1 §4.4).
  - The `CodeIsolate` seam.
  - The binding of tools into the isolate, the suspension and re-entry protocol for nested calls, the cell journal and its replay rule, and isolate limits.
- **Does not own.**
  - The strategy and its knobs (K1).
  - Budget carving and the recursion-depth cap (K1 guard).
  - Authority over nested calls (S3; each is an ordinary call).
  - OS isolation (S1; the isolate is not the sandbox, P3 REQ-POS-312).
- **Boundary rule.** The script's only capabilities are the injected stubs. No network, filesystem, clock, randomness or timers reach it except through recorded host functions.

### 8.2 Alternatives considered

| Option | Precedent (F16) | Verdict |
|---|---|---|
| V8 isolate through a native addon (`isolated-vm`) | Codex uses V8, in its own Rust host | **Rejected for C1.** It is an N-API addon built with `node-gyp`, against L1's no-addon rule and Q-46's `node:`-only core. It stays a C2 option behind the same `CodeIsolate` seam if OBS-K3-003 shows QuickJS too slow. |
| Node `vm` realm | — | **Rejected.** Not a boundary (P2 F15; P2 REQ-POS-212). |
| Workers-only executor (`@cloudflare/codemode`) | Cloudflare | **Rejected as the default** (Workers runtime only); a deployment adapter candidate (C2). |
| Python sandbox (`@pydantic/monty`) | RLM's REPL is Python (K1 F16) | **Deferred to C2**, behind the same seam, for RLM-style long-context work; it uses native per-platform binaries. |
| **Chosen:** QuickJS compiled to WebAssembly (via `pi-codemode`, or `quickjs-emscripten` directly), in a worker thread, with injected async stubs | pi-codemode (P3 F11); Codex's suspend-and-delegate shape | **Adopted.** Pure WebAssembly, MIT, interruptible, memory-limited, deterministic once ambient sources are stubbed. The adopt-or-wrap choice between `pi-codemode` and `quickjs-emscripten` is an L3 review item (open question 5). |

### 8.3 Interfaces

```ts
interface CodeIsolate {                               // seam; the QuickJS-WASM backend is the C1 default
  readonly id: IsolateKind                            // 'quickjs-wasm@<ver>' recorded on the effect
  openCell(o: { limits: IsolateLimits; bindings: BindingSpec[]; seed: Digest; clock: RecordedClock }): Cell
}
interface IsolateLimits { wallMs: number; cpuMs: number; heapBytes: number; maxNestedCalls: number;
                          maxPendingCalls: number; outputBytes: number }   // defaults §8.4
interface Cell {
  run(source: string): AsyncIterable<CellEvent>       // drives the script until it ends or suspends
  resolve(callOrdinal: number, outcome: NestedOutcome): void   // feeds a nested call's result back
  interrupt(reason: 'timeout' | 'cancel'): void       // hard: the interrupt handler, then worker termination
}
type CellEvent =
  | { type: 'nested_call'; ordinal: number; binding: string; args: JsonValue }   // the script awaited a stub: it is suspended
  | { type: 'log'; text: string }                     // console output, budgeted like tool output
  | { type: 'done'; value?: JsonValue; error?: { name: string; message: string } }
  | { type: 'interrupted'; reason: 'timeout' | 'cancel' | 'heap' | 'nested_limit' }
type BindingSpec =
  | { kind: 'tool'; name: string; toolId: ToolId }    // a stub that becomes a nested tool call
  | { kind: 'llm'; name: 'llm' }                      // only when recursion.maxDepth ≥ 1 (K1 §4.4): becomes a 'subcall' directive
  | { kind: 'host'; name: 'now' | 'random'; recorded: true }   // deterministic, journaled
```

### 8.4 Semantics (the answer to K1 open question 7, part 1)

1. **Binding.** The script sees the surface's `code-only` and `direct` tools as async functions, typed from their canonical schemas. A TypeScript declaration block is generated into the `exec` tool's description, the shape both Codex and Cloudflare give the model. `deferred` tools are reachable through a `tools.search()` binding that wraps `tool_search`.
2. **Suspension on a nested call.** Awaiting a stub emits `nested_call{ordinal}` and suspends the script; QuickJS's asyncify build parks the call. The kernel turns the event into a nested call that **re-enters the directive pipeline** (K1 REQ-KRN-127):
   - the arguments pass §4 intake;
   - `requires` and the effect class are derived;
   - K1's guard admits it against `tool_calls` and the cell's carve;
   - `DecisionPoint` decides;
   - `EffectGate` records an intent with `parentEffect` set to the `exec` effect's ordinal and `nestedOrdinal`;
   - it is dispatched;
   - the `CallOutcome` is fed back through `resolve(ordinal, …)`.

   A rejected or denied nested call resolves the stub's promise with a typed error object, never a thrown host exception, so the script can handle it. This is Codex's delegate shape, with the nested call getting its own identity (F16).
3. **Parallel stubs.** A script that awaits several stubs at once (`Promise.all`) emits several `nested_call` events before suspending. They are planned with the §4.6 classifier under `maxParallelCalls`, exactly as model-issued calls are. Results resolve in ordinal order.
4. **Model sub-calls** (`llm()` binding, only with `recursion.maxDepth ≥ 1`) become K1 `subcall` directives with `purpose: 'subcall'`, a carved budget and the depth cap (K1 §4.4, REQ-KRN-115). K3 only defines the binding.
5. **Approval waits.** If a nested call is `ask`, the cell stays suspended while the run is live, and the approval deadline applies (K1 §5.8). If the process stops, the cell is lost: see rule 7.
6. **Limits.** Defaults: `wallMs` 30 s per cell (Codex's 10 s yield default is for interactive cells; one `exec` call is one cell here); `cpuMs` 10 s; `heapBytes` 64 MiB; `maxNestedCalls` 100; `maxPendingCalls` 8; `outputBytes` the §4.8 budget. Timeouts and cancel use the interrupt handler, and worker termination if the interpreter does not yield within 250 ms. That is `stop: 'hard'` (§4.7). Each limit is a knob with an effect test.
7. **Journal and replay.** The `exec` effect is `pure` (§3.4), and its world-touching parts are its nested calls, each its own recorded effect. On resume after a crash, the cell is re-run from the start with the same source, seed and recorded clock. Each nested call is matched by `(nestedOrdinal, binding, argsDigest)` against the ledger:
   - **Match.** The recorded outcome is served without re-dispatch. This is Cloudflare's replay spine (P7 F4), with the match rule made explicit.
   - **Mismatch.** A different binding or arguments at a recorded ordinal ends the run `failed/nondeterminism` (K1 §6.3 row 32). Ambient non-determinism is impossible by construction (rule 1 bindings), so a mismatch means the source or a binding changed.
   - **An ordinal beyond the journal.** Executes normally.

   This is the same rule K1 applies to directives (REQ-KRN-109).
8. **Result.** `done.value` is the tool result's `structured` content, model-invisible unless the strategy surfaces it, and `log` text is the model-visible content. K1's `previewBytes` knob caps what reaches the root model (K1 §4.4).

**State transitions (one cell).**

```mermaid
stateDiagram-v2
  [*] --> running: openCell + run(source) (exec effect intended)
  running --> suspended: await stub(s) → nested_call events
  suspended --> running: every pending nested call resolved (ok / typed error)
  suspended --> awaiting_decision: a nested call is 'ask' (run stays live)
  awaiting_decision --> suspended: decided (permit → dispatched; deny → typed error)
  running --> done: script returns or throws (exec settles ok / tool_error)
  running --> interrupted: cpu / wall / heap / nested limit, or cancel (hard stop)
  suspended --> interrupted: wall limit or cancel
  running --> lost: process stops (driver stop)
  suspended --> lost: process stops
  lost --> replaying: resume re-runs source with seed and recorded clock
  replaying --> running: past the last journaled ordinal
  replaying --> failed_nondeterminism: binding or args differ at a journaled ordinal
  done --> [*]
  interrupted --> [*]
  failed_nondeterminism --> [*]
```

### 8.5 Placement

The isolate runs in a worker thread in the run's process by default. That is acceptable because it holds no capability (K7 F8: in-process placement is a trust decision, and the isolate's code is model-written, so it gets no ambient authority at all). For third-party bindings or for defence in depth, a deployment may place the isolate in a `component-host` child under the sandbox (§9.2 protocol). Codex places its V8 runtime in a separate host process (F16).

### 8.6 Ledger events, resources, acceptance and tier

- **Events.**
  - `exec` rides on `effects.effect.intended` with `{ isolate, sourceRef (content), limits, seed }` (R2 §8.2).
  - Nested calls are ordinary effects with `parentEffect` and `nestedOrdinal`.
  - The settle carries `{ nestedCalls, maxPending, isolateMs, heapPeak, interrupted? }`.
- **Instrumentation for OBS-K1-005.** These settle fields, plus K1's purpose-tagged usage for `subcall`, are what E2 needs to measure code mode's cost tail per cell and per run. K3 contributes the fields. E2 runs the measurement (§10).
- **Resources.** A QuickJS-WASM worker starts in milliseconds (vendor claim, unmeasured) and interprets an order of magnitude slower than V8 for compute-heavy scripts. Code-mode scripts are mostly glue between tool calls, so the hypothesis is that tool latency dominates (OBS-K3-003).
- **Acceptance.**

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-K3-23 | A script calling three tools (one denied, one parallel pair) produces three nested effects with `parentEffect`, a typed error object for the denial, and source-order results. | fixture-verified | C1 |
| AC-K3-24 | A crash after the second nested call, then resume, re-runs the script, serves calls 1–2 from the ledger without re-dispatch, and dispatches call 3. A modified source yields `failed/nondeterminism`. | fixture-verified | C1 |
| AC-K3-25 | An infinite loop is interrupted at `cpuMs`, reported `stop: 'hard'`, and the worker is gone. A script cannot read the clock, `Math.random` or the network except through recorded bindings. | fixture-verified | C1 |

- **Producers and consumers.** The `code-mode` strategy (K1) emits `exec_code`. The kernel turns `nested_call` events into nested calls and `llm()` into `subcall` directives. S3 decides each nested call. R3 records nested effects with `parentEffect`. E2 reads the settle fields (OBS-K1-005).
- **Failure and recovery.** Interruption, limit breaches and process loss are covered in §8.4 rules 6–7. An isolate that fails to start (WebAssembly unavailable, worker spawn refused) is `tool_error/provider_unavailable`. A `code-mode` strategy whose `codeIsolate` requirement cannot be met is refused at admission (K1 REQ-KRN-111).
- **Authority.** `code.exec` is a capability in its own right, decided before the cell opens. Every nested call carries its own requirements and decision. The isolate is never counted as the sandbox (P3 REQ-POS-312), and scripts receive no credentials (`secret.use` is resolved host-side by the tool that needs it).
- **Standalone story.** `createCodeIsolate()` plus `ToolRuntime` let a hand-rolled loop offer code mode: it handles `nested_call` events by calling `intake` and `dispatch` itself.
- **Tier.** C1 (meta-plan §5 row 5).
- **Theses.** T9 supports for this layer (pure WebAssembly, no native code); T2 supports (no ambient capability; nested calls decided individually); T10 unaffected (C1).

---

## 9. Answers to questions routed to K3

### 9.1 K1 open question 7 (code-mode isolate, per-tool timeouts, concurrency classifier)

- **Suspend-on-sub-call semantics.** §8.4 rules 2–5:
  - each awaited stub suspends the script and becomes a nested call that re-enters K1's pipeline with `parentEffect`;
  - parallel stubs are planned like model-issued calls;
  - `llm()` becomes a `subcall` directive;
  - resume replays the cell against the journal by ordinal (rule 7).
- **Per-tool timeouts.** §4.7: tools declare `defaultMs` and `maxMs`; the stop kind is derived from placement; an unacknowledged cooperative stop settles `unknown` above `observe`.
- **Concurrency classifier under `maxParallelCalls`.** §4.6: per call, default exclusive, with resource keys; the planner never exceeds the cap; model hints only split.

### 9.2 K7 open question 6 (out-of-process protocols)

1. **Tool providers: yes, MCP wherever possible.**
   - An out-of-process *tool provider* (a third-party tool package, a browser driver, a language-server bridge) is an MCP server under §7: stdio under the sandbox, or Streamable HTTP through egress.
   - It needs no Heniochos-specific protocol, gains revision negotiation and Tasks, and is interoperable with every other MCP host (F21).
   - Third-party tool *packages* that are not MCP servers are wrapped by a generic stdio adapter that serves their exports as MCP tools, so `tools` keeps one out-of-process path.
2. **Other slot kinds: the component-host protocol `heniochos/component-host@1` (C1).** These are third-party components for `tools/args`, `tools/output`, `context/*`, `verify/validator` and `model/request`. Codex's code-mode host supplies the shape (F21); K7 and U1 own the schema, and L7 owns the microbenchmark (OBS-K7-004). The proposed negotiation rule, in CONVENTIONS §10 form:

   | Element | Rule |
   |---|---|
   | Preferred and accepted | Integer protocol versions (`1`, `2`, …). The client offers its supported set in `connection/hello`, and the host selects the highest common one in `connection/ready{selectedVersion, capabilities}`. |
   | Capabilities | The client hello lists `required` and `optional` capabilities (overlap is an `invalidHello`). The host answers with the set it grants. Capabilities name slot contracts at their major (`tools/args@1`) plus behaviours (`cancel`, `yield`, `resource-limits`). |
   | Typed refusal | `connection/rejected{reason: 'noCompatibleVersion', supported}` / `'missingRequiredCapability'` / `'invalidHello'`, recorded as `compose.component.failed` with the reason. The slot's removability decides whether the run continues (K7 §4.6). |
   | Recording | The selected version and capability digest go on `compose.component.placed` (K7 §4.5). |
   | Operations | `operation/request`, `operation/cancel` (cooperative, then a host kill for `hard`) and `delegate/request|response` for host callbacks (a component that needs a seam, for example `model` for a summariser, calls back rather than holding credentials). |
   | Drafts | A draft version is never selected unless both sides enable a feature flag (CONVENTIONS §10). |

### 9.3 FND-K4-021: structured-output and final-output validation fixtures (with K6)

K3 owns whether a final output is well-typed. K6 owns whether it is acceptable (F20). Fixture set `heniochos/fixtures/final-output@1`, each run per C0 dialect against K4's wire recorder:

| # | Fixture | Expected |
|---|---|---|
| FO-1 | Native structured output (`response_format` json_schema strict / Anthropic `output_config.format`), valid | accepted with `repairs: []`; provider strict echo recorded |
| FO-2 | Native, schema not representable in the provider's strict subset | rendered non-strict, recorded `unrepresentable`; local strict validation still applies |
| FO-3 | Native, provider silently downgraded strict (echo `strict: false`) | warning recorded on the call; local validation catches any invalid value |
| FO-4 | `submit` tool route, valid | `finish{reason:'submitted'}` with the validated result |
| FO-5 | `submit`, repairable (`"20"` for an integer field; stringified nested object) | repaired with R2 or R1 recorded; counted against `maxRepairAttempts` |
| FO-6 | `submit`, invalid after repair | rejection on the same call id; a K1 repair step with purpose `validation`; after `maxRepairAttempts`, counted as malformed (K1 §5.9) |
| FO-7 | Final output cut by `max_tokens` | never accepted, never repaired; `truncated_arguments` or a truncated-output error (K1 INV-4, REQ-KRN-120) |
| FO-8 | Provider refusal instead of output | `refused/model_refusal` (K1 row 4); no validation run |
| FO-9 | Both tools and a final-output schema in the same step (the model calls tools and emits final text) | tool calls dispatched; final output validated only when the strategy decides `finish` |
| FO-10 | A valid output that fails K6's acceptance predicate | K3 accepts the type; K6 rejects; verify-retry runs (K1 §4.4); the K3 record shows `repairs: []` |

### 9.4 The effect-class feed to R3 (R2 open question 3)

Every `effects.effect.intended` written for a tool call carries, in its body:
- `effectClass`;
- `idempotency`;
- `compensation?`;
- `boundary`;
- `toolVersion`;
- the call's argument digest;
- for edits, the pre-image digest (§6.2);
- for MCP calls, `revision`, plus the task id once one exists (§7.6).

R3 decides whether `dispatched` needs its own commit (R2 open question 3) and the delivery semantics per class. K3's commitments are three: the class is final at intent time, it never rises after intent, and an unacknowledged stop is reported as such (§4.7).

### 9.5 Additions proposed to other owners' contracts

- **K4 (capability record).** Add four fields: `tools.deferral: 'native' | 'none'`, `tools.freeform: boolean`, `tools.providerTools: string[]`, and per-call `strictEcho` in `model.call.completed`. Also make sure the `provider_tool` event carries tool-search results (§5.5, §6.5).
- **K1 and K4 (usage purpose).** Add `tool` to the closed purpose set for model calls made *by tools* (Stagehand adapter, LLM edit fixer, served sampling). They are neither `main` nor `validation`, and E2 needs them as a separate cost line (open question 4).
- **K2.** Preserve `out:<n>` and `proc:<n>` handles across compaction (§4.8 rule 6), and delimit `untrusted` tool output in context.
- **S3.** Adopt or restructure `heniochos/capability@1` (§3.5); decide default presets per `risk`; own the syntax-aware shell permissioning that consumes `exec.argv`.
- **S7.** Route `principal.ask` (MCP elicitation and Tasks input) through the approval channel with a deadline (§7.6).
- **R2.** Accept `tools.surface.recorded`, `tools.call.rejected`, `tools.mcp.connected`, `tools.mcp.refused` and `tools.task.status` (§3.7), or fold the surface into `model.call.requested`.

## 10. Observation obligations: readout

| Obligation | Question (abridged) | Disposition | Evidence or reason |
|---|---|---|---|
| OBS-A2-001 | Does an official MCP TS SDK release list 2026-07-28 in `SUPPORTED_PROTOCOL_VERSIONS`? | **satisfied** | No release does, by design: `@modelcontextprotocol/core` 2.0.0/2.3.1 and `sdk` 1.30.0/1.32.1 keep the legacy list. `@modelcontextprotocol/client` 2.0.0 and 2.3.1 negotiate it through a separate internal `SUPPORTED_MODERN_PROTOCOL_VERSIONS = ['2026-07-28']` behind `versionNegotiation` (default `'legacy'`). The build-vs-SDK choice: adopt client 2.x with explicit `auto` (F13; §7.2). |
| OBS-P1-001 | Which revisions does `@modelcontextprotocol/sdk` 1.30.0 negotiate; does it accept 2026-07-28? | **satisfied** | `2025-11-25` latest; `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05`, `2024-10-07` supported; 2026-07-28 not accepted (`npm:@modelcontextprotocol/sdk@1.30.0:package/dist/esm/types.js#L2-L4`, F13). |
| OBS-P3-001 | Has pi-mcp added 2026-07-28; has OpenClaw's SDK moved past 1.32.1? | **satisfied** | pi at `936e5f40aede` (HEAD, 2026-10-22): the supported list is unchanged, four legacy revisions. OpenClaw at `7951d383ff29` (HEAD): `@modelcontextprotocol/sdk` still `1.32.1`, alongside `client` and `core` 2.3.1 already present at the A2 pin, with `auto` negotiation on its native-context path (F13). `delta-check.mjs` could not reach the forge API (`INACCESSIBLE` rows); `git ls-remote` and object fetches stood in for it. |
| OBS-P5-001 | Which revisions do `fastmcp-slim` (Pydantic AI) and `mcp` 2.x (MAF) negotiate; do they accept the pin? | **satisfied** | Pydantic AI's lock has two resolutions. `[mcp]` → `fastmcp-slim` 3.4.7 + `mcp` 1.28.1: up to `2025-11-25`, no 2026-07-28. `[mcp-tasks]` → `fastmcp-slim` 4.0.5 + `mcp` 2.2.0 / `mcp-types` 2.2.0: 2026-07-28 in `MODERN_PROTOCOL_VERSIONS`, `Client` default `auto`. MAF locks `mcp` 2.3.0: accepts 2026-07-28 through the same SDK; MAF's own call site was not read (F13 counter-evidence). |
| OBS-P6-005 | Which revision does `@modelcontextprotocol/client` 2.0.0 (Agents JS) negotiate? | **satisfied** | Client 2.0.0 offers 2026-07-28 through `server/discover` when `versionNegotiation` is `auto` or a pin, else legacy up to 2025-11-25. Agents JS at its pin passes `mode: 'auto'` on its stdio server class, with 2.0.0 locked (F13). |
| OBS-P9-001 | Which revision do Hermes (`mcp` 2.3.0), Letta Code (`sdk` 1.30.0) and goose (`rmcp` 3.4.1) negotiate? | **satisfied** | Hermes: `mcp` 2.3.0 accepts 2026-07-28; Hermes tries `initialize` first and retries via `server/discover` when the handshake is rejected as modern, or goes discover-first when configured `stateless`. Letta Code: `sdk` 1.30.0, no 2026-07-28 (the version is as P9 recorded; the constant was read here). goose: `rmcp` 3.4.1 knows 2026-07-28 but keeps `serve` legacy; goose opts into `Auto` with 2026-07-28 preferred and 2025-11-25 as the legacy fallback (F13). |
| OBS-K1-005 | Code-mode cost tail under carved budgets and a depth cap | **carried** to E2 (register status stays `open`: E2 already owns it and the readout is pending) | It needs measured runs (≥3 replicates, long-context cases) after the isolate exists (C1). K3's contribution is the instrumentation contract (§8.6: nested-call counts, isolate time, heap peak, interruption cause on every `exec` settle) and the limits that bound the tail (§8.4 rule 6). The measurement stays E2's. |

New obligations: OBS-K3-001 (deferral threshold), OBS-K3-002 (edit-variant value per model), OBS-K3-003 (QuickJS isolate overhead), OBS-K3-004 (validation and surface-compile overhead). Rows are in the closing section.

## 11. Theses touched

| Thesis | Verdict from K3 | Basis |
|---|---|---|
| T1 one logical ledger | **supports** | Tool facts land on the run's ledger with five small kinds; everything else rides on effect events (F19, §3.7) |
| T2 enforced safety by default | **supports** | Every tool executes through `ExecHandle` under the sandbox; every call carries a closed effect class and capability requirements; invalid calls never reach authority; unadmitted MCP metadata cannot widen anything (§3.4, §3.5, §4, §7.7) |
| T3 harness as an experimental factor | **supports** | Surface digest, edit variant, deferral mode and repair rules are recorded, knob-tested factors (§5.3) |
| T4 hosted participants | **not tested** | The same vocabularies can label hosted participants' reported tool calls (`mediation: reported`, §3.8), but nothing here exercises a participant; H1 owns it |
| T5 profiles and assumption debt | **supports** | Tool-surface rules carry debt records and removal tests (§5.3) |
| T6 verification as runtime | **supports, weakly** | Final outputs and tool arguments are typed before anything acts on them (§4, §9.3); acceptance of meaning stays K6's |
| T7 library of parts | **supports, conditionally** | `tools` depends on `contracts` only and runs in a hand-rolled loop (§3.6); condition: AC-K3-2 passes |
| T8 integration as moat | **supports** | MCP through the official v2 client with the A2-pinned revision and Tasks; Stagehand-class browsers through MCP or a model-routed adapter (F13, F17) |
| T9 TS-first for systems layers | **unchanged (weakened as before)** | The isolate is WebAssembly, needing no native code (§8.2); PTY still needs L1's helper (F18) |
| T10 a small live core first | **supports, with a size warning** | The C0 tool slice is seven built-ins plus an MCP client; tool search, code mode, PTY, web, browser and Tasks are C1. The registry and pipeline are on every C0 path, so their fixture set (AC-K3-5) is large |

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | What does the tool registry hold (schema, cost/risk/permission/observability metadata, idempotency class)? | §3 (definition schema §3.3; effect classes §3.4; capabilities §3.5; events §3.7); F1–F3, F19, F22 | answered |
| 2 | What validation pipeline applies (validate → repair → strict), and how are invalid calls routed? | §4.3–§4.5 (stages, rules, outcomes, guard mapping), §9.3 (final outputs); F4, F5, F20 | answered |
| 3 | Which built-in tools ship, and how do per-model tool surfaces compile? | §6 (list, edit, search, shell and PTY, web, browser, `submit`); §5.3–§5.4 (surface compiler, dialect rendering); F9, F10, F17, F18 | answered. Edit-variant *value* per model is unmeasured (OBS-K3-002); the browser in-process adapter is C2 |
| 4 | How do tool scaling and code mode work, and how are MCP tools (2026-07-28 stateless, Tasks) first-class? | §5.5 (deferral and `tool_search`), §8 (code mode), §7 (MCP contract, negotiation, Tasks, MRTR, trust); §10 (SDK readouts); F11–F16, F21 | answered. Thresholds and isolate overhead are hypotheses for E2 and L7 (OBS-K3-001, -003) |

Acceptance (unit-specific): every tool declares an effect class consumed by R3 and a capability consumed by S3. Both are closed, versioned vocabularies (§3.4, §3.5). Every built-in in §6.1 has both. MCP-imported tools get both from §7.7, with conservative defaults for unadmitted servers. AC-K3-1 tests it per tool.

## What I did not examine

- **Live MCP negotiation.** No server was run. Behaviour against real servers rests on the specification and the packages' code paths (F13 status). Disposition: AC-K3-18 (fixtures) and AC-K3-20 (live, build round 1).
- **MAF's and Pydantic AI's own MCP call sites** (whether they use `Client` with its `auto` default or a lower-level session). Disposition: out of scope for K3. Neither is a Heniochos dependency; H1 or H2 read them if Heniochos hosts or interoperates with those frameworks.
- **Letta Code's and VoltAgent's lockfiles at their pins** were not re-read; the version `1.30.0` is as P9 and P1 recorded it, and only its constants were read here. Disposition: accepted-note evidence (P1, P9).
- **Kilo's patched SDK 1.31.0** (P4r1 F14) and **Gemini CLI's SDK 1.23.0** (P4r1 F5) were not re-read. Disposition: accepted-note evidence; both are below 2026-07-28 in any case.
- **MCP pages not read:** the stdio and Streamable HTTP transport pages (backward-compatibility and header-extraction details), the authorization pages, `subscriptions/listen`, and the Tasks specification's notifications section (`tasks.md` L412–L508). Disposition: the MCP client follows the library for transport mechanics. S4 owns authorization and H2 owns the server side; X5 re-checks at the next standards delta.
- **Package internals not read:** `@modelcontextprotocol/ext-tasks` beyond its README; `pi-codemode` and QuickJS-WASM isolation and interrupt internals; Stagehand's worker and protocol packages; the hosted Browserbase MCP server. Disposition: OBS-K3-003 (isolate) and the C1 implementation (L3 review, open question 5).
- **Codex code not read:** `unified_exec` and the `apply_patch` parser beyond `seek_sequence.rs`; how the code-mode runtime enforces its V8 limits. Disposition: P6 F20 covers `unified_exec`; the rest is not needed for the contract.
- **Vendor pages not read:** OpenAI's structured-outputs JSON Schema limits and Anthropic's structured-outputs limitations page were not fetched. The Anthropic "How to implement tool use" page was fetched (`fetch-log.txt`) but not read and is not cited. Disposition: K4's dialect renderers own the subset tables; FO-2 tests representability.
- **Dialects and platforms:** the Gemini dialect's tool surface (K4 OBS-K4-003, C1); Windows behaviour of the built-ins (Q-42, C1).
- **Standards delta:** the `delta-check.mjs --standards` run returned `INACCESSIBLE` for every forge row because the session proxy blocks the API. `git ls-remote` and object fetches covered the MCP repository, pi and OpenClaw only. Disposition: X5 re-runs the full delta.
- **R3 and S3 notes** do not exist yet. The two vocabularies are proposals that those units confirm or restructure (open questions 1 and 2).

## Open questions

No operator ruling is required. No §Q row is proposed. Each question names its resolving unit.

1. **R3: effect classes.**
   - Accept `heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`), or fold `observe` into `pure` with a replay flag?
   - Set the delivery semantics per class.
   - Decide whether `dispatched` needs its own commit.
   - Name the effect sub-states for MCP tasks and MRTR rounds.
   - Say whether the pre-image compensation for edits is used automatically (§3.4, §9.4).
2. **S3: capability requirements.**
   - Adopt or restructure `heniochos/capability@1` (fourteen kinds; §3.5).
   - Define presets per `risk`.
   - Own syntax-aware shell permissioning over `exec.argv`.
   - Confirm that unknown kinds are denied.
3. **R2: tool event kinds.** Accept the five `tools.*` kinds with their durability and retention (§3.7), or fold `tools.surface.recorded` into `model.call.requested`. Confirm that MCP task ids are stored as captured content.
4. **K1 and K4, with T3: usage purpose.** Add `tool` to the closed usage-purpose set for model calls made by tools (§9.5).
5. **L3, then X3: dependencies.**
   - `@modelcontextprotocol/client` 2.x under the 7-day floor (its releases are frequent).
   - `pi-codemode` against `quickjs-emscripten` for the isolate.
   - Own-versus-adopt for the Tasks poller (`@modelcontextprotocol/ext-tasks` as reference).
   - `rg` in sandbox images.
   - Record the MCP-client and isolate choices as ADR candidates.
6. **K4: capability record and events.** Add `tools.deferral`, `tools.freeform`, `tools.providerTools` and a per-call strict echo. Confirm that `provider_tool` events carry tool-search results (§9.5).
7. **K2: context handling.** Preserve `out:<n>` and `proc:<n>` handles across compaction, and delimit `untrusted` tool output in context (§4.8, §4.12).
8. **S7: input requests.** Route `principal.ask` (MCP elicitation and task input) through the approval channel, with deadline and retry bounds (§7.6).
9. **S6: MCP server admission.** Define the admission record for MCP servers (configured identity; binary digest for stdio; issuer for HTTP) and the annotation-to-class mapping it unlocks (§7.7).
10. **K7 and U1: protocols.** Specify `heniochos/component-host@1` per §9.2 and a generic stdio adapter that serves non-MCP tool packages as MCP. Confirm the ordering declarations of the `tools/args` chain components (syntax repair, then validation, then schema repair, then strict).
11. **E2: experiments.**
    - The deferral switch-over threshold (OBS-K3-001).
    - The edit variant per model family (OBS-K3-002).
    - The value of schema repair ("valid as proposed" against "valid after repair" and task outcomes).
    - The code-mode cost tail (OBS-K1-005, carried).
12. **H2: server-side rules.** Use §7.2's negotiation table for Heniochos's own MCP server, so that both sides of an MCP edge negotiate the same way.
13. **S1 and S2: sandbox capabilities.**
    - `ExecHandle` declares `pty`.
    - A tool probe (`rg` present) joins the start-up probe.
    - Say whether `fs.read` scopes are OS-enforceable per backend (P4 F14 counter-evidence).
14. **W1: subagent tools.** Define the subagent tool surfaces under the `spawn` capability kind and their effect class (`irreversible` proposed).
15. **K6: final outputs.** Confirm the FO-1 … FO-10 split (§9.3) and that `submit` ends a turn only with `finish{reason:'submitted'}`, with acceptance still K6's.
16. **X4: C0 trim.** K3 places the MCP client (tools only, no Tasks) in C0 per meta-plan §5 row 5. X4 confirms against the C0 size bound.

## Spec requirements emitted

Proposed, within the allocation REQ-KRN-400 … REQ-KRN-499; 47 ids are used (REQ-KRN-400 … REQ-KRN-446), with REQ-KRN-447 … REQ-KRN-499 unused.

**Registry and vocabularies (§3)**
- REQ-KRN-400 — Every tool the run can call, whether built-in, package, MCP-imported, provider-executed or host-authored, is a `ToolDefinition` in one registry snapshot. The definition carries a canonical model-facing core, an effect spec, capability requirements, execution, output, cost, observability and validation metadata, and provenance. Duplicate tool ids are a typed refusal. · fixture-verified · C0 · F1
- REQ-KRN-401 — Every tool declares exactly one effect class from the closed vocabulary `heniochos/effect-class@1` (`pure`, `observe`, `idempotent`, `compensable`, `irreversible`), recorded with its vocabulary version on every effect intent. A consumer treats an unknown class as `irreversible`. · fixture-verified · C0 · F1, F2
- REQ-KRN-402 — A per-call effect-class classifier may only return a class at or below the tool's declared class in caution order, and a throwing classifier yields the declared class. First-party definitions without an effect spec are refused, and foreign tools without an admitted mapping are `irreversible`. · fixture-verified · C0 · F1, F2
- REQ-KRN-403 — Every tool declares its capability requirements from the closed vocabulary `heniochos/capability@1` as kind plus structured scope. The requirements are derived by a pure, total function of the validated arguments, and the list is empty only for `pure` tools. · fixture-verified · C0 · F3
- REQ-KRN-404 — Capability requirements, the effect class and an approval preview are computed after strict validation and before `DecisionPoint`, from the (possibly repaired) arguments. The preview shows the authoritative arguments, never a truncation, and no tool metadata grants or widens authority. · fixture-verified · C0 · F3, F15
- REQ-KRN-405 — The `tools` part depends on `contracts` only. A hand-rolled loop can use the registry, surface compiler, intake pipeline, built-in tools and MCP client with only an `ExecHandle`, and the part's conformance kit runs that loop without the kernel or `compose`. · fixture-verified · C0 · F1, F19
- REQ-KRN-406 — Tool facts are recorded with three tool-owned kinds at C0: `tools.surface.recorded` (before any request whose surface differs from the last recorded), `tools.call.rejected` (every call that fails intake) and `tools.mcp.connected` / `tools.mcp.refused`. `tools.task.status` follows at C1. All other tool facts ride on `effects.*` and `sandbox.*` events, with arguments, results and spills as captured content by reference. · engineered · C0 (task status C1) · F19
- REQ-KRN-407 — Each tool declares its OTel GenAI tool type and a content-capture policy for arguments and results (default: captured content by reference), so that `execute_tool` spans carry the canonical name, surface name and provider call id without inlining content. · fixture-verified · C1 · F22
- REQ-KRN-408 — Surface names are unique after dialect mangling. MCP tools are namespaced by the configured server id, never by the server's self-reported name, and a collision is a compile refusal rather than a silent rename. · fixture-verified · C0 · F15
- REQ-KRN-409 — Every configurable field of a tool or tool provider is a declared knob with an observable effect and an effect test (K7 §5.6), including edit variant, output budget, repair rules, deferral threshold and isolate limits. · fixture-verified · C0 · F9, F11

**Call pipeline (§4)**
- REQ-KRN-410 — Every proposed call passes intake in a fixed order: truncation check, name resolution, parse (syntactic repair only for unparseable text), validation against the canonical schema, schema-guided repair only after a validation failure, strict re-validation. A call that validates is dispatched with its arguments unchanged. · fixture-verified · C0 · F4
- REQ-KRN-411 — Repairs are named, versioned, individually removable transforms that apply only where the schema admits exactly one reading, and an ambiguous repair keeps the original value. Each applied repair id is recorded on the call, and model-based repair is opt-in and recorded as a `validation`-purpose model call. · fixture-verified · C0 · F4
- REQ-KRN-412 — Name repair resolves an unknown surface name only when exactly one tool matches under case-folding, a declared alias or a dialect prefix rule. Otherwise the call is rejected `unknown_tool` with up to five nearest names. · fixture-verified · C0 · F4, F5
- REQ-KRN-413 — Heniochos's strict stage validates against the tool's canonical JSON Schema 2020-12 whatever the provider's strict mode did, so a provider-side strict request is never treated as a validation guarantee. · fixture-verified · C0 · F10
- REQ-KRN-414 — A call that fails intake is never passed to `DecisionPoint`, `EffectGate` or an executor. It is answered on the same provider call id with a typed rejection (`truncated_arguments`, `unknown_tool`, `unparseable`, `invalid_arguments`) and at most five JSON-pointer errors stating expected and received kinds, never a generic retry string. · fixture-verified · C0 · F5
- REQ-KRN-415 — Every proposed call yields exactly one recorded `CallOutcome` (`rejected`, `denied`, `ok`, `tool_error` with a closed error class, `timeout` with stop kind, `cancelled`, `unknown`). Rejections count toward the consecutive-malformed guard, and executed failures and timeouts toward the tool-error guards, as the mapping table states. · fixture-verified · C0 · F5
- REQ-KRN-416 — Declared final outputs, by native structured output or the `submit` tool, pass the same validate → repair → strict pipeline and K1's repair bound. A final output cut by `max_tokens` is never accepted or repaired. · fixture-verified · C0 · F20
- REQ-KRN-417 — The surface records the strict mode requested per tool, and the model part records the provider's echoed strict state per call. A mismatch (a silent provider downgrade) is a recorded warning, and an unrepresentable schema is recorded as such and sent non-strict. · fixture-verified · C0 · F10, F20
- REQ-KRN-418 — Parallel dispatch is planned per call from a non-model-visible classifier that returns `shared` or `exclusive` with resource keys, defaulting to `exclusive`. A batch never holds conflicting keys or exceeds the execution envelope's `maxParallelCalls`, results report in source order, and model ordering hints may only split batches. · fixture-verified · C0 · F6
- REQ-KRN-419 — Each tool declares default and maximum timeouts, a model-supplied timeout is clamped to the maximum, and the stop kind (`hard` or `cooperative`) is derived from the tool's placement, never declared by the tool. · fixture-verified · C0 · F7
- REQ-KRN-420 — A cooperative stop that the tool or server does not acknowledge within the grace period settles the call `unknown` when its effect class is above `observe`, and the kernel never re-dispatches it. · fixture-verified · C0 · F7
- REQ-KRN-421 — Tool output above the tool's model-visible budget (default 30,000 characters or 2,000 lines) is stored once in the content store and shown as head and tail plus a line naming a handle and the full size. Media and files are always stored by reference. · fixture-verified · C0 · F8
- REQ-KRN-422 — Off-context output handles (`out:<n>`, `proc:<n>`) are run-local ordinals assigned from ledger state, printed in the observation, resolvable after resume and compaction, and pageable under the same budget. · fixture-verified · C0 · F8

**Surfaces and scaling (§5)**
- REQ-KRN-423 — A pure surface compiler turns the registry snapshot, directive toolset, resolved profile rules, model capability record, exposure policy and hydration state into a byte-stable surface with a digest, and the surface is recorded before any model request whose surface differs from the last recorded one. · fixture-verified · C0 · F10, F19
- REQ-KRN-424 — Profile tool-surface rules change only how the tool set is presented (variant, name, description, exclusion from view, strict dialect, input form, deferral). They cannot add tools, re-enable removed tools, or change effect classes or requirements, and plan and read-only modes remove write tools from the set itself. · fixture-verified · C0 · F10
- REQ-KRN-425 — Tools with free-text input are declared with their grammar on dialects that support custom tools, and as a single-string JSON tool elsewhere, with intake unwrapping either form to the same canonical value. · fixture-verified · C1 · F10
- REQ-KRN-426 — Deferred loading is one contract with a native realisation (where the capability record supports provider-side deferral) and a client realisation (a `tool_search` tool over names, descriptions and argument names). Discovered tools are only appended, never inserted earlier, hydration is recorded before the next request and survives resume, and the threshold is a measured profile knob. · fixture-verified · C1 · F11

**Built-in tools (§6)**
- REQ-KRN-427 — The C0 built-in set is `read`, `write`, `edit`, `glob`, `grep`, `shell` and `submit`. Every file and command tool executes through the injected `ExecHandle` under the default-on sandbox, and no built-in reads or writes the host filesystem from the harness process. · live-executed · C0 · F3, F9
- REQ-KRN-428 — The default `edit` is exact and unique-match with optional `replace_all` and atomic multi-edit (any failure writes nothing). File mutations record pre-image and post-image digests so that re-execution is detected as already applied or refused as a precondition failure, and no edit is addressed by line number. · fixture-verified · C0 · F9
- REQ-KRN-429 — The drift-tolerant edit cascade and `apply_patch` are per-model variants selected by a profile knob. The cascade is deterministic and bounded, refuses ties, records its winning stage and keeps similarity stages out of `replace_all`; `apply_patch` uses exact, then trailing-whitespace, then both-ends context matching. · fixture-verified · C1 · F9
- REQ-KRN-430 — `shell` runs one command under the sandbox with an environment allowlist, a hard timeout and exit code as data. Its effect class is `irreversible` unless a conservative parser proves an allowlisted read-only command. PTY sessions are a C1 handle-based tool available only where the sandbox declares PTY support. · fixture-verified · C0 (PTY C1) · F18
- REQ-KRN-431 — Browser automation integrates as an MCP server by default, under the sandbox and egress policy. An in-process Stagehand-class adapter, when used, routes every model call the browser driver makes through `ModelClient` with a `tool` purpose and budget. · fixture-verified · C1 (in-process adapter C2) · F17
- REQ-KRN-432 — `web_fetch` reaches the network only through the egress proxy with per-hop host checks. Provider-executed tools such as hosted web search are recorded as reported effects and never dispatched by Heniochos, and web, browser and unadmitted MCP outputs carry an `untrusted` label. · fixture-verified · C1 · F10, F15

**MCP client (§7)**
- REQ-KRN-433 — The MCP client uses the official v2 client library with revision negotiation set explicitly. It prefers `2026-07-28` (stdio: `server/discover` probe; HTTP: modern request with 400-body inspection), accepts `2025-11-25`, `2025-06-18` and `2025-03-26`, refuses with a typed reason when no revision overlaps, and records the negotiated revision per server and on every MCP effect. · fixture-verified · C0 · F12, F13
- REQ-KRN-434 — Each MCP server configuration accepts `protocol: auto | legacy | 2026-07-28` (default `auto`), and a server marked required whose negotiation fails refuses the run with `unsupported_requirement`. · fixture-verified · C0 · F12, F13
- REQ-KRN-435 — MCP tool lists are cached per server and credential identity for their `ttlMs`, refreshed on list-change notifications, and turned into a new recorded surface before the next model request. Changed summaries are appended rather than rewritten. · fixture-verified · C0 · F12
- REQ-KRN-436 — An MCP call whose response stream breaks is re-issued automatically only when its effect class is `pure`, `observe` or naturally `idempotent`; otherwise it settles `unknown` for the effect policy. · fixture-verified · C0 · F12
- REQ-KRN-437 — MCP input requests are never auto-fulfilled by the library. Elicitation becomes a `principal.ask` decision through the approval channel (C1; typed refusal at C0), sampling is refused, and roots are answered from the workspace manifest only on legacy connections. · fixture-verified · C0 (refusal) / C1 (routing) · F12, F15
- REQ-KRN-438 — The client declares the MCP Tasks extension only on runs whose effects are durable. A returned task moves its effect to `dispatched` with the task id recorded durably before the strategy sees it, polling follows `pollIntervalMs` within the tool's budget, cancellation is cooperative and reported as such, and a tool result with `isError` maps to `tool_error`, never to a task failure. · fixture-verified · C1 · F14
- REQ-KRN-439 — After a crash, an MCP effect with a recorded task id resumes polling and is never re-called. A task the server no longer knows settles `unknown` for classes above `observe`. · fixture-verified · C1 · F14
- REQ-KRN-440 — Tools from MCP servers without a trust-admission record get class `irreversible`, exclusive concurrency on the server, `untrusted` output and a scoped `mcp.call` requirement, whatever their annotations say. Admitted servers' annotations may lower class and concurrency only through the admission record's mapping. · fixture-verified · C0 (unadmitted) / C1 (admitted) · F15
- REQ-KRN-441 — stdio MCP servers run under the default-on sandbox with an environment allowlist and no ambient credentials or network, and HTTP servers are reached only through the egress proxy with credentials injected outside model context. Tools with invalid header annotations are excluded individually, and the deprecated HTTP+SSE transport is refused with a typed reason. · live-executed · C0 · F12, F15

**Code mode (§8)**
- REQ-KRN-442 — The code-mode `exec` tool runs model-written JavaScript in a WebAssembly isolate whose only capabilities are injected tool stubs and recorded host bindings, with wall-clock, CPU, heap, nested-call and pending-call limits enforced by interruption and worker termination, reported as hard stops. · fixture-verified · C1 · F16
- REQ-KRN-443 — Each awaited stub suspends the script and becomes a nested call that passes intake, guard admission, `DecisionPoint` and `EffectGate` with a parent effect and nested ordinal, and denials and rejections resolve the stub with a typed error value. Concurrent stubs are planned by the same classifier and cap as model-issued calls. · fixture-verified · C1 · F16
- REQ-KRN-444 — On resume, a code-mode cell re-runs from the start with its recorded source, seed and clock, serving each nested call recorded at the same ordinal, binding and argument digest without re-dispatch. A mismatch ends the run `failed/nondeterminism`. · fixture-verified · C1 · F16

**Cross-part (§9)**
- REQ-KRN-445 — Out-of-process tool providers are MCP servers. Other out-of-process components use a versioned component-host protocol whose hello offers integer versions and required and optional capabilities, whose answer names the selected version, and whose typed rejections are no compatible version, missing required capability and invalid hello, recorded on the component placement. · engineered · C1 · F21
- REQ-KRN-446 — C0 live acceptance for tools: a reference-agent coding run edits and tests a repository through the C0 built-ins under the default-on sandbox on macOS and Linux, calls one stdio MCP server with its negotiated revision recorded, and records a hard-stopped `shell` timeout, all with typed outcomes on the ledger. · live-executed · C0 · F7, F12, F13

## Proposed register entries

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K3-001,https://github.com/modelcontextprotocol/ext-tasks,MCP Tasks extension specification (io.modelcontextprotocol/tasks),Model Context Protocol (GitHub),2026-10-22T22:00:55Z,modelcontextprotocol/ext-tasks@b3d28aceaa6d49f5f92258e3d06b61ad6f111e84 (default-branch HEAD; latest tag v0.2.2 = 5246bc3d0253; also served as experimental-ext-tasks),specification,"Not in the A2 manifest (the core spec links it as the Tasks spec); specification/2026-07-28/tasks.md read at L1-L310 and L383-L411 and L782-L911; notifications section L412-L508 not read; 0.2.x and experimental, so it may move"
SRC-K3-002,https://github.com/browserbase/stagehand/tree/bc45be1ab9bcc196c2519b3f09b7b6a40ac60404,Stagehand v4 (code read at the sha P2 recorded as metadata only),Browserbase,2026-10-22T22:15:00Z,browserbase/stagehand@bc45be1ab9bcc196c2519b3f09b7b6a40ac60404 (packages/sdk-ts 4.3.0; default-branch HEAD e7804f4b3625 at the probe),inspected-code,"LICENSE, README.md and packages/sdk-ts/src/stagehand.ts L200-L240 and L371-L372 only; behaviour claims (self-healing, token efficiency) are README vendor claims; worker and protocol packages not read"
SRC-K3-003,https://github.com/earendil-works/pi/commit/936e5f40aede9327b9142b63506ed2b68bc6b4ac,pi default-branch HEAD for the OBS-P3-001 readout,Earendil Works (GitHub),2026-10-22T22:08:25Z,earendil-works/pi@936e5f40aede9327b9142b63506ed2b68bc6b4ac,inspected-code,"Commit fetched as objects into the shared clone (HEAD stays at the A2 pin); packages/mcp/src/protocol/types.ts L4-L9 only; not a re-pin"
SRC-K3-004,https://github.com/openclaw/openclaw/commit/7951d383ff29c37aacf804ef715222e948a8d119,OpenClaw default-branch HEAD for the OBS-P3-001 readout,OpenClaw (GitHub),2026-10-22T22:09:04Z,openclaw/openclaw@7951d383ff29c37aacf804ef715222e948a8d119,inspected-code,"Commit fetched as objects into the shared clone (HEAD stays at the A2 pin); package.json dependency lines only; not a re-pin"
SRC-K3-005,npm registry; PyPI; static.crates.io,"Published MCP SDK artifacts: @modelcontextprotocol/sdk 1.30.0 and 1.32.1, @modelcontextprotocol/client 2.0.0 and 2.3.1, @modelcontextprotocol/core 2.0.0 and 2.3.1, @modelcontextprotocol/ext-tasks 0.2.2; PyPI mcp 1.28.1, 2.2.0, 2.3.0, mcp-types 2.2.0 and 2.3.0, fastmcp-slim 3.4.7 and 4.0.5; crate rmcp 3.4.1",Model Context Protocol; PyPI; crates.io publishers,2026-10-22T22:05:45Z,"npm dist.shasum: sdk@1.30.0 dfa8a48347ec2d2c0d47917d7dc57f754e37f5ff; sdk@1.32.1 853286b3240b6d8143f5f8e6d58af85c77d475ab; client@2.0.0 4dc18c983c7acb40040f08442123e3c5b88d6074; client@2.3.1 3220735690d1f1609f77dfff8b969714c1da9dc7; core@2.0.0 c918a4c6aef22a7c59dfb0aabc2a82c187cce157; core@2.3.1 14e177b68558bb47b584dc1457617a2155c83e73; ext-tasks@0.2.2 cd0af32a65236a99c437953d88ec9f437f5a29b7; wheel and crate sha256 in the note's Pins line",inspected-code,"Constants and the negotiation code paths read in the unpacked artifacts (~/heniochos-audits/_packages/K3, outside the repo); not executed against servers"
SRC-K3-006,https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool.md; https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md,Anthropic: Tool search tool; Strict tool use,Anthropic,2026-10-22T22:16:47Z,"undated pages; saved copies in docs/planning/work/K3/fetch with sha256 fa3df97d52586d0880108de1d9aaa1f5ede42dd94c4c6f2bbf3c33dde55d27a2 and 61d54d5d504e747e9ec39d9ea087b634cb2b2c967c1f8282c6bdf7d4fa05eed0",official-docs,"Vendor documentation, not measured; the 85 % context and 30-50-tool accuracy figures are vendor claims and not relied on; limits as documented at fetch"
SRC-K3-007,https://developers.openai.com/api/docs/guides/function-calling.md; https://developers.openai.com/api/docs/guides/tools-tool-search.md,OpenAI: Function calling; Tool search,OpenAI,2026-10-22T22:17:30Z,"undated pages; saved copies in docs/planning/work/K3/fetch with sha256 ce460da5635ff6b235fd45bb94a425975fc438f5e47ba71705e7ebf689172ae1 and 7a3c8215ee9abd1a9e4cb43c081fe31c4dec12e10de0a728d2dbc3608b3f5462",official-docs,"Vendor documentation; the silent strict fallback was not observed here; tool_search model support (gpt-5.4+) as documented at fetch"
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K3-001,K3,major,"Incumbent registries merge all tool sources but declare effect and authority metadata as scattered flags or untrusted hints; Heniochos tool definitions carry two closed, versioned vocabularies with conservative defaults",open,F1 (P3 F4; P2 F3; MCP schema.ts ToolAnnotations and tools.mdx untrusted rule; derivation),"K3; R3; S3 (REQ-KRN-400 to REQ-KRN-404)",docs/design/K3_tools_aci.md#f1
FND-K3-002,K3,major,"The effect class vocabulary heniochos/effect-class@1 has five values (pure, observe, idempotent, compensable, irreversible); observe is needed because reads are safe to repeat but must be served, not recomputed, on replay; classifiers may only lower the declared class",open,F2 derivation over R3's question; MCP hint semantics; P7 F4; P3 REQ-POS-305,"R3 (decides semantics); K3 (REQ-KRN-401, REQ-KRN-402)",docs/design/K3_tools_aci.md#f2
FND-K3-003,K3,major,"Tools declare capability requirements from heniochos/capability@1 (fourteen kinds with structured scopes) derived from validated arguments before DecisionPoint; tool-name grants and declared-but-unenforced grants are rejected",open,F3 (P5 REQ-POS-519/520; P6 REQ-POS-603; P11 R3; P7 F5; S1 REQ-SEC-112),"S3 (adopts or restructures); K3 (REQ-KRN-403, REQ-KRN-404)",docs/design/K3_tools_aci.md#f3
FND-K3-004,K3,major,"The ACI ordering is parse (syntactic repair only for unparseable text), validate, schema-guided unambiguous repair only after failure, strict re-validation; a valid call is never altered; corrects REQ-POS-507's ordering to apply to syntax only",open,F4 (vercel/ai parse-tool-call.ts; opencode tool-input-repair.ts; P5 F8; P3 F4; P9 Hermes; P4r1 F3; P2 F6),"K3 (REQ-KRN-410 to REQ-KRN-413); X1 (REQ-POS-507 wording)",docs/design/K3_tools_aci.md#f4
FND-K3-005,K3,minor,"Invalid calls are never dispatched or decided; they are answered on the same call id with typed rejections and bounded JSON-pointer errors, kept distinct from executed tool errors for guards and evals",open,F5 (MCP two error channels; Tasks failed vs isError; P6 F3; A4 F22; K1 §5.9),"K3; K1 guard mapping (REQ-KRN-414, REQ-KRN-415)",docs/design/K3_tools_aci.md#f5
FND-K3-006,K3,minor,"Parallel dispatch is planned per call by a default-exclusive classifier with resource keys under maxParallelCalls; model ordering hints may only split batches",open,F6 (P4 F3; P3 F4; P4r1 F3; P2 F3; Qwen row; K1 §5.11),"K3; K1 (REQ-KRN-418)",docs/design/K3_tools_aci.md#f6
FND-K3-007,K3,minor,"The hard or cooperative stop kind is derived from tool placement; an unacknowledged cooperative stop settles unknown for classes above observe",open,F7 (P2 F3; P3 F6; P4r1 F5; P6 F3; Tasks cooperative cancel; K1 §5.8),"K3; R3; K1 (REQ-KRN-419, REQ-KRN-420)",docs/design/K3_tools_aci.md#f7
FND-K3-008,K3,minor,"Output caps across incumbents span 10,000 characters to 200,000; Heniochos spills over-budget output to the content store behind printed, run-monotonic, resume-stable handles",open,F8 (P3 F6; P4; P7 F18; P9; P4r1 F5; P5 F8/F21; P8; P6 F20; A4 F21),"K3; K2 (handles across compaction); R2 (REQ-KRN-421, REQ-KRN-422)",docs/design/K3_tools_aci.md#f8
FND-K3-009,K3,minor,"Edit contract: exact unique-match with atomic multi-edit and pre-image digests (idempotent by precondition) at C0; drift-tolerant cascade and apply_patch as C1 per-model variants; never line numbers",open,F9 (P5 F8/F22; P2 F6; P9; P4 F9; P4r1 F4; P8 Zed; codex seek_sequence.rs; P11 R5),"K3; E2 (OBS-K3-002) (REQ-KRN-428, REQ-KRN-429)",docs/design/K3_tools_aci.md#f9
FND-K3-010,K3,major,"The C0 dialects differ in tool input forms and strict semantics, and OpenAI Responses silently falls back to non-strict; Heniochos strict validation always uses the canonical schema and records provider strict echoes",open,F10 (OpenAI function-calling docs; codex tool_spec.rs; Anthropic strict docs; P5 F15; K4 §4.4),"K3; K4 (strict echo field) (REQ-KRN-413, REQ-KRN-417, REQ-KRN-423 to REQ-KRN-425)",docs/design/K3_tools_aci.md#f10
FND-K3-011,K3,minor,"Deferred loading is provider-native on both C0 dialects and client-side elsewhere; one contract with two realisations; discovered tools only appended; threshold measured",open,F11 (Anthropic tool search docs; OpenAI tool search docs; P3 F10; P11 R4; K1 INV-5),"K3; K4; E2 (OBS-K3-001) (REQ-KRN-426)",docs/design/K3_tools_aci.md#f11
FND-K3-012,K3,major,"MCP 2026-07-28 is stateless and handshake-free; per-transport era detection, authorization-dependent lists and loss of in-flight requests on a broken stream bind the client; re-issue only for pure, observe or naturally idempotent calls",open,F12 (MCP changelog.mdx; versioning.mdx; tools.mdx at tag 2026-07-28),"K3; H2 (REQ-KRN-433 to REQ-KRN-437)",docs/design/K3_tools_aci.md#f12
FND-K3-013,K3,major,"No v1 @modelcontextprotocol/sdk release negotiates 2026-07-28; @modelcontextprotocol/client 2.0.0 and 2.3.1 do, opt-in (default legacy), with SUPPORTED_PROTOCOL_VERSIONS deliberately legacy-only; corrects the A2 MCP row's SDK signal; consumers' negotiation recorded",open,F13 (published package constants; agents-js; openclaw; goose; hermes; pydantic-ai and MAF locks; pi; @ai-sdk/mcp),"K3 (adopt client 2.x); X5 (A2 row correction); L3 (dependency) (REQ-KRN-433)",docs/design/K3_tools_aci.md#f13
FND-K3-014,K3,minor,"MCP Tasks give tool calls durable server-side handles; Heniochos maps a task to a dispatched effect with the id recorded before the strategy sees it, polls, cancels cooperatively and resumes polling after a crash; the library is 0.2.x",open,F14 (ext-tasks tasks.md; overview.mdx; @modelcontextprotocol/ext-tasks README),"K3; R3 (effect sub-state) (REQ-KRN-438, REQ-KRN-439)",docs/design/K3_tools_aci.md#f14
FND-K3-015,K3,minor,"MCP metadata is third-party input: unadmitted servers' annotations are ignored (irreversible, exclusive, untrusted), names are namespaced by configured id, invalid header tools excluded",open,F15 (tools.mdx; tasks.md security; P3 REQ-POS-311),"K3; S6 (admission record); S5 (REQ-KRN-440, REQ-KRN-441)",docs/design/K3_tools_aci.md#f15
FND-K3-016,K3,major,"Code mode: QuickJS-in-WebAssembly isolate with injected stubs; each awaited stub suspends the script and re-enters the directive pipeline with a parent effect; resume re-runs the cell and serves journaled nested results by ordinal; V8 addons rejected under L1 and Q-46",open,F16 (codex code-mode crates; P7 F4/F5; P3 F11; registry metadata),"K3; K1; E2 (OBS-K3-003, OBS-K1-005) (REQ-KRN-442 to REQ-KRN-444)",docs/design/K3_tools_aci.md#f16
FND-K3-017,K3,minor,"Browser automation integrates through an MCP server by default; a C2 in-process Stagehand adapter routes the driver's model calls through ModelClient via its client-side generate hook",open,F17 (stagehand README and stagehand.ts at bc45be1ab9bc),"K3; K4/K1 (tool usage purpose) (REQ-KRN-431)",docs/design/K3_tools_aci.md#f17
FND-K3-018,K3,info,"C0 shell is non-interactive through ExecHandle; PTY sessions are C1 and depend on the sandbox's PTY capability through L1's helper",open,F18 (P6 F20; P4r1 F5; L1 F4),"K3; S1/S2 (REQ-KRN-430)",docs/design/K3_tools_aci.md#f18
FND-K3-019,K3,minor,"Tool facts fit R1's families with five small tools.* kinds (surface recorded, call rejected, MCP connected/refused, task status); everything else rides on effect and sandbox events (deviation proposal for R2)",open,F19 derivation (UNVERIFIED; event volume not measured),"R2 (accepts or folds); K3 (REQ-KRN-406)",docs/design/K3_tools_aci.md#f19
FND-K3-020,K3,minor,"Final outputs pass the same validation pipeline; fixture set FO-1 to FO-10 discharges the structured-output fixtures FND-K4-021 routed to K3 and K6",open,F20 (P9 goose; P6 F1; K1 §5.9; F10),"K3; K6 (FO-10 acceptance) (REQ-KRN-416, REQ-KRN-417)",docs/design/K3_tools_aci.md#93-fnd-k4-021-structured-output-and-final-output-validation-fixtures-with-k6
FND-K3-021,K3,minor,"Answer to K7 open question 6: out-of-process tool providers are MCP servers; other components use heniochos/component-host@1 with Codex code-mode-host-style versioned hello, capability negotiation and typed rejections",open,F21 (codex code-mode-protocol host message.rs and error.rs; K7 §4.4),"K7; U1; L7 (REQ-KRN-445)",docs/design/K3_tools_aci.md#f21
FND-K3-022,K3,info,"The pinned OTel GenAI conventions define tool span attributes (name, call id, description, type, arguments, result, definitions) at development stability; tool definitions carry what T1 needs",open,F22 (semantic-conventions-genai registry.yaml),"T1 (REQ-KRN-407)",docs/design/K3_tools_aci.md#f22
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-A2-001,Does an official MCP TypeScript SDK release list 2026-07-28 in SUPPORTED_PROTOCOL_VERSIONS?,K3 (with H2),At K3 start; re-check at X5 and O1,SDK release and constant citation (npm:<pkg>@<ver>:path#L) or the default branch at a pin,MCP adapter build-vs-SDK choice,"docs/design/K3_tools_aci.md#f13 (no release lists it there, by design: core 2.0.0/2.3.1 and sdk 1.30.0/1.32.1 keep the legacy list; @modelcontextprotocol/client 2.0.0 and 2.3.1 negotiate 2026-07-28 through an internal SUPPORTED_MODERN_PROTOCOL_VERSIONS behind versionNegotiation, default legacy; choice: adopt client 2.x with explicit auto; re-check at X5 and O1 stands)",satisfied
OBS-P1-001,"Which MCP protocol revision(s) does @modelcontextprotocol/sdk 1.30.0 (VoltAgent's lockfile) negotiate, and does it accept 2026-07-28?",K3,When K3 starts,Read of the SDK's published LATEST/SUPPORTED protocol version constants at npm:@modelcontextprotocol/sdk@1.30.0 with digest,REQ-POS-105 fixture list,"docs/design/K3_tools_aci.md#f13 (npm:@modelcontextprotocol/sdk@1.30.0 dist.shasum dfa8a48347ec2d2c0d47917d7dc57f754e37f5ff: LATEST 2025-11-25; supported 2025-11-25, 2025-06-18, 2025-03-26, 2024-11-05, 2024-10-07; 2026-07-28 not accepted)",satisfied
OBS-P3-001,"Has pi-mcp added MCP 2026-07-28 to SUPPORTED_PROTOCOL_VERSIONS, and has OpenClaw's @modelcontextprotocol/sdk moved past 1.32.1?",K3 with X5,Next standards/landscape delta (X5) or K3 start,delta-check output for earendil-works/pi and openclaw/openclaw; re-read of packages/mcp/src/protocol/types.ts and root package.json at new SHAs,K3 MCP adapter revision list (not blocking),"docs/design/K3_tools_aci.md#f13 (pi@936e5f40aede: unchanged, four legacy revisions; openclaw@7951d383ff29: sdk still 1.32.1 beside client/core 2.3.1, auto on the native-context path; delta-check forge rows INACCESSIBLE, git ls-remote and object fetches used instead)",satisfied
OBS-P5-001,"Which MCP protocol revisions do fastmcp-slim (Pydantic AI @1935d2890277) and mcp 2.x (MAF @08851e69d722) negotiate, and do they accept the A2 MCP pin?",K3,When K3 starts,"Read of the SDKs' supported-version constants at the versions locked by each repo, cited per CONVENTIONS §8.2",K3 MCP client negotiation table; REQ-POS-511,"docs/design/K3_tools_aci.md#f13 (Pydantic AI [mcp] locks fastmcp-slim 3.4.7 + mcp 1.28.1: up to 2025-11-25, no; [mcp-tasks] locks fastmcp-slim 4.0.5 + mcp 2.2.0/mcp-types 2.2.0: 2026-07-28 accepted, auto default; MAF locks mcp 2.3.0: accepted via the SDK, MAF call site not read)",satisfied
OBS-P6-005,"Which MCP revision does @modelcontextprotocol/client 2.0.0 (OpenAI Agents JS optional dependency) negotiate, and does it accept 2026-07-28?",K3 with X5,K3 start,Package inspection of @modelcontextprotocol/client at the version pinned in openai-agents-js pnpm-lock.yaml,K3 MCP compatibility matrix,"docs/design/K3_tools_aci.md#f13 (client 2.0.0, dist.shasum 4dc18c983c7acb40040f08442123e3c5b88d6074: offers 2026-07-28 via server/discover under versionNegotiation auto or pin, else legacy up to 2025-11-25; Agents JS passes auto on its stdio server class)",satisfied
OBS-P9-001,"Which MCP revision do Hermes (Python mcp 2.3.0), Letta Code (@modelcontextprotocol/sdk 1.30.0) and goose (rmcp 3.4.1) negotiate, and does any accept the pinned 2026-07-28 revision?",K3 with X5,K3 start or next standards delta (X5),SDK version constants read in the published packages at those versions; delta-check output,REQ-POS-1116,"docs/design/K3_tools_aci.md#f13 (Hermes: mcp 2.3.0 accepts it, initialize-first with discover fallback or discover-first when configured stateless; Letta Code: sdk 1.30.0, no; goose: rmcp 3.4.1 knows it, goose selects Auto with 2026-07-28 preferred; delta-check INACCESSIBLE, constants read in packages)",satisfied
OBS-K1-005,"Under carved budgets and a depth cap, how heavy is the cost tail of code-mode with recursion, and do sub-calls ever exceed the declared overshoot?",E2,C1 (after K3's isolate),"Measured runs on long-context cases with >=3 replicates; p50/p90/p95 cost and overshoot records",H-K1-c; REQ-KRN-115 and REQ-KRN-127 acceptance,"Superseding row at K3 (2026-10-22): K3 contributed the isolate design and instrumentation (docs/design/K3_tools_aci.md §8.4 limits, §8.6 settle fields: nested calls, isolate ms, heap peak, interrupt cause) and REQ-KRN-442 to REQ-KRN-444; nothing measured; the measurement remains E2's",open
OBS-K3-001,"At what tool count or declaration size does deferral (native and client tool_search) improve task success or cost per success against loading every tool, per model family?",E2 with K3,C1 (after tool_search),"Paired runs at 10, 25, 50 and 200 tools (MCP fixtures), >=3 replicates per paid cell, matched budgets; surface digests and hydration events recorded",deferral.threshold default (REQ-KRN-426),E2,open
OBS-K3-002,"Does the edit variant (exact-unique, drift-tolerant-cascade, apply-patch) change verified success or edit-error rate per model family?",E2 with K3,C1,"Paired coding cases, >=3 replicates per paid cell, cascade winning-stage records and precondition failures per run",profile tool-surface debt records for edit variants (REQ-KRN-429),E2,open
OBS-K3-003,"What start-up, per-call and compute overhead does the QuickJS-WASM isolate add per code-mode cell on Node LTS, and is a V8 backend needed?",L7 with K3,C1 (isolate implementation),"Local measurement N>=5 per condition: worker start, stub round trip, CPU-bound script, memory peak; against a direct tool call",REQ-KRN-442 defaults; the C2 V8-backend decision,L7,open
OBS-K3-004,"What does intake (validate, repair, strict) and surface compilation cost per call and per step for 10, 50 and 200 tools?",L7 with K3,Build round 1,"Microbenchmark N>=5 on recorded proposals and registries",AC-K3-5 budget; T10 size claims,L7,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K3,elapsed_minutes,53,,actual,"K3 worker wall clock from brief read 2026-10-22T21:56:47Z to final checks 2026-10-22T22:49:27Z per docs/planning/work/K3/progress.md: prerequisite anchors 21:56-22:20Z interleaved with MCP spec, Tasks spec, package and pinned-code reads 21:59-22:20Z, five web fetches 22:16-22:17Z, then section-by-section writing with check-citations; no subagents (none available), builds, runs or spikes",2026-10-22T22:49:27Z
K3,inference_usd,,USD,not-measured,K3 worker session; no paid API calls; five unmetered web fetches and registry queries; host inference not metered; blank is unknown never zero,2026-10-22T22:49:27Z
```
