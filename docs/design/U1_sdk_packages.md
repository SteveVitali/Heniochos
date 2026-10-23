# U1 — SDK API and package architecture (library of parts)

**Stream:** U · **Kind:** design
**Researched:** 2026-10-23
**Author:** U1 worker (fresh context, `synthesize-spec mode=run`, wave 3)
**Ledger rows covered:** U1
**Allocated REQ range:** REQ-DX-100 … REQ-DX-199
**Pins:**
- Code read at the A2 pins (clones under `~/heniochos-audits/<owner>__<repo>`, each HEAD checked against the pin before reading): `vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636` (PIN-021), `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (PIN-016), `modelcontextprotocol/typescript-sdk@46d9c9921b6542e813c1ecc5f9fc964085e8e3bb` (PIN-069), `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (PIN-005), `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f` (PIN-001; Apache-2.0 outside `ee/`, nothing read under `ee/`), `VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70` (PIN-002), `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (PIN-020), `temporalio/sdk-typescript@dd05c44628df69585cca1f055135e6e4bf18b247` (PIN-053), `langchain-ai/langgraphjs@e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c` (PIN-032). No clone was created, fetched or moved.
- Published packages unpacked under `~/heniochos-audits/_packages/U1/` (outside the repository), `dist.shasum` in hex: `typebox@1.3.37` (`7006dc1bb4113c93d51d85689bf9054139c3033f`), `@standard-schema/spec@1.1.0` (`a79b55dbaf8604812f52d140b2c9ab41bc150bb8`), `zod@4.6.7` (`e806cf64a7f4e37635ce9f2f52c04c3766f75e5b`). Registry metadata only (no tarball read): `typebox@1.4.3` (`a859f3ea9694b2ec811b9bc298126ce98b05c4be`), `effect@4.0.6` (`d92f3cdc1c7bd240eac7142db17e649a3850135e`), and the version, licence, dependency count and publish time of `valibot`, `arktype`, `ajv`, `yaml`, `@microsoft/api-extractor`, `@changesets/cli`, `publint`, `@arethetypeswrong/cli` and `dependency-cruiser` (§2, F9 and F10).
- Web: Node.js v24.22.1 documentation, `https://nodejs.org/docs/latest-v24.x/api/modules.html` (sha256 prefix `7bee31721c351cec`) and `https://nodejs.org/docs/latest-v24.x/api/globals.html` (sha256 prefix `60601831bba4f77f`), both fetched 2026-10-23T01:35:45Z.
- Standards: none relied on beyond those the cited notes pin. JSON Schema 2020-12 is used as K3 already fixes it; MCP and ACP revisions stay with K3, H1 and H2.
- Accepted notes read at their anchors (not whole histories): K7 §0–§8 and the closing sections, `K7_artifacts/part-ownership.csv`; A3 §3.3, §5, §7.3, open questions and REQ-ARCH list, `A3_artifacts/parts.csv`; K1 §3.1–§3.4, §4.1–§4.6, §5.1–§5.12, §6.1, §9.4 and open questions; K2 §6.3, §7, §8.1–§8.5 and open questions; K3 §1, §9.2 and open questions; K4 §3.2–§3.7 and open questions; R2 §3.1–§3.5, §4, §5, §7.5–§8.5 and open questions; R3 §3.1–§3.5, §5.8, §8 and open questions; H1 F21, F22 and §3.1–§3.4; S3 §4.9 and open questions; E2 §3.3–§3.5 and open questions; L1 F17 and REQ-PLAT-100…112; A4 P-08 (one table row); P3 §4 (the seam-stability lesson, located by search). P1, P5, P6, P7, P9, P10, P11 and P12 were not re-read: where this note relies on them it says which accepted note or register row it read them through, and their incumbents' conventions were read at code level instead (F1–F6). The last row per finding id in `docs/planning/registers/findings.csv` was used throughout.

**Confidence overall:** medium-high for the API conventions and the versioning policy, which rest on code read at nine pins, three unpacked packages and the Node documentation; medium for the package graph, which is a design checked mechanically (`U1_artifacts/check-graph.mjs`) but not yet built; medium for the contract reconciliations, which are derivations over frozen notes that disagree.

---

## 0. Scope, method and how to read this

**Unit.** U1 owns the package graph and public API conventions of the library of parts (DECISIONS Q-20: "K7 and U1 own the composition model and package graph"), the `contracts` and `sdk` parts (K7 §7.1), and the versioning and deprecation policy for public seams (Q-21 G1-3). The brief asks two questions: (1) package boundaries and names, the dependency direction between parts, and the public API conventions (schemas, errors, cancellation, streams, promise style); (2) the standalone-adoption example for each part, and how the public API is versioned. Acceptance: the package graph is acyclic, and every part has an install-and-use example that does not import the kernel.

**Parts designed (meta-plan §8 depth).**
- **U1-A, the package graph** (§3): packaging rules, 51 packages over the 37 A3 parts plus two proposed parts, dependency direction, the acyclicity check, and what `contracts` may contain.
- **U1-B, public API conventions** (§4): module format, construction, schemas (the one-schema-source rule of OL-120), errors and results, cancellation, streams, promise style, naming.
- **U1-C, contract reconciliation** (§5): the cross-note conflicts that earlier acceptances routed to U1, each resolved or routed onward, with a disposition table for all 44 register rows that name U1.
- **U1-D, versioning and deprecation** (§6).
- **U1-E, standalone-adoption examples** (§7): one install-and-use example per non-composition part, none importing the kernel, plus the pairing fixture for OBS-K1-007.

§8 consolidates authority obligations, tiers, theses and outline obligations.

**Method.** Desk design over accepted notes at their anchors, plus primary reads where the notes left U1's questions open:
- incumbent SDK conventions at code level in nine TypeScript repositories, through two read-only subagents (one for `vercel/ai`, `openai/openai-agents-js`, `modelcontextprotocol/typescript-sdk` and `earendil-works/pi`; one for `mastra-ai/mastra`, `VoltAgent/voltagent`, `cloudflare/agents`, `temporalio/sdk-typescript` and `langchain-ai/langgraphjs`). The worker re-read at least three of each subagent's citations per repository before using any, and re-measured two counts itself (F4). Every code citation in this note was read by the worker;
- three published schema packages unpacked and read, registry metadata for eleven more (including `@sinclair/typebox`, the 0.x line), two Node.js documentation pages;
- two local measurements over program files: a census of TypeScript declarations across the eleven accepted design notes (F7) and the package-graph and example check with five mutants (F11).

No spike, no build, no paid call. Read windows come from `docs/planning/work/U1/progress.md`: accepted notes 2026-10-23T01:25:55Z–01:32:34Z; subagent reads 01:29:01Z–01:32:33Z (their own stamps); worker re-reads of code 01:34:30Z–01:43:22Z.

**How to read.** §1 answers the brief. §2 holds the evidence findings. §3–§7 are the design parts, each with the CONVENTIONS §3 body. Pseudo-signatures are TypeScript-flavoured sketches, not code. `@scope` stands for the npm scope L4 will fix (A3 open question 12).

**Confidentiality.** No proprietary prior-project material was used. Where a lesson echoes the landscape's carry-overs (one schema source, typed refusal), it rests here on public code or on a derivation written out in this note.

## 1. Summary

1. **Package graph (brief Q1; §3).** 51 packages over the 37 A3 parts plus two proposed parts (`strategies`, `documents`): 38 core packages (6 of them compositions), 12 satellites and 1 extension. Each part has one core package; satellites hold only third-party, native or vendor dependencies (`model-aisdk`, `sandbox-local`, `tools-mcp`, `hosting-claude`, …), and built-in-only variants sit behind subpaths (`@scope/ledger/sqlite`). Dependencies point one way: surfaces → compositions → satellites → core parts → `contracts`, in at most four layers. `contracts` is the only shared package and the only root. No part depends on a composition, and parts receive each other as injected seams, so the only part-to-part edges are satellite → core, engine adapter → `effects`, and, from C1 and C2, the three `documents` consumers and `distribution` → `trust`. C0 has 21 packages. The graph is acyclic at every tier: `U1_artifacts/check-graph.mjs` checks nine rules over `U1_artifacts/packages.csv`, passes, and fails on each of five injected violations (F11).
2. **API conventions (brief Q1; §4).**
   - **Schemas:** TypeBox is the one internal source, inside `contracts`; JSON Schema 2020-12 is generated by serialisation and is the public currency; adopters' schemas arrive as JSON Schema or Standard JSON Schema and are normalised once. Heniochos takes no zod dependency, and no schema library appears in public types (F2, F3).
   - **Errors:** expected failures are typed outcome values; thrown errors are reserved for construction refusals, contract violations and unrecoverable faults, and all are a branded, content-free `HeniochosError` with a `<part>/<code>` code (F5).
   - **Cancellation:** `signal?: AbortSignal` in a trailing options object (F1, F8).
   - **Streams:** `AsyncIterable` for events, `ReadableStream<Uint8Array>` for bytes (F1).
   - **Asynchrony:** plain promises, no Effect-TS (F9).
   - **Modules:** ESM only with no top-level await, `engines.node >=24.15.0` (F8). Construction is `createX(config, deps)` with no ambient context.
3. **Versioning (brief Q2; §6).** Independent semver per package. Breaking changes, including any loosening of a safety default, happen only in majors. Every deprecation carries a removal date at least six months out and is linted. Every entry point has a committed API report gated in CI. Record and document schemas are versioned separately (`heniochos/<name>@<major>`). An `sdk` release train names a tested set. Packages reach 1.0 when their conformance report is public (F6).
4. **Adoption examples (brief Q2; §7).** All 33 non-composition parts have an install-and-use example that imports no composition; 18 are illustrative pending their owners' APIs. The index is checked by rule R9. The OBS-K1-007 pairing fixture (hand-rolled loop against kernel on one case) is designed (§7.8) and re-owned to L7.
5. **Contract hub (§5).** Of the 44 register rows that name U1:
   - 39 are resolved, among them the full execution envelope in `RunSettings` and in the plan digest (FND-K7-018), plan-digest scope (E2 open question 9: adapter in, price and capability tables beside it), slot and knob naming, the `Assembly`-to-kernel adapter, one handle grammar, `capability@2`, capability-record additions, effect schemas and the run-lease placement;
   - 4 are partly resolved, with the remainder deferred to T3, X1, H3 or S6;
   - 1 (FND-R3-020) is routed to X3 without a U1 ruling.
   A census of the accepted notes found three genuine type conflicts (F7), which are routed to T3 and X1. Sixteen deviations from frozen sketches are listed for annotation (§5.13).
6. **Output.** Findings F1–F13; REQ-DX-100 … REQ-DX-180 (58 ids); two new observation obligations and one re-owned; no operator ruling needed.

## 2. Evidence findings

### F1 — Incumbent TypeScript agent SDKs converge on plain promises, `AbortSignal` cancellation and `AsyncIterable` streams; no published package of nine depends on Effect-TS

**Claim:** Across nine TypeScript agent and durable-execution SDKs read at their pins, cancellation is an `AbortSignal` passed in an options object (named `signal` or `abortSignal`) and merged with timeouts, streaming results are `AsyncIterable` (sometimes also a web `ReadableStream`), and asynchronous APIs are plain promises: none of 874 package manifests in the nine clones lists `effect` or an `@effect/*` package as a runtime dependency of a published package.
**Status:** VERIFIED
**Evidence class:** inspected-code; local-measurement
**Evidence:**
- Cancellation:
  - `vercel/ai@bc1a2e9879ce:packages/ai/src/generate-text/execute-tool-call.ts#L120-L139` (`mergeAbortSignals(abortSignal, toolTimeoutMs)` passed to the tool as `abortSignal`);
  - `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/core-internal/src/shared/protocol.ts#L108-L117` (`signal?: AbortSignal` in `RequestOptions`; an abort raises `AbortError`);
  - `cloudflare/agents@fc7f59fb00e7:packages/agents/src/streams/types.ts#L125-L131` (`signal?: AbortSignal` on reads);
  - `mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.types.ts#L569-L569` (`abortSignal`);
  - `VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/agent.ts#L4229-L4237` (an external `abortSignal` cascaded into an internal controller);
  - `temporalio/sdk-typescript@dd05c44628df:packages/activity/src/index.ts#L51-L52` (activities pass the context's `AbortSignal` on).
- Streams:
  - `vercel/ai@bc1a2e9879ce:packages/ai/src/util/async-iterable-stream.ts#L5-L5` (`AsyncIterable<T> & ReadableStream<T>`);
  - `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/result.ts#L303-L308` (`StreamedRunResult … implements AsyncIterable<RunStreamEvent>`);
  - `earendil-works/pi@22dc6c26f3c5:packages/ai/src/utils/event-stream.ts#L26-L41` (`EventStream<T, R> implements AsyncIterable<T>` with a final-result promise);
  - `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/stream.ts#L66-L68` (an iterable `ReadableStream`);
  - `mastra-ai/mastra@bb9afad45846:packages/core/src/stream/base/output.ts#L2-L2` (web streams from `node:stream/web`).
- No Effect: a scan of every `package.json` outside `node_modules` in the nine clones (874 manifests) for `effect` or `@effect/*` in `dependencies`, `peerDependencies` or `optionalDependencies` found two hits, both `"private": true`: an AI SDK example (`examples/ai-functions`, `effect` 3.21.3) and Cloudflare's documentation site (`site/agents`, `^3.21.4`). Command: a `find … -name package.json` loop with a `node -e` predicate, run 2026-10-23T01:44:23Z (progress.md).
**Retrieved:** 2026-10-23T01:34:30Z–2026-10-23T01:44:23Z (worker re-reads and the scan)
**Counter-evidence:** Ambient context is not universal hygiene: Cloudflare carries a fiber's `AbortSignal` in an `AsyncLocalStorage` (`cloudflare/agents@fc7f59fb00e7:packages/agents/src/index.ts#L511-L515`), and VoltAgent deprecated its `signal` option in favour of passing an `AbortController` (`VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/types.ts#L1086-L1093`). Effect may be used by non-agent TypeScript projects that Heniochos adopters also run; that is outside these nine.
**Implication for the spec:** §4.3 conventions C5–C7: `signal?: AbortSignal` in a trailing options object, `AsyncIterable` for event streams, plain promises, and no ambient context in parts.
**Outline delta:** EXTENDS landscape §5.6 (framework aversion) with an API-shape rule; CONFIRMS A3 F10 (library-shaped parts).

### F2 — The convergent public schema input is Standard Schema with a JSON Schema converter, normalised once; only pi uses TypeBox natively, and the JSON Schema targets differ

**Claim:** At least five of the nine SDKs accept schemas from several libraries through the Standard Schema interface and convert them to JSON Schema with `~standard.jsonSchema`, keeping zod as a peer or bundled fallback, while pi types its tools directly as TypeBox schemas; the conversion targets differ (`draft-2020-12` in the Agents SDK, `draft-07` in LangGraph), and `@standard-schema/spec` 1.1.0 defines `StandardJSONSchemaV1` with a caller-chosen target and recommends implementing `draft-2020-12`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/provider-utils/src/schema.ts#L82-L86` (`FlexibleSchema` = own `Schema` | lazy | zod | Standard Schema) and `vercel/ai@bc1a2e9879ce:packages/provider-utils/src/schema.ts#L160-L170` (a Standard Schema without JSON Schema conversion throws).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L1568-L1572` (`ZodObjectLike | StandardSchemaWithJSON | JsonObjectSchema`) and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/utils/standardSchema.ts#L84-L90` (`jsonSchema[io]({ target: 'draft-2020-12' })`).
- `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/core-internal/src/util/standardSchema.ts#L183-L206` (`~standard.jsonSchema` first, a zod 4 fallback with a warning, and a clear error for zod 3).
- `mastra-ai/mastra@bb9afad45846:packages/schema-compat/src/schema.types.ts#L36-L43` (`PublicSchema`: seven accepted forms, from zod to JSON Schema 7 and Standard Schema).
- `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/state/types.ts#L7-L25` (`SerializableSchema` requires both Standard Schema and Standard JSON Schema) and `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/state/adapter.ts#L10-L22` (`target: "draft-07"`).
- `earendil-works/pi@22dc6c26f3c5:packages/ai/src/types.ts#L754-L759` (`Tool<TParameters extends TSchema>`) and `earendil-works/pi@22dc6c26f3c5:packages/ai/src/utils/validation.ts#L1-L6` (validation through `typebox/compile`).
- `VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/providers/base/types.ts#L244-L245` (`ToolSchema = z.ZodType`, zod only).
- `npm:@standard-schema/spec@1.1.0:package/dist/index.d.ts#L78-L106` (`StandardJSONSchemaV1`, `input`/`output` converters, `Target = "draft-2020-12" | "draft-07" | "openapi-3.0" | …`, "strongly recommended" to support `draft-2020-12` and `draft-07`, "Libraries should throw if they don't support a specified target").
**Retrieved:** 2026-10-23T01:34:30Z–2026-10-23T01:35:29Z (code re-reads); package read 2026-10-23T01:34:24Z
**Counter-evidence:** Mastra's seven-form union shows the cost of accepting everything: a compatibility package per schema family. VoltAgent's zod-only API is simpler for its users. Standard JSON Schema leaves the target to the caller, so two consumers of one schema can see different JSON Schema.
**Implication for the spec:** §4.3 C3: at public edges Heniochos accepts a plain JSON Schema object or a `StandardJSONSchemaV1`, normalises it once to JSON Schema 2020-12 (K3's canonical form, K3 §1 item 1) and records only the normalised schema; it never takes zod or any schema library as a dependency.
**Outline delta:** EXTENDS OL-120 (the public schema currency is JSON Schema 2020-12).

### F3 — TypeBox 1.x builds JSON Schema values directly, has no runtime dependencies and validates plain JSON Schema up to 2020-12, but releases very often and does not implement Standard Schema; zod 4 implements Standard JSON Schema but is a converter, not a JSON Schema value

**Claim:** `typebox@1.3.37` is an MIT, ESM-only package with no `dependencies`, whose types "are JSON Schema fragments", whose JIT compiler "supports Draft 3 through to 2020-12" and "accepts TypeBox types as well as plain JSON Schema objects", and which does not expose `~standard`; it shipped 32 releases between 2026-08-02 and 2026-10-22, four of them (1.4.0–1.4.3) inside the 7-day floor at the time of reading; `zod@4.6.7` has no `dependencies` and implements the Standard JSON Schema converter.
**Status:** VERIFIED
**Evidence class:** inspected-code (published packages); official-docs (registry metadata)
**Evidence:**
- `npm:typebox@1.3.37:package/package.json#L1-L18` (MIT, `"type": "module"`, ESM `exports` only); a `node -e` read of the same file prints `dependencies: undefined, peerDependencies: undefined`.
- `npm:typebox@1.3.37:package/readme.md#L74-L74` ("TypeBox types are JSON Schema fragments … can be passed directly to any compliant validator"); `#L159-L159` (JIT compiler, Draft 3 to 2020-12, "alternative to Ajv"); `#L169-L169` (accepts plain JSON Schema objects); `#L199-L199` (tested against the official JSON Schema Test Suite); `#L334-L334` (1.x: "native JSON Schema 2020-12 support … ESM only").
- No `~standard` in any file of the unpacked `typebox@1.3.37` build (`grep -rl '~standard'`, 2026-10-23T01:34:24Z).
- Registry: `npm view typebox time` (2026-10-23T01:32:57Z): 1.3.10 on 2026-08-02 through 1.4.3 on 2026-10-22, 32 versions; `1.4.0` 2026-10-16T10:29Z, `1.4.3` 2026-10-22T05:39Z (unpacked size 1,570,470 bytes).
- `npm:zod@4.6.7:package/v4/core/standard-schema.d.ts#L86-L86` (`readonly jsonSchema: Converter`); its `package.json` has no `dependencies` (`node -e` read); unpacked size 6,148,944 bytes (registry).
**Retrieved:** 2026-10-23T01:32:46Z–2026-10-23T01:34:24Z
**Counter-evidence:** TypeBox's package `author` is one person (`sinclairzx81`, `npm:typebox@1.3.37:package/package.json#L10-L10`), and its cadence would make an unpinned dependency churn. Zod is far more familiar to TypeScript adopters (it is the peer or fallback in five of the nine SDKs, F2). Contributor counts and issue latency were not checked.
**Implication for the spec:** §4.3 C2: contract schemas are written once in TypeBox inside `contracts` and published as JSON Schema 2020-12 documents generated by serialising the values, with no conversion step; public signatures expose `JsonSchema`, never TypeBox types, so the library can be replaced without a breaking change; TypeBox is pinned exactly and admitted under L3's floor (open question 3).
**Outline delta:** EXTENDS OL-120 (single source, generated artefacts); EXTENDS L1 REQ-PLAT-105 (a high-cadence dependency named for L3).

### F4 — The two TypeScript platform incumbents grew a god-package that most of their packages depend on

**Claim:** `@mastra/core` declares 30 runtime dependencies and is a dependency or peer dependency of 141 of the 189 public package manifests in the Mastra clone (outside `ee/`, examples, templates and end-to-end tests), and `@voltagent/core` declares 44 runtime dependencies and is depended on by 27 of 35 public manifests (outside examples).
**Status:** VERIFIED
**Evidence class:** local-measurement; inspected-code
**Evidence:** Counts by a `find … -name package.json` loop with a `node -e` predicate that skips `private` or unnamed manifests and tests `dependencies` plus `peerDependencies` for the core package, run 2026-10-23T01:35:29Z (progress.md). Core manifests: `mastra-ai/mastra@bb9afad45846:packages/core/package.json#L903-L906` (start of 30 `dependencies`), `mastra-ai/mastra@bb9afad45846:packages/core/package.json#L935-L937` (peer `zod`), `mastra-ai/mastra@bb9afad45846:packages/core/package.json#L1004-L1006` (`node >=22.13.0`). Mastra's changesets config fixes core, server and deployers into one version group (`mastra-ai/mastra@bb9afad45846:.changeset/config.json#L6-L10`).
**Retrieved:** 2026-10-23T01:35:29Z
**Counter-evidence:** A shared core is what lets both platforms ship a coherent product quickly, and a subagent's count with different exclusions gave 127 of about 168 for Mastra; the ratio, not the exact figure, is the finding. FND-P3-004 (from P3's audit) records the other failure mode: forks of a loop SDK that lacked host seams.
**Implication for the spec:** §3.3 rules P2 and P6: Heniochos's one shared package (`contracts`) carries types, schemas and pure contract functions only, with one runtime dependency; mechanism lives in parts, and no part is required by another part except where §3.4 lists an implementation edge.
**Outline delta:** EXTENDS OL-024 and OL-036 (what "independently adoptable" excludes).

### F5 — Incumbents throw typed errors, and the most embedded SDKs brand them with a registry symbol so checks survive duplicated bundles

**Claim:** The AI SDK, the MCP SDK and Temporal mark their error classes with a `Symbol.for` brand and check identity through it rather than through prototype identity alone, the MCP SDK stating that two of its own packages bundle separate copies so plain `instanceof` fails; the Agents SDK and VoltAgent rely on `instanceof`, LangGraph on a string code union, and Mastra on `id`, `domain` and `category` fields.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `vercel/ai@bc1a2e9879ce:packages/provider/src/errors/ai-sdk-error.ts#L5-L30` (`Symbol.for('vercel.ai.error')`, "used in isInstance").
- `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/core-internal/src/errors/crossBundleBrand.ts#L1-L25` ("`@modelcontextprotocol/client` and `@modelcontextprotocol/server` each bundle their own copy … fails a prototype-identity `instanceof`"; brands under a `Symbol.for` registry symbol with a `Symbol.hasInstance` hook).
- `temporalio/sdk-typescript@dd05c44628df:packages/common/src/type-helpers.ts#L223-L229` (`SymbolBasedInstanceOfError`) and `temporalio/sdk-typescript@dd05c44628df:packages/common/src/failure.ts#L192-L206` (`ApplicationFailure` with `type`, `nonRetryable` and `category`).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/errors.ts#L19-L38` (abstract `AgentsError`, `name = new.target.name`, subclasses); `VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/errors/voltagent-error.ts#L31-L40` (`isVoltAgentError` is `instanceof`); `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/errors.ts#L5-L14` (`lc_error_code` union); `mastra-ai/mastra@bb9afad45846:packages/_internal-core/src/error/index.ts#L29-L34` and `mastra-ai/mastra@bb9afad45846:packages/_internal-core/src/error/index.ts#L82-L87` (`ErrorCategory` and `MastraBaseError` fields).
**Retrieved:** 2026-10-23T01:34:30Z–2026-10-23T01:35:29Z
**Counter-evidence:** Branding adds a hidden protocol every subclass must follow (the MCP file is long for that reason). Heniochos's accepted notes already return most expected failures as values (K1 `RunHandle.done` never rejects for a run-level reason, K1 §3.3; R2 `AppendError`, R2 §3.3; K3 `CallOutcome`), so fewer errors cross the boundary than in these SDKs.
**Implication for the spec:** §4.3 C4: one base `HeniochosError` with a stable `code`, the part, `retryable` and a cross-bundle brand checked by `HeniochosError.is()`; expected outcomes stay typed values.
**Outline delta:** EXTENDS A3 REQ-ARCH-122 (typed outcomes) to the thrown-error path.

### F6 — No incumbent publishes API reports or dates its deprecations; one documents a deprecation window, and they split between lockstep and independent versions

**Claim:** Of the nine SDKs, none publishes a machine-checked API report (Mastra runs API Extractor with `apiReport` disabled), only the MCP SDK documents a deprecation window ("at least one minor release before removal"), the AI SDK confines breaking changes to majors and uses `experimental_` names for unstable APIs, the Agents SDK treats a `0.Y` minor as breaking and versions its five packages in lockstep, pi enforces lockstep with a script, and the AI SDK and Cloudflare version packages independently; no `@deprecated` tag read names a removal version or date.
**Status:** VERIFIED (absence claims by the worker's own scans of the nine working trees; same-line limitation below)
**Evidence class:** inspected-code; official-docs (docs at pin); local-measurement
**Evidence:**
- Reports: `mastra-ai/mastra@bb9afad45846:packages/core/api-extractor.json#L3-L11` (`dtsRollup` enabled, `apiReport` disabled). A `find` for `api-extractor*.json`, `*.api.md` and `api-report*` outside `node_modules` in the nine working trees (2026-10-23T02:08:10Z) found only Mastra's two `api-extractor.json` files.
- Dated deprecations: a `grep` over `.ts` and `.mts` files outside `node_modules` (2026-10-23T02:08:18Z) counted 1,463 `@deprecated` tags across the nine trees; none names a removal version or date for the deprecated API on the tag's line (two lines carry a date, and both are the MCP protocol revision `2026-07-28` that removed a feature: `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/server/src/server/server.ts#L1036-L1036`, `mastra-ai/mastra@bb9afad45846:packages/core/src/tools/types.ts#L314-L314`).
- Windows and stability: `modelcontextprotocol/typescript-sdk@46d9c9921b65:VERSIONING.md#L16-L48` (what counts as breaking, including "Dropping support for a Node.js LTS version"; deprecation "for at least one minor release before removal"); `vercel/ai@bc1a2e9879ce:contributing/project-philosophies.md#L19-L24` (breaking changes only in a major) and `vercel/ai@bc1a2e9879ce:contributing/project-philosophies.md#L36-L37` (`Experimental_` / `experimental_` prefixes); `vercel/ai@bc1a2e9879ce:CONTRIBUTING.md#L118-L122` (patch changesets by default; a codemod for deprecations); `temporalio/sdk-typescript@dd05c44628df:CONTRIBUTING.md#L210-L210` (`@experimental` and `@internal`); `cloudflare/agents@fc7f59fb00e7:AGENTS.md#L22-L22` (`experimental/`, "no stability guarantees").
- Version groups: `openai/openai-agents-js@9687b544c8c8:.changeset/config.json#L1-L15` (one `fixed` group of five) and `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/release.mdx#L8-L27` (`0.Y.Z`, minor = breaking); `earendil-works/pi@22dc6c26f3c5:scripts/sync-versions.js#L4-L5` and `earendil-works/pi@22dc6c26f3c5:scripts/sync-versions.js#L29-L30` (lockstep check); `vercel/ai@bc1a2e9879ce:.changeset/config.json#L1-L10` and `cloudflare/agents@fc7f59fb00e7:.changeset/config.json#L8-L9` (`fixed: []`); `langchain-ai/langgraphjs@e0d15d6cab4a:.changeset/config.json#L11-L18` (one fixed group of three tooling packages).
- An undated tag: `VoltAgent/voltagent@72a46c76b450:packages/core/src/agent/types.ts#L1086-L1093` ("will be removed in a future version").
- Tooling exists under permissive licences (registry metadata, 2026-10-23T01:35:29Z): `@microsoft/api-extractor` 7.59.4 (MIT, 13 dependencies, 2026-10-06), `@changesets/cli` 3.0.3 (MIT, 21), `publint` 0.3.25 (MIT, 4), `@arethetypeswrong/cli` 0.18.5 (MIT, 7), `dependency-cruiser` 18.7.0 (MIT, 18; published 2026-10-19, inside the floor).
**Retrieved:** 2026-10-23T01:34:30Z–2026-10-23T02:08:18Z
**Counter-evidence:** The deprecation scan reads one line per tag, so a removal date written on a following JSDoc line would be missed. Absence of API reports does not show they are unneeded; it shows the incumbents rely on review. Lockstep is simpler to explain ("use matching versions") and is what three of the most-embedded SDKs chose.
**Implication for the spec:** §6: committed API reports per entry point with a CI gate, deprecations carrying a removal date, independent package versions with a release train manifest in `sdk`. P3 REQ-POS-325 already asks for the report and the dated window.
**Outline delta:** EXTENDS Q-21 G1-3 ("a dated deprecation policy") with mechanism.

### F7 — A census of the accepted design notes finds fourteen type names declared in more than one note, thirteen of them with different text, including three genuine conflicts

**Claim:** The eleven accepted design notes declare 252 distinct TypeScript type names inside their `ts` blocks; 14 names are declared in two or more notes and 13 of those differ: eight are later owners' refinements of a seed (A3's `Decision`, `DecisionPoint`, `EffectGate`, `LedgerEvent`, `LedgerReader`, `ModelClient`, `RunHandle`; R2's `Ledger` extended by R3), two are vocabulary versions (`CapabilityKind` and `CapabilityRequirement`, K3's `@1` against S3's `@2`), and three are conflicts: `UsageRecord` (H1 against K4), `Mediation` (H1's fourth value `inferred` against A3 and R2) and `Cell` (an experiment cell in E2, a code-mode execution cell in K3).
**Status:** VERIFIED
**Evidence class:** local-measurement
**Evidence:** `node docs/design/U1_artifacts/contracts-census.mjs docs/design/*.md`, run 2026-10-23T01:36:08Z, output `docs/design/U1_artifacts/contracts-census.csv` (stderr: `files=11 names=252 multi-note=14 conflicting=13`). The script and its regular expression are in the artifact; classification is by reading each pair at the cited lines (`K4:L477` and `H1:L414` for `UsageRecord`; `E2:L323` and `K3:L1500` for `Cell`).
**Retrieved:** 2026-10-23T01:36:08Z
**Counter-evidence:** The census only sees `interface` and `type` declarations at the start of a line inside `ts` fences; it misses differently named duplicates (K7's `KnobSpec` and K1's `KnobSchema`, FND-K7-020; K7's `RunSettingsSpec.budget` and K1's `ExecutionEnvelopePolicy`, FND-K7-018), which the register already records.
**Implication for the spec:** §5.11: every contract type has exactly one declaration site, in `contracts` or in its part; a CI census over the source fails on a second exported declaration of a contracts name (REQ-DX-123); the three conflicts get rulings or routes in §5.
**Outline delta:** EXTENDS OL-120 (drift fails the build) from schemas to type declarations.

### F8 — On the Node v24 floor, ESM-only packages load from CommonJS through stable `require(esm)` when they have no top-level await, and `AbortSignal.any` composes signals

**Claim:** The Node.js v24.22.1 documentation marks loading ECMAScript modules with `require()` as no longer experimental from v24.15.0 (unflagged since v22.12.0 and v20.19.0), only for modules that are "fully synchronous (contains no top-level await)"; `AbortSignal.any(signals)` exists since v20.3.0.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://nodejs.org/docs/latest-v24.x/api/modules.html`, section "Loading ECMAScript modules using require()", its history table ("v24.15.0 This feature is no longer experimental"; "v23.0.0, v22.12.0, v20.19.0 This feature is no longer behind the --experimental-require-module CLI flag") and its requirements list; `https://nodejs.org/docs/latest-v24.x/api/globals.html`, "Static method: AbortSignal.any(signals) Added in: v20.3.0, v18.17.0". Both pages titled "Node.js v24.22.1".
**Retrieved:** 2026-10-23T01:35:45Z
**Counter-evidence:** Bun and Deno interop for `require(esm)` was not checked (C1 conformance, Q-46). Five incumbents still publish a `require` condition beside `import` (`mastra-ai/mastra@bb9afad45846:packages/core/package.json#L19-L19`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/package.json#L19-L19`, `langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/package.json#L81-L81`, `VoltAgent/voltagent@72a46c76b450:packages/core/package.json#L66-L66`, `modelcontextprotocol/typescript-sdk@46d9c9921b65:packages/server/package.json#L28-L28`), so some adopters' tooling may still expect CommonJS.
**Implication for the spec:** §4.3 C1: packages are ESM-only with no top-level await, `engines.node` at `>=24.15.0` while v24 is the floor (Q-46), and timeouts compose with `AbortSignal.any`.
**Outline delta:** EXTENDS L1 REQ-PLAT-103 (ship compiled JavaScript) with the module format.

### F9 — Effect 4 is a three-week-old major with a 53 MB package, and putting an effect system in public signatures would make every adopter adopt its runtime

**Claim:** `effect` 4.0.0 was published on 2026-10-01 and 4.0.6 on 2026-10-22 (inside the 7-day floor at the time of reading), with an unpacked size of 53,470,246 bytes and no declared dependencies, and no incumbent agent SDK of the nine depends on it (F1); because an effect system's values (effects, layers, typed failure channels) appear in the signatures of every function that returns one, a part built on it could be adopted only by code that adopts the effect runtime, which is the framework shape production harnesses avoid.
**Status:** VERIFIED (registry facts); the adoption consequence is a derivation
**Evidence class:** official-docs (registry metadata); derivation
**Evidence:** `npm view effect version time dist.unpackedSize dependencies` (2026-10-23T01:32:46Z–01:44:23Z): 4.0.0 at 2026-10-01T03:11:28Z, 4.0.6 at 2026-10-22T17:47:13Z, 3.22.4 the last 3.x. Derivation: a public function typed `Effect<A, E, R>` must be run by the effect runtime (or wrapped at every call site); Heniochos parts are adopted by hand-rolled loops that own their control flow (A3 F10, citing the eleven-system study's finding that no production path imports an agent framework; K7 F1 cites P11 F3 for the same point), so a dependency that dictates control flow in signatures defeats standalone adoption.
**Retrieved:** 2026-10-23T01:44:23Z
**Counter-evidence:** Effect gives typed errors, structured concurrency and dependency injection that Heniochos re-specifies by hand (typed outcomes, `AbortSignal`, seam injection). A team already on Effect would find a native Effect API more natural; an adapter package can serve them (§4.2).
**Implication for the spec:** §4.3 C6: plain promises and synchronous pure functions; no effect system in public signatures; an Effect adapter is a possible community or C2 package, never a dependency of a part.
**Outline delta:** CONFIRMS OL-024 (parts are libraries, not a framework).

### F10 — Control strategies and the safe document loader each need a package of their own, because their consumers must not load the kernel or the composer

**Claim:** K1 makes strategies pure reducers that a hand-rolled loop can use without the kernel and that no strategy may import the kernel, and S3 asks that `authority` depend on `contracts` only while sharing K7's safe parser; neither fits an existing A3 part without breaking a standalone story, so U1 adds two packages, `strategies` (Harness) and `documents` (Foundation), and proposes both to X1 as parts.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:**
1. *Strategies.* K1 §4.5: "Strategies depend only on `contracts`, so a hand-rolled loop can use one without the kernel … Packaging (one package per strategy, or one `strategies` package) is U1's decision. K1 requires only that no strategy imports `kernel`." K7's S2 stage asserts that "no kernel or composition module" is loaded (K7 §6.4). A strategy exported from the `kernel` package would therefore fail S2 for the hand-rolled loop of K1 §4.5. `contracts` cannot hold it (types, schemas and seam interfaces only, A3 REQ-ARCH-113). A3's part map has no other Harness part whose adopters always want strategies.
2. *Safe loader.* K7 §5.3 fixes the parse rules (YAML 1.2 core schema, no tags, anchors, aliases or merge keys, duplicate keys rejected, size and nesting caps) and puts the loader in `compose`. S3 open question 14 asks for `authority` to "depend on `contracts` only" while its "policy loader shares K7's safe parser"; K4 REQ-KRN-324 makes harness profiles documents too. If the parser stays in `compose`, `authority` and `profiles` depend on the composer; if it moves to `contracts`, every adopter installs a YAML parser (`yaml` 2.9.1, ISC, no dependencies, registry metadata 2026-10-23T01:32:46Z).
**Retrieved:** 2026-10-23T01:27:10Z (K1); 2026-10-23T01:26:51Z (K7); 2026-10-23T01:30:30Z (S3)
**Counter-evidence:** Each new package costs a kit, an API report and a docs page (A3 F11 counter-evidence), and `strategies` is a C0 package, so the C0 package count grows (A3 F13). `documents` is C1 only. The alternative of one package per strategy multiplies that cost by five for no closure benefit, since strategies have no dependencies beyond `contracts`.
**Implication for the spec:** §3.6. `strategies` (owner K1, C0: `tool-loop`, `verify-retry`; the C1 families as subpaths) and `documents` (owner U1 with K7's rules, C1). X1 decides whether they become rows in `parts.csv` (open question 1).
**Outline delta:** EXTENDS A3 §5.3 (package boundaries) and K1 open question 3.

### F11 — The proposed package graph is acyclic at every tier, has depth four, every non-composition part has a kernel-free example, and the check that proves it rejects the five violations it is meant to catch

**Claim:** The 51 packages of `U1_artifacts/packages.csv` (38 core packages, of which 6 are compositions; 12 satellites; 1 extension) with 99 runtime edges form a directed acyclic graph at each tier (C0: 21 packages, 43 edges; C3: 51, 99), with `contracts` as the only root and at most four layers above it; every A3 part has a package; all 33 non-composition parts have an example in `adoption-index.csv` and none imports a composition; and the checker fails on an injected part-to-composition edge, a cycle through `contracts`, a C0 core part that takes a third-party dependency on a C1 package, an example that imports the kernel and a part with no example.
**Status:** VERIFIED
**Evidence class:** local-measurement
**Evidence:** `node docs/design/U1_artifacts/check-graph.mjs --examples docs/design/U1_artifacts/adoption-index.csv` at 2026-10-23T01:58:36Z and again after label-only edits to the two CSVs at 02:05:12Z and 02:07:18Z, output saved as `docs/design/U1_artifacts/check-graph.out.txt` ("examples: 33 rows covering 33 of 33 non-composition parts; compositions imported: 0"; "PASS: acyclic at every tier; rules R0-R8 and R9 hold"). Mutants on scratch copies (first run 2026-10-23T01:40:32Z, re-run after R9 was added at 01:58:43Z): `ledger → kernel` gave `R3 ledger (a part) depends on composition kernel`; `contracts → ledger` gave `R1 cycle` at every tier and `R2`; `tools → hosting` with an MCP client dependency gave `R5` (tier) and `R6` (third-party dependency in a core part); an example row importing `kernel` gave `R9 example for strategies imports composition kernel`; deleting the `verify` row gave `R9 part verify has no adoption example`. The rules are listed in §3.4 and §7.7.
**Retrieved:** 2026-10-23T01:40:26Z–2026-10-23T02:07:18Z
**Counter-evidence:** The check runs over a declared CSV, not over real manifests and import graphs, which do not exist yet. A real workspace can violate the graph through a deep import, a dynamic `import()` or a `devDependency` used at run time; REQ-DX-104 therefore asks L7 to run the same rules over the built packages' manifests and their per-entry-point import graphs.
**Implication for the spec:** §3.4 and §7.7; REQ-DX-103, REQ-DX-104 and REQ-DX-150.
**Outline delta:** Discharges the brief's two acceptance items (the graph is acyclic; every part has a kernel-free example) at design level; EXTENDS A3 REQ-ARCH-112.

### F12 — The plan digest should identify what Heniochos executes and configures, including the whole execution envelope and the model adapter, and leave tables of facts about the outside world beside it

**Claim:** K7's rule that the plan digest changes "exactly when behaviour-relevant inputs change" and its first rule ("code … any knob value … budget vector … model reference") imply that the full resolved execution envelope (guards, timeouts, retry, validation, steering, not only the budget) and the model adapter's implementation digest belong inside the plan, while price tables and capability snapshots, which are refreshed data about providers and models, are better recorded as binding digests beside the plan, as R2's `PlanBinding` and E2's `CellKey` already do.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:**
1. K7 §4.3 rule 1 lists code, knobs, slots, order, bound policy, profile, sandbox configuration, workspace manifest, budget vector, model reference and overlays; K7 F7's derivation requires the identifier to "differ when any behaviour-relevant input differs". K1 §5.3 shows guards, timeouts, retry, validation and steering change what a run does (each is a knob with an effect test, K1 §5.11). FND-K7-018 records that K7's `RunSettingsSpec` carries only `budget`, so those knobs are invisible to the plan digest today.
2. The adapter is code that renders every request (K4 §3.3 `AdapterIdentity.implDigest`); K7 rule 1 says code changes the digest; it is bound as a seam, not a slot, which is why K7's plan lists only `ModelRef`.
3. K4 §3.6: "A refresh produces a new table with a new digest. A run keeps the table it started with." Price records change accounting and admission (`refused/budget_unpriced`), not request bytes; capability records are "facts, not choices" (K4 §3.7). R2 §3.3 already carries `priceTable` and `capabilities` as separate binding digests in `PlanBinding`, and E2 §3.3 hashes both into `CellKey` (`CellKeyInputs.priceTable`, `.capabilities`, `.adapter`).
**Retrieved:** 2026-10-23T01:26:51Z (K7); 2026-10-23T01:27:10Z (K1); 2026-10-23T01:29:30Z (R2); 2026-10-23T01:30:01Z (K4); 2026-10-23T01:32:34Z (E2)
**Counter-evidence:** A capability snapshot can change behaviour indirectly (a `model/request` component may place cache markers only when the record says `explicit`). Keeping it outside the plan digest means two runs with equal plan digests can render differently if their snapshots differ; E2's `CellKey` covers that for experiments, and the snapshot digest is on every run header.
**Implication for the spec:** §5.1 and §5.2: `RunSettingsSpec.envelope` replaces `budget`, the resolved envelope is `ResolvedPlan.bindings.envelope`, the adapter identity joins `ResolvedPlan.bindings.model`, and price and capability tables stay binding digests outside the plan digest. Answers E2 open question 9; resolves FND-K7-018 for U1's part.
**Outline delta:** EXTENDS OL-032 (the harness factor's identity).

### F13 — An `Assembly` reaches K1's kernel through slot binders owned by the parts that own the slots, so the kernel, a hand-rolled loop and an experiment cell share one interface without the kernel depending on the composer

**Claim:** K7 requires one `Assembly` interface for the kernel, hand-rolled loops and experiment cells (AC-A5), while K1's `createKernel(def, parts, seams?)` takes typed parts and never an `Assembly`; the gap closes if the `Assembly` type lives in `contracts`, each slot-owning part exports a pure binder from an `Assembly` to the object K1 expects (`ContextAssembler`, `ToolRuntime`, validators), and the kernel adds `createKernelFromAssembly`, which calls those binders and then `createKernel`.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:** K7 §3.3 (`Assembly.slot`, `Assembly.chain`; "the kernel is one consumer"), K7 §3.11 AC-A5, K7 §3.4 (slot owners: K1 for `kernel/*`, K2 for `context/*`, K3 for `tools/*`, K4 for `model/request`, K6 for `verify/validator`); K1 §3.3 (`KernelParts { model, context, tools, validators?, strategy, guard }`, `HostSeams`); FND-K7-021. Binders belong with the slot owner because only the owner knows how its slot's fillers combine (for example K3's `tools/args` chain order, K3 §9.2 open question 10). The kernel is a composition and may depend on parts (A3 §5.1), so `createKernelFromAssembly` may import the binders; no part imports the kernel.
**Retrieved:** 2026-10-23T01:26:43Z–2026-10-23T01:27:10Z
**Counter-evidence:** A binder per slot owner adds a small public function to `context`, `tools`, `model` and `verify`; a single adapter in `compose` would be one function but would make `compose` know K1's types, which K7 §3.1 rules out ("nothing in `compose` calls into a loop it does not own").
**Implication for the spec:** §5.4 (the mapping table); REQ-DX-146.
**Outline delta:** EXTENDS K7 AC-A5 with the adapter.

---

## 3. Part U1-A: the package graph

### 3.1 Responsibility and boundary

U1-A decides which npm packages exist, which part each belongs to, which packages may import which, and what the one shared package (`contracts`) may contain. It does not decide the npm scope or the package names' final spelling (L4, Q-15), dependency admission and the release-age floor (L3, Q-6, Q-47), the test and CI infrastructure that enforces the rules (L7), distribution, signing and provenance (U5, S6), or any part's internals (each part's owner, K7 §7.1). A **part** is A3's unit of responsibility (`parts.csv`); a **package** is the unit of installation and versioning. A part has one core package and may have satellites.

### 3.2 Alternatives considered

| Option | Precedent | Verdict | Reason |
|---|---|---|---|
| A. One package (`@scope/heniochos`) with subpath exports | — | Rejected | Installing any part installs every vendor SDK and native helper; a hand-rolled loop that wants the ledger would carry the model providers. The god-package pattern grows from here (F4). |
| B. One package per A3 part, nothing else (A3 §5.3) | A3 F12 | Adopted as the base | Install closures match adoption units; conformance kits already run per part (K7 §6). |
| C. Merge parts into fewer packages (for example one Run-plane package) | Mastra's fixed core group (F4) | Rejected | Q-20 names the ledger and durable effects separately, and S-HR1 adopts `ledger` without `effects` or `budget` (K7 §6.6). The marginal cost of a package is release configuration, an API report and a kit, all shared tooling (§6). |
| D. Per-plane contract packages (`contracts-run`, `contracts-model`, …) | A3 open question 8 | Rejected | Seven packages to version in step for a few kilobytes of types; subpath exports give the same API-report granularity (§3.5). |
| E. A separate `compose-types` package for manifest and slot types | K7 F2 counter-evidence | Rejected | A `contracts/compose` subpath gives component-providing parts the types without the composer and without another package. |
| **F. B plus satellites: a part's third-party, native or vendor dependencies go to `<part>-<suffix>` packages; builtin-only variants go behind subpath exports** | AI SDK provider packages (K4 §3.2); A3 §5.3's `sandbox-<backend>` | **Chosen** | Core part packages stay free of third-party runtime dependencies, so an adopter's closure is the part plus `contracts` plus exactly the backends it chooses (F4, F11). |

### 3.3 Packaging rules

- **P1 One core package per part.** It is named after the part id (`@scope/ledger`). A **satellite** package `@scope/<part>-<suffix>` exists only to isolate a third-party npm runtime dependency (`model-aisdk`), a native binary (`sandbox-local`) or a vendor SDK (`hosting-claude`). Code that needs only a runtime built-in stays in the core package behind a subpath export (`@scope/ledger/sqlite` for `node:sqlite`, `@scope/model/wire` for `fetch`), so the default entry point never loads it.
- **P2 `contracts` is the only shared package.** Its runtime dependencies are TypeBox and `node:` built-ins; it performs no I/O, reads no clock, environment or randomness, and holds no mechanism (§3.5).
- **P3 Dependency direction.** Every package depends on `contracts`. A part depends on another part's package only for an *implementation edge* listed in `packages.csv`: a satellite on its core package, an engine adapter on `effects`, and, from C1, `compose`, `authority` and `profiles` on `documents` and `distribution` on `trust`. Compositions (`kernel`, `sdk`, `reference-agent`, `server`, `web`, `expose`) may depend on parts and on each other; **no part depends on a composition** (A3 REQ-ARCH-112).
- **P4 Seams are injected, not imported.** When a part calls another part's behaviour at run time (the effect gate writing to the ledger, the kernel asking the decision point), it receives a seam object typed in `contracts` through its constructor (K7 REQ-KRN-200). A3's `depends_on` column mixes seam and implementation dependencies; the package graph contains implementation edges only, which is why it is sparse (for example `effects` → `contracts` only, although R3 §3.5 says the gate "cannot exist" without a ledger: it receives the ledger's `RunWriter`, `LedgerReader` and `RunLease`).
- **P5 Tier removability.** An edge introduced at tier T points at a package of tier T or lower, so removing every package above T leaves a set that builds and passes its own acceptance suites. This restates Q-20 and O4 checklist item 4 in packaging terms (FND-A4-006); `documents@C1` in `compose`'s row is such a late edge.
- **P6 Third-party dependencies live in satellites.** A core part package has no third-party runtime dependency; the only exceptions are `contracts` (TypeBox) and `documents` (a YAML parser). Compositions may carry their own (a TUI, an HTTP stack).
- **P7 Vendor SDKs are optional peers.** An adapter satellite declares a vendor SDK as an optional `peerDependency`, never bundles it, and refuses at construction with a typed reason when it is absent. This keeps proprietary SDKs (K1 §3.2 records the Claude Agent SDK as proprietary) out of Heniochos's distribution; L3 rules on each (open question 3).
- **P8 One copy of `contracts` per install.** Every package declares `@scope/contracts` as a `peerDependency` at a caret range of its major (and a `devDependency` for its own tests), and a satellite declares its core part the same way, so an adopter's tree holds one copy and types unify. Errors stay recognisable across accidental duplicates through the brand of §4.3 C4.
- **P9 No install-time code.** No published package has `preinstall`, `install` or `postinstall` scripts. Native helpers ship as per-platform optional dependencies of `sandbox-local`, selected by their `os` and `cpu` fields, and are digest-checked before first use (L1 REQ-PLAT-109).
- **P10 `sdk` re-exports and composes; it adds no mechanism.** Its default compositions are definition documents and `RunSettings` (data, §7.6) plus the code that assembles them; a program that imports parts directly behaves identically (A3 REQ-ARCH-112; Q-21 G1-3).

### 3.4 The graph and the check that proves it acyclic

The machine-readable graph is [`U1_artifacts/packages.csv`](U1_artifacts/packages.csv) (package, part, layer, kind, adoption class, tier, Heniochos dependencies with their tier of introduction, indicative third-party dependencies, owner). The C0 slice, with the edges to `contracts` omitted (every package has one):

```mermaid
flowchart BT
  contracts["contracts (types, schemas, pure contract functions)"]
  subgraph PARTS["C0 parts (each depends only on contracts)"]
    ledger; effects; budget; model; sandbox; authority; context; tools; instructions; verify; strategies; evals; compose; testkit
  end
  modelaisdk["model-aisdk (satellite)"] --> model
  sandboxlocal["sandbox-local (satellite)"] --> sandbox
  toolsmcp["tools-mcp (satellite)"] --> tools
  kernel(["kernel (composition)"]) --> budget
  kernel --> context
  kernel --> tools
  sdk(["sdk (composition)"]) --> PARTS
  sdk --> modelaisdk
  sdk --> sandboxlocal
  sdk --> toolsmcp
  sdk --> kernel
  refagent(["reference-agent (composition)"]) --> sdk
  PARTS --> contracts
```

| Tier | Packages | Edges | Depth | Added at this tier |
|---|---|---|---|---|
| C0 | 21 | 43 | 4 | `contracts`, `compose`, `testkit`, `ledger`, `effects`, `budget`, `model`, `model-aisdk`, `sandbox`, `sandbox-local`, `authority`, `context`, `tools`, `tools-mcp`, `instructions`, `verify`, `strategies`, `kernel`, `evals`, `sdk`, `reference-agent` |
| C1 | 44 | 90 | 4 | `documents`, `ledger-postgres`, `model-gemini`, `profiles`, `sandbox-<backend>`, `egress`, `authority-cedar`, `trust`, `identity`, `tools-mcp-serve`, `tools-codemode`, `hosting`, `hosting-claude`, `hosting-codex`, `hosting-acp`, `subagents`, `workflows`, `trace`, `experiments`, `interop`, `server`, `web`, `expose` |
| C2 | 49 | 97 | 4 | `scheduler`, `engine-<name>`, `ifc`, `improve`, `distribution` |
| C3 | 51 | 99 | 4 | `fleet`, `shared-state` |

**Layers** (longest dependency path from `contracts`, from `check-graph.out.txt`): layer 0 `contracts`; layer 1 every core part package; layer 2 satellites, `kernel`, and from C1 the three `documents` consumers; layer 3 `sdk` (and `authority-cedar`); layer 4 `reference-agent` and `server`. Dependency direction is strictly downward: surfaces → compositions → satellites → core parts → `contracts`.

**The check** (`U1_artifacts/check-graph.mjs`, F11) enforces, at each tier:

| Rule | Statement | Source |
|---|---|---|
| R0 | Every dependency names a package in the graph, and no edge predates its package's tier | P5 |
| R1 | The graph is acyclic (Kahn's algorithm per tier) | brief acceptance; A3 REQ-ARCH-112 |
| R2 | `contracts` depends on no Heniochos package | P2 |
| R3 | No part depends on a composition | P3; Q-20 |
| R4 | A satellite depends on its part's core package | P1 |
| R5 | An edge introduced at tier T targets a package of tier ≤ T | P5 |
| R6 | No core part package has a third-party runtime dependency, except `contracts` (TypeBox) and `documents` (YAML) | P6 |
| R7 | Every non-composition package depends on `contracts` directly | P2, P8 |
| R8 | Every A3 part has at least one package; parts added beyond A3 are listed | A3 `parts.csv` |
| R9 | Given the example index: every non-composition part has an example, every example imports a package of its own part, and no example imports a composition | brief acceptance; §7.7 |

Run at 2026-10-23T02:07:18Z it passes; five injected violations each fail it (F11). In CI the same rules run over the built packages' `package.json` files, every entry point's import graph and `devDependencies` (REQ-DX-104), which is what K7's S0 stage checks per part (K7 §6.4).

### 3.5 `contracts`: what it holds, how it is cut, how it stays small

**Contents.** Three kinds of export, nothing else:
1. **Types** for every seam, record and document that crosses a package boundary.
2. **Schemas**: TypeBox values for every shape that is recorded on the ledger, exchanged over a process boundary or written in a document, from which the JSON Schema files are generated (§4.3 C2). Payload schemas of a part's event kinds live here, under the plane subpath, owned by that part's contract owner through code-ownership rules: "contracts hosts, owners own". This lets `trace`, `evals` and hand-rolled loops decode any kind without importing the producing part (R2 §3.1 keeps payload semantics with each owner).
3. **Pure contract functions** whose result two implementations must agree on: `canonicalize` (RFC 8785 JCS over I-JSON) and `digest` (R2 F14), `keyedDigest` given a key (R2 §4.3), `idempotencyKey(runId, effect)` (R3 §4.4), `planDigest(plan)` (§5.2), schema-id parsing and comparison, and the type guards `isRefusal` and `HeniochosError.is`. Each is total, synchronous and deterministic, uses `node:crypto` at most, and ships conformance vectors (L7).

**Admission rule.** A type enters `contracts` only if it appears in a seam signature, a ledger payload, a document schema or a process-boundary message that two packages without a dependency between them both use. A part's own configuration type stays in the part.

**Subpaths** (one API report each, §6):

| Subpath | Holds (examples) | Tier |
|---|---|---|
| `@scope/contracts` | ids, `Digest`, `Instant`, `JsonSchema`, `Result`, `Refusal`, `HeniochosError`, the pure functions, extension-prefix helpers | C0 |
| `/run` | `LedgerEvent`, `EventDraft`, `RunHeader`, `PlanBinding`, `EventSink` and `RunWriter` (§5.5), `LedgerReader`, `Ledger`, `RunLease`, `EffectGate` and its records, `BudgetVector`, `BudgetDimension`, `Ceiling`, `ExecutionEnvelopePolicy`, `ExecutionGuard`, `BudgetMeter`, `TerminalOutcome`, `Cause`, `Mediation`; payload schemas of `ledger.*`, `effects.*`, `budget.*`, `kernel.*` | C0 |
| `/model` | `ModelClient`, `ModelRequest`, `ModelEvent`, `StopReason@1`, `ModelErrorClass@1`, `UsageRecord`, `CostRecord`, `PriceRecord`, `PriceTable`, `ModelCapabilities`, `CallEstimate`, `CacheDirective`; `model.*` payloads | C0 |
| `/compute` | `ExecHandle`, `Command`, `ExecOptions` (with `authorization`), `ExecResult`, `SandboxLauncher`, `ComputeFence`; `sandbox.*` payloads | C0 |
| `/authority` | `DecisionPoint`, `ProposedEffect`, `DecisionContext`, `Decision`, `Authorization`, `CapabilityKind` and `CapabilityRequirement` (`heniochos/capability@2`), `EffectClass`; `authority.*` payloads | C0 |
| `/harness` | `Participant`, `RunSpec`, `RunEnv`, `RunHandle`, `PrincipalInput`, `ControlStrategy`, `Directive`, `Observation`, `StrategyBinding`, `ContextAssembler`, `ToolRuntime`, `ToolDefinition`, `CallOutcome`, `HandleKind`, `HandleBinding`, `Validator`, `ForeignHandle`, `AdapterId`; `context.*`, `tools.*`, `verify.*`, `hosting.*` payloads | C0 (hosting types C1) |
| `/compose` | `SlotKey`, `SlotKind`, `SlotContract`, `Ordering`, `KnobSpec`, `ComponentManifest`, `Component`, `Assembly`, `ComponentIdentity`, `ComponentInstance`, `ResolvedPlan`, `Placement`, `Issue`, the definition envelope and `DocKind`, the slot-key constants; `compose.*` payloads; `heniochos/component-host@1` messages | C0 (documents and component host C1) |
| `/coordination` | `Spawner`, `ChildRunSpec`, workflow and child-run records | C1 |
| `/measurement` | `Scorer`, `Score`, `Case`, `TrialRecord` (C0); `CellKeyInputs`, experiment records (C1) | C0 / C1 |

**Answers.** A3 open question 8 (how small can `contracts` stay) and K7 open question 8 (where manifest and slot types live): manifest, slot, ordering and knob types live in `contracts/compose`, not in a separate package; the six component-providing parts (`context`, `tools`, `instructions`, `verify`, `profiles`, `improve`) drop `compose` from their dependencies (K7 F2 accepted; X1 re-syncs `parts.csv`). Size is controlled by the admission rule, by the rule that schemas and contract functions only (never mechanism) may live here, and by per-subpath API reports that make every addition a reviewed diff; no numeric cap is set, because a cap would push shared types back into parts and recreate the cross-part imports P4 forbids.

### 3.6 The two packages U1 adds

| Package | Layer | Class | Tier | Depends on | Owner | Why (F10) |
|---|---|---|---|---|---|---|
| `strategies` | Harness | standalone, component package | C0 (`tool-loop`, `verify-retry`); C1 subpaths `plan-execute`, `state-graph`, `code-mode` | `contracts` | K1 | Hand-rolled loops use strategies without loading the kernel (K1 §4.5); one package with a subpath per family, since strategies share no dependencies beyond `contracts` |
| `documents` | Foundation | foundation | C1 | `contracts`; a YAML parser | U1 (rules: K7 §5.3) | One safe loader for every document kind: definitions (`compose`), policies (`authority`), harness profiles (`profiles`), and any later kind; `authority` keeps a dependency on neither `compose` nor a parser at C0 (S3 open question 14) |

`documents` exports `load(bytes, { kinds })` → `Result<DefinitionDocument, Issue[]>` with K7's parse and envelope rules, and a registry of body schemas per `DocKind` that each owning part contributes from `contracts`. It evaluates nothing (K7 REQ-KRN-209).

### 3.7 Data model and ledger events

U1 adds no event kind. Packaging facts reach the ledger through existing fields: `ProducerRef.version` (R2 §3.3) is the producing package's version; `ComponentIdentity.implDigest` (K7 §4.3) is read from install metadata, written `sha512:<hex>` when it comes from the registry's integrity string (re-encoded from base64, CONVENTIONS §8.1's hex rule) and `sha256:<hex>` for a locally packed build; `AdapterIdentity` (K4 §3.3) has the same form. The `sdk` release manifest (§6.2 V6) is a structural artifact whose digest a deployment may record.

### 3.8 State transitions

The lifecycle that matters for packages is a public symbol's stability, specified in §6.3. A part's packaging changes in one direction only: a dependency that would break P6 moves the code that needs it into a new satellite (a minor release of the core package, since the core's public API does not change), never the reverse.

### 3.9 Producers and consumers

Producers: each part's contract owner writes its package; U1 owns `contracts` (with K7 for `/compose` and R2 for `/run`), `documents` and `sdk`. Consumers: adopters (Q-21 G1-1), compositions, L7's CI (the graph and census checks), U5 (distribution metadata), U6 (docs generated from the API reports and §7's examples), O4 (checklist item 4).

### 3.10 Failure and recovery

| Failure | Behaviour |
|---|---|
| A part imports a composition, or creates a cycle | CI fails (R1, R3); nothing publishes |
| Two majors of `contracts` in one install (peer conflict ignored) | Type errors at compile time; at run time `HeniochosError.is` still works through the brand, and each part's constructor checks the `contracts` major it was built against and refuses with `contracts/version_mismatch` |
| An optional vendor peer is absent | The satellite's constructor refuses with a typed reason naming the peer (P7); nothing else changes |
| A native helper for the platform is absent | `sandbox-local` refuses with S1's typed reason (Q-41: fail closed), never runs unsandboxed |
| A core part needs a new third-party dependency | It moves into a satellite (§3.8) |

### 3.11 Authority and security obligations

- No install-time code (P9); no network access, environment read or file read at import time in any package (a module's top level only defines values, §4.3 C1).
- Vendor SDKs are never bundled (P7), so their licences and their code stay outside Heniochos's artifacts; L3 admits each.
- `contracts` holds no credential type that can carry a value: `CredentialHandle` and secret references are opaque handles (K4 §3.3; K7 §5.4).
- Package provenance, signatures and the admission of third-party component packages are S6's and U5's.

### 3.12 Resource expectations

C0 has 21 packages against A3's 17 C0 parts; the four extra are `model-aisdk`, `sandbox-local`, `tools-mcp` (satellites the C0 parts already needed) and `strategies`. Each package costs an API report, a kit and a docs page, all generated or run by shared tooling; L1 measured a Turborepo cache hit at 160 ms against 1.42 s cold for its trial workspace (L1 F17). No figure for 21 packages was measured.

### 3.13 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-U1-A1 | The package graph check passes over the built workspace manifests and per-entry-point import graphs at each tier, and fails on each of the five mutants of F11 | fixture-verified (C0) |
| AC-U1-A2 | With every package above C0 removed from the workspace, the C0 set builds and its kits pass | fixture-verified (C0) |
| AC-U1-A3 | `contracts` has no runtime dependency except TypeBox; its modules perform no I/O at import or call time (static check plus a sandboxed import test with network and filesystem denied) | fixture-verified (C0) |
| AC-U1-A4 | An install of `@scope/ledger` alone resolves to `ledger`, `contracts` and TypeBox, with no other Heniochos or third-party package | fixture-verified (C0) |
| AC-U1-A5 | No published package contains an install script | fixture-verified (C0) |

### 3.14 Tier hypothesis, build round and theses

C0 (build round 1): the 21 C0 packages, the graph and census checks, peers and ESM packaging. C1 and later add packages as their parts land; nothing in the graph forces a C1 package into C0. Theses: **T7 supports** (structurally: every non-composition package has `contracts` as its only required Heniochos dependency, which is the standalone precondition); **T10 weakens mildly** (four more C0 packages than A3's part count, though three of them only isolate dependencies the C0 parts already needed); T9 not touched.

---

## 4. Part U1-B: public API conventions

### 4.1 Responsibility and boundary

U1-B fixes the conventions every public entry point follows: module format, construction, schemas, errors and outcomes, cancellation, asynchrony, streams, naming and data shapes. Owners design their parts' APIs inside these conventions; U1 does not design any part's semantics. The conventions bind the reference agent as much as third parties, because the product is built only on public APIs (Q-21 G1-3).

### 4.2 Alternatives considered

| Topic | Options | Verdict | Reason |
|---|---|---|---|
| Schema source | (a) zod as source and public type; (b) TypeBox as the one source inside `contracts`, JSON Schema 2020-12 as the public currency, Standard JSON Schema accepted at edges; (c) hand-written JSON Schema files with generated TypeScript types; (d) Effect Schema; (e) no internal library, Ajv for validation | **(b)** | TypeBox values *are* JSON Schema, so the published schema is the source serialised, not a conversion (F3); zero runtime dependencies; one validator for Heniochos's and foreign (MCP) schemas up to 2020-12 (F3; K3 fixes JSON Schema 2020-12 as canonical). (a) makes a 6 MB converter library a dependency of every adopter and produces JSON Schema by conversion (F3); (c) adds a code generator and loses inference ergonomics; (d) brings the Effect runtime (F9); (e) needs a second artifact for types and Ajv 8.20 has four dependencies (registry). |
| Schema input from adopters | zod only (VoltAgent); a union of seven forms (Mastra); Standard JSON Schema plus raw JSON Schema (AI SDK, Agents SDK, MCP) | **Standard JSON Schema or raw JSON Schema** | The interface is vendor-neutral, 4 KB of types, and every library that implements it can be used without Heniochos depending on it (F2). |
| Errors | throw everywhere (all nine incumbents, F5); `Result` everywhere; **typed domain outcomes for expected failures, thrown `HeniochosError` for construction refusals, contract violations and unrecoverable infrastructure faults** | **the last** | The accepted notes already make expected failures values (K1, R2, K3, R3); construction refusals are configuration errors best surfaced at once (K7 REQ-KRN-201 requires them typed, not necessarily returned). |
| Cancellation | `AbortSignal`; cancellation tokens; Temporal-style scopes | **`AbortSignal`** | The platform primitive, used by eight of nine incumbents (F1) and already in K3, K4 and R3 signatures. Scopes serve Temporal's deterministic workflow sandbox, which Heniochos does not have. |
| Streams | `AsyncIterable`; web `ReadableStream` only; Node streams; event emitters; observables | **`AsyncIterable` for events, `ReadableStream<Uint8Array>` for bytes** | Pull-based, portable to Bun and Deno, already the shape of every streaming seam in the accepted notes (A3 `ModelClient.stream`, R2 `LedgerReader.events`, H1 `ParticipantSession.events`) (F1). |
| Promise style | plain promises; Effect-TS; observables | **plain promises** | F9. An Effect adapter can wrap parts from outside; no part depends on it. |
| Module format | dual ESM and CommonJS (five incumbents); ESM only | **ESM only, no top-level await** | `require(esm)` is stable on the v24 floor for synchronous modules (F8); one build per package halves the packaging surface. |

### 4.3 The conventions

**C1 Module format and runtime.**
- `"type": "module"`; an explicit `exports` map with named subpaths only (no wildcards, no `./internal`, no deep paths), each with a `types` condition; compiled JavaScript plus `.d.ts`, never runtime type stripping (L1 REQ-PLAT-103); `"sideEffects": false`.
- No top-level await, so CommonJS adopters can `require()` every entry point on the floor (F8).
- A module's top level only defines values: no I/O, no environment or clock reads, no global registration.
- `engines.node` is `>=24.15.0` while v24 is the floor (Q-46), raised only when an LTS line reaches end of life, which is a major release (§6).
- Core parts use only `node:` built-ins and web-standard globals (L1 REQ-PLAT-101); no `Bun.*` or `Deno.*`.
- No ambient context: parts do not use `AsyncLocalStorage`, `async_hooks` or `diagnostics_channel` for correctness. Run identity, signals and seams are passed explicitly. These are the APIs Bun marks partial (FND-L1-011) and the pattern Cloudflare uses for fibers (F1 counter-evidence).

**C2 One schema source per contract (OL-120).**
- Every recorded, exchanged or documented shape has exactly one TypeBox definition, in `contracts` (or, for a part's private configuration, in that part). The TypeScript type is derived from it (`Static`), never written twice.
- The build emits one JSON Schema 2020-12 file per schema by serialising the value, under `schemas/<name>.<major>.json` in the package, each with an `$id` naming its schema id (`heniochos/<name>@<major>`; the URL host waits for L4's name).
- The generated files and the API reports are committed; CI regenerates both and fails on any difference (drift fails the build).
- Public signatures speak `JsonSchema` (a plain object type), never TypeBox types, so TypeBox stays an implementation detail of `contracts` and can be replaced without a breaking change (F3 counter-evidence).

**C3 Schemas supplied by adopters.**
- Where an adopter supplies a schema (tool parameters, structured outputs, a component's knob schema), the API accepts `SchemaInput = JsonSchema | StandardJSONSchemaV1`.
- It is normalised once, at registration, to JSON Schema 2020-12 through `~standard.jsonSchema.input({ target: 'draft-2020-12' })`; a library that cannot produce that target yields a typed refusal `schema_unconvertible` (the specification tells libraries to throw, F2).
- From then on the normalised JSON Schema is the canonical schema: what the model sees, what K3's strict stage validates and what is digested and recorded (K3 REQ-KRN-413).
- If the adopter's object also implements Standard Schema's `validate`, it may run after JSON Schema validation as an extra *rejecting* check; its output value is discarded, because a call that validates is never altered (K3 F4 as corrected by FND-K3-023).
- Heniochos never depends on zod or any other schema library; the Standard Schema interfaces (MIT) are vendored into `contracts`, as the MCP SDK does.

**C4 Errors and outcomes.**
- *Expected failures are values of the operation's own type:* `TerminalOutcome` (K1 §6.1; `RunHandle.done` never rejects for a run-level reason), `CallOutcome` and `EffectOutcome` (K3, R3), `Decision` (S3), `AppendError` (R2), the model stream's terminal event (K4), `Issue[]` from validation and compilation (K7). Where no domain type exists, the shape is `Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`.
- *Thrown errors* are reserved for three cases: a constructor refusing its configuration or a missing seam (`RefusedError`, carrying the typed `Refusal` of K7 REQ-KRN-201: code, reason, path); a caller breaking a documented precondition (`ContractViolation`); and an infrastructure fault in an operation that has no outcome type to carry it.
- Every thrown error is a `HeniochosError` with a stable `code` (`<part>/<code>`), `part`, `retryable` and `cause`, branded with `Symbol.for('heniochos.error')` and checked with `HeniochosError.is(x)`, so the check works across duplicated copies (F5; P8).
- Messages and `toJSON()` never contain captured content (prompts, tool arguments or outputs, command lines, file contents): those go to the content store by reference, so error text is safe to log (R2 F18: "Heniochos classifies error bodies, command lines and outputs as content").
- A part never converts an unexpected throw from an injected seam into success: the composer and the kernel already map seam throws to typed failures (K7 §3.8; K1 §3.3 `seam_fault`).

**C5 Cancellation and deadlines.**
- Every operation that waits on I/O, a process, a model or a human takes `signal?: AbortSignal` in a trailing options object (the name used by K3, K4, R3, MCP and pi; F1). Deadlines are `timeoutMs` or an absolute `deadline`, combined internally with `AbortSignal.any` (F8).
- On abort, an operation with an outcome type settles with its cancelled variant (`failed{aborted}` for a model stream, `cancelled` for a tool call, `abandoned` for an undispatched effect); any other operation rejects with `signal.reason` unchanged (a `DOMException` named `AbortError` by default), never with a `HeniochosError`, so callers can recognise their own abort.
- In-process abort is cooperative; hard stops belong to the sandbox (K1 §5.8; K3 F7's `stop: 'hard' | 'cooperative'`).

**C6 Asynchrony.**
- Plain promises and `async` functions for I/O; synchronous, total, pure functions for decisions and folds (`strategy.decide` and `reduce`, `guard.admit`, `digest`, `validate`, `compile`).
- No effect system in any signature (F9), no callbacks except observer registration, which returns an unsubscribe function.
- A long-lived handle has `close(): Promise<void>` (idempotent; the contract) and implements `Symbol.asyncDispose` where the runtime defines it (a convenience, not relied on).

**C7 Streams.**
- Event streams are `AsyncIterable<T>`; byte streams are web `ReadableStream<Uint8Array>`; no Node stream or event emitter appears in a public type.
- A stream that ends with a terminal event says so in its element type and emits exactly one (K4 §3.3).
- Ending iteration early (`break`, `return()`) releases what the stream owns: it aborts a model call for `ModelClient.stream`, and only unsubscribes for `LedgerReader.subscribe`; the owner is stated in each API's documentation.
- Backpressure is pull: producers do not buffer unboundedly ahead of the consumer.

**C8 Construction.**
- Every part is created by `createX(config, deps)` or, where opening needs I/O, `openX(config, deps): Promise<X>`. `config` is JSON-compatible data validated against the part's published schema, so the same configuration can come from a document; `deps` holds objects: seams, backends and component instances (K7 REQ-KRN-200). Accepted notes' factory sketches with another argument shape (K1's `createGuard(p, meter, sink?, clock?)`, R3's `createEffectGate({ writer, reader, lease, … })`, H1's `createHostedParticipant(adapter, host)`) take this form when written as code (DU1-16).
- No part reads environment variables, files or global registries to find configuration or collaborators. Compositions (`sdk`, `reference-agent`, `server`) may offer `fromEnv()` helpers.
- Clocks, id sources and randomness are injectable (`clock?`, `ids?`, `random?`) for deterministic fixtures, with real defaults.
- A missing required seam or invalid configuration throws `RefusedError` at construction; no permissive default is ever substituted (K7 REQ-KRN-201; K7 §3.3 quotes P12 F3: "parts fail closed when configuration is missing").

**C9 Names and identifiers.**
- Packages are named after part ids under one scope; satellites `<part>-<suffix>`. Exports: `createX` and `openX` factories, nouns for seams (`DecisionPoint`, `RunWriter`), `isX` guards.
- Field names are lower camelCase in TypeScript, JSON and YAML documents. The spelling of a closed vocabulary's values is fixed by its owner and versioned by the vocabulary id (budget dimensions stay K1's snake_case identifiers, used as record keys: `budget: { steps: 60, cost_usd: 2 }`); X1 lints vocabularies.
- Identifier grammars: event kinds `<part>.<noun>.<verb>` (A3 REQ-ARCH-121); schema and vocabulary ids `heniochos/<name>@<major>`; slot keys `<part>/<name>@<major>` (§5.3); component kinds `<package>#<export>` (K7 §3.3); error codes `<part>/<code>`; deprecation codes `HENIOCHOS_DEP_<nnnn>` (§6). The `_` prefix is reserved for third-party extensions throughout (A3 §7.3).

**C10 Data across boundaries.**
- Records crossing a package, process or storage boundary are plain I-JSON objects (no class instances, `Date`, `Map`, `bigint` or `undefined`-as-value), so they canonicalise and digest identically everywhere (R2 F14 and D12: positions are numbers below 2^53).
- Absence is explicit: `'unknown'` and `'not-enforced'` are values, never `0`, `null` or an omitted key that means something (A3 REQ-ARCH-107; K1 §5.3).
- Durations are milliseconds with an `Ms` suffix; money is `{ amount, currency }` or a field ending `Usd` (K4 `CostRecord`); instants use R2's `Instant`.
- Classes appear only for handles with behaviour.

**C11 Output channels.** Parts never write to standard output or error. Facts go to the ledger through the injected sink; diagnostics go to an optional injected `diagnostics?: (d: Diagnostic) => void`; deprecation warnings go through `process.emitWarning` with type `DeprecationWarning` and the code of C9, once per process (§6).

### 4.4 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// @scope/contracts — the convention types every part uses
type JsonSchema = { readonly [k: string]: JsonValue }                // JSON Schema 2020-12 object; the public schema currency (C2)
type SchemaInput = JsonSchema | StandardJSONSchemaV1                 // vendored Standard Schema interface (C3)
declare function normalizeSchema(s: SchemaInput): Result<JsonSchema, Refusal>   // target 'draft-2020-12'; 'schema_unconvertible' on failure
declare function validator(s: JsonSchema, o?: { trust: 'admitted' | 'untrusted' }): (v: unknown) => Result<unknown, Issue[]>
                                                                     // 'untrusted' never generates code (§4.7)
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }
type Refusal = { kind: 'refused'; code: string; reason: string; path?: (string | number)[] }   // K7 §3.3, unchanged
declare function unwrap<T>(r: Result<T, Refusal | Issue[]>): T       // throws RefusedError; for scripts and examples

declare class HeniochosError extends Error {
  readonly code: `${PartId}/${string}`                               // e.g. 'ledger/closed', 'sandbox/enforcement_unavailable'
  readonly part: PartId; readonly retryable: boolean; readonly cause?: unknown
  static is(x: unknown): x is HeniochosError                         // Symbol.for('heniochos.error') brand (F5)
  toJSON(): { code: string; part: PartId; message: string; retryable: boolean }   // never captured content (C4)
}
declare class RefusedError extends HeniochosError { readonly refusal: Refusal }       // construction refusals (C8)
declare class ContractViolation extends HeniochosError { readonly rule: string }      // a broken documented precondition

interface CallOptions { signal?: AbortSignal; timeoutMs?: number; deadline?: Instant }   // C5, trailing options object
interface Closable { close(): Promise<void> }                                             // C6; Symbol.asyncDispose when defined

// The factory shape (C8), shown for one part
declare function createBudgetMeter(config: BudgetConfig, deps: { sink?: EventSink; clock?: MonotonicClock }): BudgetMeter
declare function openLedger(config: LedgerConfig, deps: { store: LedgerStore; keystore?: Keystore; clock?: Clock; ids?: IdSource }): Promise<Ledger & Closable>
```

### 4.5 Standalone-adoption story

The conventions are what make a part adoptable alone: a hand-rolled loop passes plain data and its own objects for any seam (C8), uses its own schema library through Standard JSON Schema (C3), cancels with the `AbortSignal` it already has (C5), consumes streams with `for await` (C7), and never has to adopt a Heniochos runtime, context object or effect system (C1, C6). §7 shows this per part.

### 4.6 Failure and recovery

| Situation | Convention |
|---|---|
| Invalid configuration or missing seam at construction | `RefusedError` with the `Refusal` path (C8) |
| Expected failure during an operation | the operation's typed outcome (C4) |
| Caller aborts | cancelled variant of the outcome, or rejection with `signal.reason` (C5) |
| An adopter's schema cannot be converted to 2020-12 | `Result` failure `schema_unconvertible` at registration (C3) |
| Two copies of a package in one process | brand-based `is()` checks keep working (C4); type unification needs P8 |
| A deprecated API is called | one `DeprecationWarning` per process with its `HENIOCHOS_DEP_*` code (C11, §6) |

### 4.7 Authority and security obligations

- No ambient authority in parts: no environment, file or registry lookups (C8), and no import-time effects (C1).
- Error text is content-free (C4); captured content is recorded only through the content store under its erasure scope, encrypted from its first write (Q-48).
- **Schemas from untrusted sources are never compiled to code.** TypeBox's validator is a JIT compiler with "automatic fallback to dynamic validation in JIT restricted environments" (`npm:typebox@1.3.37:package/readme.md#L159-L159`). A JSON Schema supplied by an unadmitted MCP server or third-party component must be validated without generating code, so that a crafted schema cannot reach a code-generation path; Heniochos's own and admitted schemas may be compiled. Whether TypeBox exposes an explicit non-generating mode, or Heniochos must use another path for untrusted schemas, was not verified (open question 3 to L3, with an L7 fixture).
- A schema is data: no schema keyword or extension executes code at load (K7 §5.4 rule 2).

### 4.8 Resource expectations

`contracts` adds TypeBox (the 1.3.37 tarball is 271,701 bytes) and the vendored Standard Schema types to every install. Normalising an adopter's schema happens once per registration. Validation cost was not measured; K3 owns the per-call validation budget.

### 4.9 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-U1-B1 | Every published entry point passes a module-format check: ESM, explicit `exports` with `types`, no top-level await, loadable through `require()` on the oldest supported Node LTS | fixture-verified (C0) |
| AC-U1-B2 | Regenerating JSON Schema files and API reports from source yields no diff in CI; an edited schema without regeneration fails | fixture-verified (C0) |
| AC-U1-B3 | A tool registered with a zod 4 schema and the same tool registered with the equivalent raw JSON Schema produce byte-identical normalised schemas and the same digest; a Standard Schema without a JSON Schema converter is refused `schema_unconvertible` | fixture-verified (C0) |
| AC-U1-B4 | No public type of any package references a TypeBox, zod, Effect or Node-stream type (API report scan) | fixture-verified (C0) |
| AC-U1-B5 | Each C0 part's kit includes an abort scenario: the operation settles with its cancelled variant or rejects with the caller's `signal.reason` | fixture-verified (C0) |
| AC-U1-B6 | Two copies of `contracts` loaded in one process still recognise each other's errors through `HeniochosError.is` | fixture-verified (C0) |
| AC-U1-B7 | A schema from an untrusted source is validated without code generation (L7 fixture with a crafted schema) | fixture-verified (C0) |

### 4.10 Tier hypothesis, build round and theses

All conventions are C0: they cost nothing to adopt at the first package and a great deal to retrofit. Theses: **T7 supports** (no runtime, context or schema library imposed on adopters); **T2 supports weakly** (content-free errors, no ambient authority, non-generating validation of untrusted schemas); T9 not touched.

---

## 5. Part U1-C: contract reconciliation (the hub)

### 5.0 Responsibility and boundary

Earlier acceptances routed 44 register rows to U1 (40 `open` or `defer`, two `adapt` rows whose landing names U1, and two `accept` rows asking U1 to restate a rule). U1 resolves what is a contract-shape or packaging decision and routes what is semantics to a unit that is not yet accepted. U1 does not reopen any accepted design: where a frozen note's sketch changes, the change is listed as a deviation (§5.13) for the coordinator to annotate. Alternatives are discussed per subsection; the full table of dispositions is §5.12.

### 5.1 Run settings and the execution envelope (FND-K7-018)

**Decision.** The run-settings document carries K1's whole execution envelope, not only a budget; the compiler resolves it completely into the plan; the run header records what the guard enforces.

```ts
// contracts/compose — the RunSettings body (K7 envelope; field names camelCase, dimension ids K1's snake_case)
interface RunSettingsSpec {
  envelope: {
    profile: EnvelopeProfileRef                          // e.g. 'default@1' (K1 §5.11); resolved values recorded (K1 REQ-POS-1115 reading)
    set?: EnvelopeOverrides                              // per-field overrides of the profile, same shape as ExecutionEnvelopePolicy, all optional
  }
  authority: { policy: Ref<'policy'> }                   // unchanged from K7 §5.3
  sandbox: { backend: string; network?: 'none' | Ref<'egress-policy'>; workspace?: Ref<'artifact'> }   // unchanged
  effects?: Partial<EffectPolicy>                        // R3 §3.4 ("recorded in the plan bindings")
}
// contracts/run — K1 §5.3 types, unchanged: BudgetDimension, Ceiling, ExecutionEnvelopePolicy, RetryPolicy (retryable: ModelErrorClass[])
// BudgetVector = { [D in BudgetDimension]?: number } stays the type of carves, reservations and usage deltas only.
```

K7's §5.8 example becomes:

```yaml
apiVersion: heniochos/v1alpha1
kind: RunSettings
metadata: { name: coding-matched, version: 1.0.0 }
spec:
  envelope:
    profile: default@1
    set:
      budget: { steps: 60, input_tokens: 400000, output_tokens: 40000, cost_usd: 2.00, turn_wall_ms: 1800000 }
  authority: { policy: { ref: "policy:@scope/authority#deny-first@^0" } }
  sandbox: { backend: local, network: none }
```

**Rules.**
1. `compile` resolves `profile` plus `set` into a complete `ExecutionEnvelopePolicy` (every dimension a number or `'not-enforced'`) and stores it at `ResolvedPlan.bindings.envelope` (§5.2), so every guard, timeout, retry, steering and validation knob is inside the plan digest (F12).
2. For a top-level native run, `ledger.run.created.effectiveEnvelope` equals `plan.bindings.envelope`; a difference is refused `refused/definition_invalid` at admission (K1 §3.3 step A).
3. For a child run, `effectiveEnvelope` is the per-dimension minimum of the child plan's envelope and the parent's carve (K1 §5.5 rule 5); the child's plan digest is its own definition's, and the carve is recorded on the child's header. W1 owns the spawn semantics (routed).
4. Hosted runs use the same type (H1 `LaunchSpec.envelope`); dimensions the adapter cannot enforce are refused at admission (H1 §3.3).
5. Matched budgets across cells (K7 REQ-KRN-230) now mean matched envelopes; E2 already keys cells on the envelope digest (E2 §3.4).
6. Envelope profiles (`default@1` and later ones) ship in `budget` with `resolveEnvelope(profile, set?)`, not in `kernel` as K1 §3.3 sketches ("the kernel ships the profile 'default@1'"), so a loop without the kernel can resolve the same profile (§3.3 P3). U2 still adopts or replaces the profile's values for the reference agent (K1 open question 12).

**Alternatives.** Keeping K7's `budget` and adding a second `envelope` reference would split one policy over two documents. Making the envelope a separate document kind would add a kind for something every run needs exactly once.

### 5.2 What the plan digest covers (E2 open question 9; F12)

```ts
// contracts/compose — K7 §4.3, amended (schema id unchanged: nothing has been published)
interface ResolvedPlan {
  schema: 'heniochos/plan@1'
  participantClass: 'native' | 'hosted'
  definition?: { digest: Digest; apiVersion: string }
  overlays: Digest[]
  instances: ComponentInstance[]
  bindings: {
    model: { ref: ModelRef; adapter: ComponentIdentity }        // + the adapter's identity and implDigest (F12)
    profile?: { id: string; version: SemVer; digest: Digest; rules: RuleId[] }   // debt status excluded from `digest` (K4 AC-K4-11)
    authority: { policyDigest: Digest; vocabulary: 'heniochos/capability@2' }
    sandbox: { backend: string; configDigest: Digest; workspaceManifest?: Digest }
    envelope: ExecutionEnvelopePolicy                            // replaces `budget` (§5.1)
    effects: EffectPolicy                                        // R3 §3.4 defaults applied
    secrets: SecretRefName[]                                     // names only (K7 §5.4)
  }
  hosted?: { adapter: ComponentIdentity; participantVersion: string | 'unknown'; capabilityRecordDigest: Digest; opaque: true }
  identified: boolean
  researchOnly: boolean                                          // §5.3 rule 5
}
declare function planDigest(p: ResolvedPlan): Digest            // contracts: digest(canonicalize(p minus hosted.participantVersion))
type ImplDigest = Digest | `sha512:${string}`                    // §3.7
```

- **Inside the digest:** everything above except `hosted.participantVersion` (K7 REQ-KRN-229 keeps the reported version outside) and document annotations (K7 §4.3 rule 1).
- **Beside the digest:** the price-table and capability-snapshot digests, recorded in `compose.plan.bound.bindings` as R2's `PlanBinding` already provides, and in E2's `CellKeyInputs`. They are refreshed facts about providers and models (K4 §3.6, §3.7), and a run keeps the ones it started with.
- **E2 open question 9:** price table no, capability snapshot no, adapter implementation digest yes. E2's `CellKey` needs no change: it hashes all three separately already, which is now partly redundant and harmless.

### 5.3 Slots, knobs and strategy packaging (FND-K7-020; K1 open question 3; K2 open question 7; K4 open question 3)

**Slot keys.** Text form `<part>/<name>@<major>`, object form K7's `SlotKey { ns, name, major }`; the namespace is the part that owns the slot's contract (K7 §3.4). Constants for every slot live in `contracts/compose`, so component packages need nothing else.

| Slot | Kind | Cardinality and default | Owner | Change against K7 §3.4 |
|---|---|---|---|---|
| `kernel/control.strategy@1` | strategy | 1; default `@scope/strategies#toolLoop` | K1 | is K1's "control-strategy slot"; filler kinds move to `strategies` |
| `kernel/decision.prepareRequest@1`, `kernel/decision.finishTurn@1`, `kernel/decision.retry@1` | decision | 1 each; shipped defaults (the retry default is the envelope's `RetryPolicy`) | K1 | adds K1's `decideRetry` |
| `kernel/decision.admitToolBatch@1`, `kernel/decision.completeTurnOverride@1`, `kernel/decision.hydrateDeferredTool@1` | decision | 1 each; C1 | K1 | names fixed |
| `kernel/observe.outcome@1` | observer | 0..n | K1 | K1's `afterOutcome` (fires for executed and never-executed calls); an observer, so it cannot alter control flow |
| `context/assemble@1`, `context/compact@1` | strategy; chain | as K7 | K2 | real kinds `assemble.tiered`, `compact.summarizeOldest` (K2 §8.4) |
| `context/notice@1` | provider | 0..n, removable | K2 | **new** (K2 open question 7) |
| `model/request@1` | chain | 0..n | K4 | confirmed to carry cache markers and profile renderers (K4 open question 3) |
| `tools/provider@1`, `tools/args@1`, `tools/output@1`, `instructions/source@1`, `verify/validator@1`, `observe/*@1` | as K7 | as K7 | K3, K5, K6, any | major suffix only |

**Rules.**
1. **One knob type.** `KnobSpec` (K7) is the only knob declaration; K1's `KnobSchema` is `readonly KnobSpec[]`. K1's "bounds" live in the knob's JSON Schema (`minimum`, `maximum`, `enum`); K1's "effectTestId" is K7's `effectTest`; K1's "runtime reader" is not data (a component reads its resolved knob values from its `create` configuration).

   ```ts
   interface KnobSpec<T = JsonValue> {
     name: string; schema: JsonSchema; default: T
     effect: EffectDescriptor; effectTest: TestId                  // K7 §3.3
     precondition?: string                                         // K7 §5.6 counter-evidence: 'dormant' reporting
     researchOnly?: true                                           // K2 open question 7 (rule 5)
   }
   ```
2. **One configuration digest.** K1's `knobsHash` on `kernel.strategy.bound` is K7's `configDigest`, computed identically (canonical configuration with every default applied); the event carries `{ instanceId, kind, version, family, configDigest, knobs }`.
3. **Strategies are components in `strategies`** (§3.6): `@scope/strategies#toolLoop` and `#verifyRetry` at C0, `#planExecute`, `#stateGraph`, `#codeMode` at C1. K7's illustrative `@scope/kernel#control.toolLoop` becomes `@scope/strategies#toolLoop`. K1's combinators (`withVerification`, `withPlan`, `stateGraph`) are exports of `strategies`.
4. **The guard stays in `budget`** (K1 §5.1; no new part).
5. **Research-only knobs.** A knob may declare `researchOnly`. A plan that sets one away from its default is marked `researchOnly: true`; the `sdk` and `reference-agent` compositions refuse such plans at compile, and `experiments` accepts them only under purpose `research` (E2 §3.5 rule 7).
6. **Harness profiles are a document kind.** `DocKind` gains `'HarnessProfile'` (K7 envelope, K4 body), loaded by `documents` and compiled by `profiles` into overlays plus `model/request` components (K4 REQ-KRN-324). The profile digest excludes debt status (K4 AC-K4-11).
7. **Turn policy.** K1's `KernelDefinition.turnPolicy` has no field in K7's `AgentDefinitionSpec`; it becomes `turns?: { keepOpen: boolean }` there, a knob with an effect test, default `false`. U2 sets the reference agent's interactive default (routed).

### 5.4 The `Assembly`-to-kernel adapter (FND-K7-021; F13)

```ts
// contracts/compose: Assembly (K7 §3.3, moved here so that no consumer needs compose)
// Binders, each in the part that owns the slots; pure, no I/O; components already hold their injected seams (K7 assemble(plan, seams))
declare function contextFromAssembly(a: Assembly): ContextAssembler                 // @scope/context
declare function toolsFromAssembly(a: Assembly): ToolRuntime                        // @scope/tools; dispatch still takes { decide, exec, effects } per call (K1 §3.3)
declare function validatorsFromAssembly(a: Assembly): Validator[]                   // @scope/verify
declare function withRequestChain(m: ModelClient, a: Assembly): ModelClient         // @scope/model
// @scope/kernel
declare function createKernelFromAssembly(plan: ResolvedPlan, a: Assembly, env: RunEnv): Participant
```

| `createKernel` input (K1 §3.3) | Taken from |
|---|---|
| `def.plan` (replaces `definitionHash`, R2 D8) | `PlanBinding` built from `plan` and `planDigest(plan)` |
| `def.strategy` | the `kernel/control.strategy@1` instance (kind, version, `configDigest`, knobs) |
| `def.envelope` | `plan.bindings.envelope` |
| `def.task` | the definition's `verify.stopOn`, mapped to a task contract by K6 (FND-K7-019, routed there) |
| `def.turnPolicy` | the definition's `turns` (§5.3 rule 7) |
| `parts.model` | `withRequestChain(env.model, a)` |
| `parts.context`, `parts.tools`, `parts.validators` | the three binders |
| `parts.strategy` | `a.slot(kernel/control.strategy@1)` |
| `parts.guard` | `createGuard(plan.bindings.envelope, { meter: env.budget, sink: env.sink })` from `budget` |
| `seams.prepareRequest`, `.finishTurn`, `.decideRetry` (and the C1 decisions) | the `kernel/decision.*@1` fillers |
| `seams.afterOutcome` | fan-out to the `kernel/observe.outcome@1` observers |

AC-A5 then holds: the kernel consumes the `Assembly` through `createKernelFromAssembly`, a hand-rolled loop through the same binders (`toolsFromAssembly(a)` gives it a validated, decided tool runtime), and an experiment cell through `compose.assemble` followed by a participant factory injected into `experiments` (P4), all over the one `Assembly` type in `contracts`.

### 5.5 Run header, kernel definition and the digest primitive (FND-R2-001, -006, -011, -014, -024)

- **Run header.** `contracts/run` carries R2's `RunHeader`, `PlanBinding` and the header order (R2 §3.5) unchanged. `KernelDefinition.definitionHash` becomes `plan?: PlanBinding`, so the kernel can append `compose.plan.bound` at seq 2 itself. A hand-rolled loop's header `[created, started]` and E2's controller-run header fit the same type; whether a controller run needs its own participant class is X1's (E2 open question 2, routed).
- **Logical envelope.** `LedgerEvent` and `EventDraft` in `contracts` are R2's logical envelope (R2 §3.3); the normalised physical row is internal to each store package and never appears in a public type (FND-R2-006).
- **Seams.** `EventSink { append(group: EventDraft[], o?: CallOptions): Promise<AppendReceipt> }` is the minimal append seam (what `budget`, hosting adapters and observers need); `RunWriter extends EventSink` adds `runId`, `fence` and `head` (what the effect gate needs). A3's and K7's `EventSink` and R2's `RunWriter` are therefore one hierarchy, not two names for one thing. `Seq` is a `number` (R2 D12), so K1's `RunHandle.events(fromSeq?: Seq)`.
- **Directives.** `Directive` and `DirectiveRef` live in `contracts/harness`; the payload schemas of the executing events (R2 §8.2) carry them; no `kernel.directive.issued` kind is registered (FND-R2-011). The completeness rule (every directive has exactly one executing event) is a kit assertion (L7).
- **Digest primitive.** `canonicalize` (RFC 8785 JCS over I-JSON), `digest` (`sha256:<hex>`) and `keyedDigest` (`hmac-sha256:<hex>`) are pure functions in `contracts` (§3.5). An integer above 2^53 − 1 or a non-finite number is refused with a typed issue, never silently rounded (R2 F14). E1's dataset digests and E2's `CellKey` call the same function; L7 owns the RFC 8785 test vectors (FND-R2-014).
- **Bigint positions.** A3's and K1's `bigint` sequence numbers are `number` (R2 D12, FND-R2-024).

### 5.6 One handle grammar (FND-K2-021)

```ts
// contracts/harness
type HandleKind = 'out' | 'hist' | 'in' | 'proc' | `_${string}`   // out, proc → tools (K3); hist, in → context (K2)
type HandleId = `${HandleKind}:${number}`                           // ordinals monotonic per lineage (K2's refinement of K3 REQ-KRN-422)
interface HandleBinding { handle: HandleId; ref: ArtifactRef; bytes: number; mediaType: string; label: string }   // K2 §6.3, content handles
interface LiveHandleBinding { handle: `proc:${number}`; session: SessionRef; label: string; opened: EventRef }   // live sessions, no content
type HandleResolution =
  | /* K2 §6.3 states for content handles */ ContentHandleResolution
  | { state: 'ended'; binding: LiveHandleBinding; by: EventRef | 'resume' }    // the session exited, or did not survive a resume
```

1. **One dereference tool.** `read_handle(handle, offset?, limit?)` is the C1 tool for `out`, `hist` and `in` handles; it replaces K3's name `read_output`. At C0 the same path is `read` with a `handle` argument (K3 §5 table; K2 §6.3), for both `out` and `hist`, since C0's eviction mode leaves history reachable only through `hist` (K2 REQ-KRN-548).
2. **Live handles.** A `proc:<n>` handle (K3's PTY and background sessions, C1) is bound on the settle of the call that started the session, as a `LiveHandleBinding`. It is read through `pty_read`, never through `read_handle`.
3. **Compaction keeps every handle.** The state block lists live `proc` handles with the content handles (K2's `HandleTable.live()` includes live bindings), and compaction never unbinds a handle. After a resume, a `proc` handle resolves `ended` with `by: 'resume'`, because a process does not survive a crash. This answers K3 open question 7 in contract terms; X1 syncs the vocabulary in the frozen K2 and K3 notes.

### 5.7 The capability vocabulary and the kernel's side of the authority seam (FND-S3-020, FND-S3-021)

- `contracts/authority` carries `heniochos/capability@2` only (S3 §3.3; REQ-SEC-206; sixteen kinds). K3's `@1` sketch is not a contract type; S3's mapping of `exec.unsandboxed` to `exec` plus `sandbox.weaken{mode:'none'}` is the upgrade rule for any `@1` record. X1 syncs the wording of the frozen notes (routed), with the three fixes FND-S3-020 lists.
- The kernel passes S3's `DecisionContext` (mode, channel, budget exhaustion from `guard.view()`, integrity facts) on every `decide` call (S3 §4.9).
- K1's `budget.extension` effect (K1 §5.5 rule 9) is requested with the capability kind `budget.extend`; the decision is recorded as `authority.decision.recorded` for that kind.
- `ExecOptions` gains `authorization?: Authorization`; an `ExecHandle` constructed with a `DecisionPoint` refuses (`unauthorized`) when it is absent, unverified, already used or bound to a different argument digest (S3 §4.9).
- A persistent monitor fault ends the run `failed/seam_fault` with cause `infrastructure`, by the same rule K1 §5.6 applies to `invariant_violated` (the cause follows the faulting part's plane).
- Hardened JavaScript compartments: U1 adds no placement class at C0 or C1, since no note has assessed them (S3 open question 6); if S6 recommends one, it is an additive value of `Placement` (a minor change). Routed to S6.

### 5.8 Model capability and price record additions (FND-K2-018, FND-K2-020; FND-K3-024 item 6; K2 open question 5)

```ts
// contracts/model — additive to K4 §3.7 and §3.6 (a minor version of each record schema)
type Ttl = `${number}m` | `${number}h` | 'provider'     // widens K4's '5m' | '1h' | 'provider' (OpenAI 30-minute writes, K2 F3)
interface ModelCapabilities {
  // … K4 §3.7 fields …
  cache: { mode: 'explicit' | 'automatic' | 'none' | 'unknown'; minPrefixTokens?: number; ttls?: Ttl[]
           maxBreakpoints?: number                      // per model (K2 F3)
           automaticOptIn?: boolean }                   // a top-level opt-in to automatic caching (FND-K2-020)
  context: { nativeCompaction: boolean | 'unknown' }    // K2 open question 5
  prompt:  { midConversationSystem: boolean | 'unknown' }
  tools:   { /* … K4 … */ deferral: 'native' | 'none' | 'unknown'; freeform: boolean | 'unknown'; providerTools: string[] | 'unknown' }   // K3 open question 6
}
// PriceRecord.rates.cacheWrite: Partial<Record<Ttl, number>>   (per-model write premiums)
// model.call.completed gains strictEcho?: { requested: boolean; applied: boolean | 'unknown' }   (K3 open question 6: per-call strict echo)
```

How the OpenAI adapter renders a `CacheDirective` as a provider breakpoint is `model-aisdk`'s implementation (K4), with L7's cache fixtures (OBS-K2-002); not U1's.

### 5.9 Effect schemas and where the run lease lives (FND-R3-001, -005, -017; R3 open questions 7–9)

- `contracts/run` carries R3's `EffectGate`, `EffectIntent`, `EffectOutcome` (with `abandoned`), `RecoveryPlan`, `Resolution`, `DispatchPermit`, `EffectPolicy`, `RunLease`, and R2's `Ledger` extended with `acquire` (R3 §5.8).
- K3's `EffectSpec` gains R3's additions: `probe?: { tool; by: 'key' | 'handle' | 'args'; consistency }`; `compensation.from` extended to `'preimage' | 'result' | 'key' | 'snapshot'`; `compensation.absenceSafe`. The payload schema of `effects.effect.dispatched` carries the precondition digests (R3 CG-2). The two registry rules (no `idempotent` with `idempotency: 'none'`; no non-idempotent automatic compensation) are `tools` registry checks.
- `idempotencyKey(runId, effect)` is a pure function in `contracts` (R3 §4.4), so a keyed tool, the gate and recovery derive the same key; forwarding keys through admitted MCP mappings is S6's (routed).
- **Run lease placement (R3 open question 9).** The `ledger` package implements `Ledger.acquire` and `RunLease`, because the lease record sits on the run row and is checked in the same transaction as the fence (R3 §5.8: "ledger store (R2) carries the record"). `effects` consumes the `RunLease` seam (`assertDispatchable`, `onLost`); `sandbox` and `hosting` implement `ComputeFence`. X3 confirms (routed). The store additions (lease fields, partial unique indexes) are internal to each store and checked by L7's store conformance suite.

### 5.10 Hosting packaging and the component-host protocol (FND-H1-021; FND-K3-021; FND-K3-024 item 10)

- **Hosting.** `hosting` holds the adapter SPI (`HostedParticipantAdapter`), `createHostedParticipant` and the launch-envelope assembly; `hosting-claude`, `hosting-codex` and `hosting-acp` implement the SPI (P7: vendor SDKs as optional peers). Types other parts read (`ForeignHandle`, `AdapterId`, `HostedTurnResult`, the fidelity record digest) are in `contracts/harness`; the SPI interface stays in `hosting`, because only adapters implement it and they depend on `hosting`.
- **`heniochos/component-host@1`.** Its messages (K3 §9.2: `connection/hello`, `connection/ready`, `connection/rejected`, `operation/request`, `operation/cancel`, `delegate/request` and `delegate/response`) are TypeBox schemas in `contracts/compose`, published as JSON Schema like every other contract (C2). Messages are JSON-RPC 2.0 objects framed one per line on the component host's standard input and output, the framing MCP and ACP already use for stdio, so one parser serves all three. Versions are integers, capabilities are slot keys at their major plus behaviours (`cancel`, `yield`, `resource-limits`), and refusal follows K3 §9.2's table. The host side lives in `compose`; the child side is the `@scope/compose/host` entry point that a third-party component package runs under. The selected version and capability digest go on `compose.component.placed`. L7 owns the conformance fixtures and the microbenchmark (OBS-K7-004).
- **Generic stdio adapter** (non-MCP tool packages served as MCP): the C1 satellite `tools-mcp-serve` (K3 owner).

### 5.11 The census and the one-schema-source rule (F7; OL-120)

| Name | Notes | Resolution |
|---|---|---|
| `Decision`, `DecisionPoint` | A3, S3 | S3 §4.9 (the owner's refinement of the seed) |
| `EffectGate` | A3, R3 | R3 §3.4 |
| `Ledger` | R2, R3 | R2 §3.3 plus R3 §5.8's `acquire` |
| `LedgerEvent`, `LedgerReader` | A3, R2 | R2 §3.3 |
| `ModelClient` | A3, K4 | K4 §3.3 |
| `RunHandle` | A3, K1 | K1 §3.3 with `Seq = number` (§5.5) |
| `CapabilityKind`, `CapabilityRequirement` | K3, S3 | `heniochos/capability@2` (§5.7) |
| `Digest` | K7, R2 | identical |
| `UsageRecord` | H1, K4 | **conflict.** One type, K4's `heniochos/usage@1` (per-field provenance, never zero). H1's two needs, a channel value for Heniochos's egress broker and a per-call, per-turn or per-session accumulation scope, are additions T3 rules on (H1 §3.3 names T3 as the schema owner). Routed to T3. |
| `Mediation` | A3, H1, R2 | **conflict.** Three values until X1 rules on FND-K2-022 (K2 proposes `detectedBy` in the payload instead of a fourth value). Routed to X1. |
| `Cell` | E2, K3 | **name collision.** The A3 glossary's *cell* is the experiment cell, so `contracts/measurement` keeps `Cell` for E2. K3's code-mode isolate cell is internal to `tools` and `tools-codemode` and should be renamed (for example `CodeCell`). Routed to X1. |

**The rule.** Every contract type and schema has exactly one declaration site, in `contracts` or (for part-private configuration) in its part. Two CI checks enforce it (REQ-DX-123): the schema-drift check of C2, and a census over the source that fails when an exported name of `contracts` is declared again in any package. The census script in `U1_artifacts/` is the design-time form of that check over notes.

### 5.12 Disposition of every register row that names U1

Collected from the last row per id in `findings.csv` (40 rows `open` or `defer` whose landing names U1, plus FND-K2-020 and FND-S3-020 (`adapt`) and FND-K7-016 and FND-A4-006 (`accept`), whose landings ask U1 to act). **Resolved** rows get a superseding row in the closing section; **routed** rows keep their current row and are listed here so the coordinator can re-point them.

| # | Finding | Subject (abridged) | U1 disposition | Where | Onward (unit not yet accepted) |
|---|---|---|---|---|---|
| 1 | FND-A3-003 | Standalone list omits budget, authority, hosting | **Resolved** (accept): all three are standalone-required packages with kernel-free examples | §3.4, §7.3 | X3 confirms the set at G2 |
| 2 | FND-P2-008 | Cordis is a design model, not a substrate | **Resolved** (accept): no Cordis dependency; seam injection is the construction convention | §3.3 P4, §4.3 C8 | — |
| 3 | FND-P3-004 | Published loop SDKs get forked; parts need seam stability, policy neutrality, host decision seams | **Resolved** (adapt): dated deprecations and API reports (§6); switchable embedded policies stay K7's kit stage S3(b); host decision seams are the `kernel/decision.*@1` slots | §5.3, §6 | — |
| 4 | FND-P10-008 | Platforms embed harness libraries | **Resolved** (accept): a platform embedding is the server-side adoption example | §7.4 | — |
| 5 | FND-P11-022 | Adoption order budget, authority, context, sandbox, hosting, each against a ~100-line loop | **Resolved** (accept): the documentation follows that order (§7.1 rule 4) and every example targets one bare loop | §7.1 | L7 builds the kits |
| 6 | FND-P12-001 | Persona: parts adopters | **Resolved** (accept) for U1: per-part docs, kit and example | §7; REQ-DX-150 | O5 confirms Q-1 |
| 7 | FND-P12-003 | Product defaults in compositions; product hooks become typed public seams | **Resolved** (accept) | §3.3 P10, §6.2 V3 | U2 (reference agent stays on stable entry points) |
| 8 | FND-L1-001 | Node LTS lines; floor exemption for security releases | **Resolved** (adapt): `engines.node >=24.15.0`, raised only at LTS end of life in a major; Q-46 and Q-47 rulings applied | §4.3 C1, §6.2 V8 | L3 (floor policy text) |
| 9 | FND-L1-002 | Ship compiled JS plus `.d.ts` | **Resolved** (accept) | §4.3 C1 | — |
| 10 | FND-L1-007 | Bun start-up lead; keep core runnable on Bun | **Resolved** (accept): no runtime-specific APIs in core parts | §4.3 C1 | L7 (C1 conformance) |
| 11 | FND-L1-011 | Bun's partial `node:` APIs | **Resolved** (adapt): no `AsyncLocalStorage`, `async_hooks` or `diagnostics_channel` for correctness in parts | §4.3 C1 | L7, T1 (any `diagnostics_channel` use stays optional) |
| 12 | FND-L1-012 | `node:sqlite` runs unchanged on three runtimes | **Resolved** (accept): the SQLite store is `@scope/ledger/sqlite` | §3.3 P1 | — |
| 13 | FND-L1-017 | pnpm workspaces, Turborepo, Vitest | **Resolved** (accept) for the workspace layout | §3.12 | L7 owns the test strategy |
| 14 | FND-K1-002 | The kernel is optional only if every mechanism is reachable without it | **Resolved** (accept): guard in `budget`, types in `contracts`, strategies in `strategies`; the graph check forbids part → composition edges | §3.4, §3.6 | T3 (guard semantics with K1) |
| 15 | FND-K1-018 | Placement: no new part; types in `contracts`, guard in `budget`, driver in `kernel` | **Resolved** (adapt): accepted, plus the `strategies` package | §3.6, §5.3 | X1 (parts.csv) |
| 16 | FND-K7-001 | Three-layer composition | **Resolved** (accept) for packaging: constructor injection (C8), types in `contracts/compose`, the composer in `compose` | §3.5, §4.3 | — |
| 17 | FND-K7-002 | Component-providing parts depend on `contracts` only | **Resolved** (accept): types in `contracts/compose`, no `compose-types` package; six `depends_on` corrections | §3.5 | X1 (re-sync parts.csv) |
| 18 | FND-K7-015 | Standalone-required set; one owner per part | **Resolved** (accept) for U1's confirmation | §3.4, §7 | X3 (G2); S2, E3, R3 (provisional owners) |
| 19 | FND-K7-018 | RunSettings omits K1's envelope | **Resolved** (adapt): `envelope` replaces `budget`; resolved into the plan | §5.1, §5.2 | W1 (child plans and carves) |
| 20 | FND-K7-020 | Slot, knob and digest naming conflicts | **Resolved** (adapt) | §5.3 | X1 (vocabulary sync) |
| 21 | FND-K7-021 | No `Assembly`-to-kernel adapter | **Resolved** (adapt): binders plus `createKernelFromAssembly` | §5.4 | K6 (`stopOn` to task contract, FND-K7-019) |
| 22 | FND-K4-021 | K4 questions left for closed units | **Partly resolved**: `HarnessProfile` kind, the `model/request` chain, debt status outside the digest, `RetryPolicy.retryable: ModelErrorClass[]` | §5.3 rule 6, §5.1 | X1 (handling rows for `paused` and `compaction`, using K2 §8.2's answer); K3 and K6 (structured-output fixtures, already FND-K3-020) |
| 23 | FND-R2-001 | Run header; `definitionHash` moves | **Resolved** (accept) | §5.5 | — |
| 24 | FND-R2-006 | Normalised physical row, logical envelope | **Resolved** (accept): only the logical envelope is public | §5.5 | X1 (vocabulary) |
| 25 | FND-R2-011 | Directives ride in executing events | **Resolved** (accept) | §5.5 | L7 (completeness assertion) |
| 26 | FND-R2-014 | Digest primitive JCS plus SHA-256 | **Resolved** (adapt): pure functions in `contracts` | §3.5, §5.5 | L7 (RFC 8785 vectors); E1 already uses it |
| 27 | FND-R2-018 | Error bodies are content | **Resolved** (adapt): content-free error text and `toJSON` | §4.3 C4 | S4 (redaction rules) |
| 28 | FND-R2-024 | R2 decisions amending frozen notes | **Resolved** (accept) for `contracts` | §5.5, §5.13 | coordinator (annotations) |
| 29 | FND-H1-021 | Seven-operation participant ABI | **Resolved** (accept) for packaging | §5.10 | L3 (proprietary vendor peer) |
| 30 | FND-K3-021 | `heniochos/component-host@1` | **Resolved** (adapt): schema location, framing, packaging | §5.10 | L7 (fixtures, OBS-K7-004) |
| 31 | FND-K3-024 | K3 questions left for closed units | **Partly resolved**: capability fields and strict echo (item 6), component-host and stdio adapter (item 10) | §5.8, §5.10 | T3 (item 4: a `tool` usage purpose) |
| 32 | FND-K2-018 | Per-model cache facts | **Resolved** (adapt) | §5.8 | K4's adapter work and L7 cache fixtures |
| 33 | FND-K2-020 | Capability record additions | **Resolved** (accept) | §5.8 | L7 (OBS-K2-002 fixtures) |
| 34 | FND-K2-021 | Two handle grammars | **Resolved** (adapt) | §5.6 | X1 (sync K2 and K3 wording) |
| 35 | FND-K2-023 | K2 questions left for closed units | **Partly resolved**: items 3, 5 and 7, and the `contracts` type additions of item 6 (`Observation.context`, `Directive.compact.implicit`) | §5.3, §5.6, §5.8 | T3 (compaction accounting, the `steps` exclusion and `INV-K2-1`, with X1); H3 (item 10) |
| 36 | FND-S3-021 | S3 questions left for closed units | **Partly resolved**: the kernel's authority seam and `capability@2` in `contracts` | §5.7 | S6 (compartments, with U1's position); H3 (fidelity-record mappings) |
| 37 | FND-S3-020 | `capability@2` replaces `@1` | **Resolved** (accept) in `contracts` | §5.7 | X1 (wording sync); S5, S6, S7 consume |
| 38 | FND-R3-001 | Effect lifecycle and `EffectGate` API | **Resolved** (accept) | §5.9 | L7 (effects kit) |
| 39 | FND-R3-005 | Idempotency key | **Resolved** (accept): pure function in `contracts` | §5.9 | S6 (key forwarding) |
| 40 | FND-R3-017 | R3 amendments to K3, R2, K1 | **Resolved** (adapt) for the schemas | §5.9 | X1 (vocabulary reconciliation); coordinator (annotations) |
| 41 | FND-R3-020 | Effects against authority: re-dispatch, compensation, revalidation | **Routed** (U1 makes no ruling): the seams already express any outcome (`DecisionPoint.revalidate` with `'re-dispatch' \| 'resume' \| 'compensation'`, S3 §4.9) | — | X3 (primary), S7 |
| 42 | FND-E2-009 | What the plan digest covers | **Resolved** (adapt) | §5.2 | — |
| 43 | FND-K7-016 | Standalone set and F15's unsupported tier split (accepted erratum naming U1 and X3) | **Resolved** (adapt): the ten-part standalone-required set is confirmed; the tier split follows P11 F22 as FND-K7-016 reports it (`context` first tier; `tools`, `instructions` next; `verify` kit without order evidence) | §3.4, §7.1 rule 4 | X3 |
| 44 | FND-A4-006 | Restate the tier-removability rule from Q-20 and O4 item 4 | **Resolved** (accept): rule P5 and AC-U1-A2 | §3.3 P5 | — |

Counts: 44 rows; 39 resolved (accept or adapt; several leave a named follow-up with another unit, shown in the last column), 4 partly resolved (FND-K4-021, FND-K3-024, FND-K2-023, FND-S3-021: U1's part is done and the rest stays deferred to the named units), and 1 routed without a U1 ruling (FND-R3-020). Every onward owner named here is a unit that has not been accepted.

### 5.13 Deviations from frozen notes' sketches (for the coordinator's annotations)

| Id | Frozen sketch | U1 contract | Why |
|---|---|---|---|
| DU1-1 | K7 §5.3 `RunSettingsSpec.budget: BudgetVector` | `envelope: { profile, set? }` | §5.1, FND-K7-018 |
| DU1-2 | K7 §4.3 `ResolvedPlan.bindings.budget`; `model: ModelRef` | `bindings.envelope`, `bindings.effects`; `model: { ref, adapter }`; `researchOnly` | §5.2, F12 |
| DU1-3 | K1 §3.3 `KernelDefinition.definitionHash` | `plan?: PlanBinding` (completes R2 D8) | §5.5 |
| DU1-4 | K1 §4.3 `KnobSchema`; §4.6 `knobsHash` | `readonly KnobSpec[]`; `configDigest` | §5.3 |
| DU1-5 | K7 §3.4 slot names; K7 §5.8 `@scope/kernel#control.toolLoop` | `<part>/<name>@<major>`; `@scope/strategies#toolLoop`; `context/notice@1`; `kernel/observe.outcome@1` | §5.3 |
| DU1-6 | K4 §3.3 `createModelClient(…): ModelClient \| Refusal` (and similar factory sketches) | the factory returns the object or throws `RefusedError` carrying the `Refusal` | §4.3 C4, C8 |
| DU1-7 | K3 §5 `read_output`; K2 §6.3 `HandleKind` without `proc` | `read_handle`; `proc` handles as `LiveHandleBinding` | §5.6 |
| DU1-8 | K4 §3.5–§3.7 TTL keys and capability fields | widened `Ttl`; added cache, context, prompt and tools fields; `strictEcho` | §5.8 |
| DU1-9 | A3 §5.2 `EventSink.append(events): { lastSeq: bigint }` | `EventSink` / `RunWriter` hierarchy with R2's `AppendReceipt` | §5.5 |
| DU1-10 | K3 §3 `EffectSpec.compensation.from: 'preimage' \| 'result'` | R3's four sources, `probe`, `absenceSafe` | §5.9 |
| DU1-11 | A3 `parts.csv` `depends_on` for six parts; no `strategies` or `documents` part | `compose` dropped from six parts; two parts proposed | §3.5, §3.6 |
| DU1-12 | H1 §3.3 `UsageRecord` | one `UsageRecord` (K4's), additions pending T3 | §5.11 |
| DU1-13 | K7 §5.3 `AgentDefinitionSpec` | adds `turns?: { keepOpen }` | §5.3 rule 7 |
| DU1-14 | K1 §3.3 "the kernel ships the profile `default@1`" | envelope profiles and `resolveEnvelope` ship in `budget` | §5.1 rule 6 |
| DU1-15 | K4 §3.3 `createModelClient({ backend: 'aisdk' \| 'wire' })` | the backend is an injected object from its satellite (`aisdk()` from `model-aisdk`; `wire()` from `@scope/model/wire`), so `model` never imports a satellite | §3.3 P3, §7.3 |
| DU1-16 | K1 §5.3 `createGuard(p, meter, sink?, clock?)`; R3 §3.4 `createEffectGate({ writer, reader, lease, … })`; H1 §3.3 `createHostedParticipant(adapter, host)` | `createX(config, deps)`: data in `config`, objects (seams, backends, component instances) in `deps` | §4.3 C8 |

---

## 6. Part U1-D: versioning and deprecation of the public API

### 6.1 Responsibility and boundary

U1-D fixes how public APIs, record schemas and runtime support are versioned and retired, which Q-21 G1-3 requires ("a dated deprecation policy") and P3 REQ-POS-325 specifies (major-only breaking changes, a dated window, a machine-checked API report). L4 owns the release process, governance, tooling choice and naming; U5 owns distribution; L3 owns the tools as dependencies; L7 runs the checks.

### 6.2 Alternatives considered

| Option | Precedent (F6) | Verdict | Reason |
|---|---|---|---|
| One version for every package (lockstep) | Agents SDK, pi, Temporal | Rejected as the package rule; kept for the release train | Forces a release of every part for a change in one, so stable parts churn for nothing and adopters of one part see constant majors when any part breaks. |
| Independent versions only | AI SDK, Cloudflare | Adopted, plus a train manifest | Matches adoption by part; the train (V6) gives the "known-good set" lockstep offers. |
| `0.Y.Z` with minor = breaking, indefinitely | Agents SDK | Rejected beyond the pre-release phase | It gives adopters no window at all; G1-3 needs dated deprecation. |
| Date-based versions (`YEAR.QUARTER.PATCH`) | Open Agent Spec (K7 F3) | Rejected for packages; its one-year cycle kept for document `apiVersion`s | Semver ranges are what npm resolves; dates suit a document language. |
| Deprecations by `@deprecated` text only | all nine incumbents (F6) | Rejected | Undated text gives adopters nothing to plan against and nothing a tool can check. |

### 6.3 The policy

- **V1 Semver per package, versioned independently.** A change that breaks any stable entry point of a package is a major of that package. Changesets or an equivalent tool records the bump with each change (L4 chooses the tool).
- **V2 What is breaking.** Everything in the MCP SDK's list (`modelcontextprotocol/typescript-sdk@46d9c9921b65:VERSIONING.md#L16-L48`: removed or renamed exports, signature changes, removed fields, broken documented behaviour, dropped Node LTS support), plus:
  - removing a value from a closed vocabulary or an event kind that writers emit;
  - changing a schema id's major, or an event payload's `schemaVersion` without an upcaster;
  - **loosening a safety default** (sandbox on, finite budgets, deny-first, typed refusal): loosening is breaking, tightening is a minor that is announced (G1-3 keeps these defaults in compositions);
  - removing a satellite or moving a public entry point between packages.
  Changing a knob's default is a minor, flagged in the changelog as *factor-relevant*, because it changes plan digests (K7 §4.3).
- **V3 Stability levels.** *Stable* is the default for `.` and every named subpath. *Experimental* exports exist only under a package's `./experimental` subpath, carry `@experimental`, and may break in a minor; the `sdk` defaults and the reference agent may not import them (a lint). Nothing marked `@internal` is exported. A hook the reference agent needs becomes a stable public seam before the reference agent's first public release (Q-21 G1-3; FND-P12-003).
- **V4 Dated deprecation.** Every `@deprecated` tag carries `since <version>`, `removal <YYYY-MM-DD>` no earlier than six months after the deprecating release, `use <replacement>` and `code HENIOCHOS_DEP_<nnnn>`. Calling a deprecated API emits one `DeprecationWarning` per process with that code (C11). A registry of every deprecation (code, symbol, since, removal date, replacement) is generated from the tags and published with the documentation. Removal happens only in a major released on or after the date. A lint fails on a tag that lacks a field, and on a symbol still present after its removal date.
- **V5 Record and document schemas are versioned separately from packages.** Schema ids (`heniochos/plan@1`, `heniochos/capability@2`, `heniochos/component-host@1`) change major only for incompatible changes. Additive changes (new optional fields, new vocabulary values) are minors of the schema, and readers treat unknown unprefixed values as reserved for future versions (A3 §7.3). Ledger kinds are never migrated: readers keep upcasters forever and writers move to a new major only in a new run (R2 §7.5). Document `apiVersion`s retire through a one-year cycle (K7 F3, REQ-KRN-208). Protocols negotiate per CONVENTIONS §10. A package may support several majors of a schema at once.
- **V6 Release trains.** Each `sdk` release pins exact versions of every package it re-exports. CI runs every kit and the census against that set, so an `sdk` version names a tested combination. Adopters who mix parts outside a train get peer-range checks (P8) and each part's kit, not a combination guarantee.
- **V7 Pre-1.0 and the move to 1.0.** A package publishes `0.x` (minor = breaking) until its part's tier ships. It reaches `1.0.0` when its conformance kit passes at the `public` acceptance layer (K7 REQ-KRN-227: published conformance report), and V4 applies from then. `contracts` reaches 1.0 first, since no part can be more stable than the types it exposes. The reference agent's first public release requires every package it imports to be 1.0 or later.
- **V8 Runtime support.** `engines.node` follows Q-46 (C1). Dropping a Node LTS line happens only at that line's end of life and only in a major (V2); adding Bun or Deno conformance (C1, REQ-PLAT-104) is a minor.
- **V9 API reports.** One committed API report per entry point (API Extractor or an equivalent; F6 lists the MIT candidates). CI fails when a report changes without a recorded bump of at least the implied size: a removal or signature change needs a major, an addition a minor, documentation only a patch. The report diff is the review artifact for every `contracts` addition (§3.5).

### 6.4 State transitions (one public export)

```mermaid
stateDiagram-v2
  [*] --> Experimental: added under ./experimental (@experimental)
  [*] --> Stable: added to a stable entry point (minor)
  Experimental --> Stable: promoted (minor; moves to a stable subpath, old path deprecated)
  Experimental --> [*]: removed (minor; allowed for experimental)
  Stable --> Deprecated: @deprecated since/removal/use/code (minor); warning once per process
  Deprecated --> Stable: deprecation withdrawn (minor; registry records it)
  Deprecated --> Removed: major released on or after the removal date
  Removed --> [*]
```

### 6.5 Data model and ledger events

No ledger events. Versioning data: the API reports, the deprecation registry and the train manifest are release artifacts. `ProducerRef.version` (R2) and component `implDigest` (K7) carry versions into runs, so an experiment can attribute a difference to a release.

### 6.6 Failure and recovery

- A breaking change shipped in a minor (the report gate missed it, or behaviour changed without a signature change): the fix is a patch that restores the old behaviour, and the change is re-released as a major. A release is never silently rewritten.
- A past-due deprecation still present blocks the release (V4 lint).
- A train whose kits fail is not published; the previous `sdk` stays current.

### 6.7 Authority and security obligations

Loosening a safety default is a breaking change (V2) and is visible in the changelog and the API report. Security releases may skip the 7-day floor after a recorded review (Q-47; L3 owns the policy text); that exception covers dependencies, not Heniochos's own deprecation windows.

### 6.8 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-U1-D1 | Removing an export, or changing its signature, without a major bump fails CI through the API report gate | fixture-verified (C0) |
| AC-U1-D2 | A `@deprecated` tag without `since`, `removal`, `use` and `code` fails the lint; calling the API emits one `DeprecationWarning` with its code | fixture-verified (C0) |
| AC-U1-D3 | An `sdk` release pins exact versions of every re-exported package, and every kit and the census pass against that set | fixture-verified (C1, at the first train) |
| AC-U1-D4 | The reference agent imports no `./experimental` subpath (lint) | fixture-verified (C0) |

### 6.9 Tier hypothesis, build round and theses

C0: V1–V4, V8 and V9 from the first publish (they are cheapest before anything ships); V6 and V7 when the first train and the first 1.0 happen (C1). Theses: **T7 supports** (P3 §4, citing its F18, records an embedder of pi's loop SDK tracking 39 breaking release-note lines over 22 releases, and FND-P3-004 records the most visible products forking it; dated windows and reports reduce that pressure, though they cannot remove it); T10 neutral.

---

## 7. Part U1-E: standalone-adoption examples, one per part

### 7.1 Responsibility, the bare loop and the rules every example follows

Every non-composition part (the 31 A3 parts that are not compositions, plus `strategies` and `documents`) has an install-and-use example below that imports **no** composition: not `kernel`, `sdk`, `reference-agent`, `server`, `web` or `expose`. Examples are written against the same framework-free loop K7 specifies for the kits (K7 §6.3 `BareLoop`, about 100 lines, which K7 F13 takes from P11 F22), whose skeleton is:

```ts
// my-loop.ts: the adopter's own loop; no Heniochos import is required to run it
for (let step = 1; ; step++) {
  const res = await myModel.call(messages, { signal })             // any model SDK
  if (res.toolCalls.length === 0) return { kind: 'completed', reason: 'answered' }
  for (const call of res.toolCalls) messages.push(await myTools.run(call, { signal }))
}
```

**Rules.**
1. An example imports only its part's packages, `contracts`, `testkit` fakes for seams outside its part's dependencies, and other non-composition parts when the example is about combining parts (S-HR1). This is what K7's kit stages S0 to S2 check (K7 §6.4).
2. Each example is compiled and run in CI and reused as the part's documentation example (K7 REQ-KRN-221; U6). The index [`U1_artifacts/adoption-index.csv`](U1_artifacts/adoption-index.csv) lists every example's imports, and `check-graph.mjs` fails if an example imports a composition or a part lacks an example (§7.7).
3. Names follow §4.3: `createX(config, deps)` or `openX(...)`, `signal` in a trailing options object, typed outcomes.
4. **Order.** The documentation presents parts in the adoption order the evidence suggests: `budget`, `authority`, `context`, `sandbox`, then `hosting` (FND-P11-022, from P11 F22), then `tools` and `instructions` (P11 F22's next tier as FND-K7-016 reports it). §7.2–§7.4 group the examples by plane instead. On the tier split K7 F15 proposed and FND-K7-016 flagged as unsupported: `context` belongs to the first adoption tier, `tools` and `instructions` to the next, and `verify` keeps a standalone kit at its C0 slice without adoption-order evidence. None of this changes a package or a dependency.
5. **Status of each example.** *From the owner's note* means the signatures follow an accepted note, with U1's packaging applied. *Illustrative* means the owning unit has not yet designed the API: the example fixes only the adoption shape (which packages are imported, and no kernel), not the names.

### 7.2 Run-plane and Model-plane parts

**`budget`** (standalone-required; from K1 §5.4 and T3, which owns the meter)

```ts
import { createBudgetMeter, createGuard, resolveEnvelope } from '@scope/budget'
const policy = resolveEnvelope('default@1', { budget: { steps: 30, cost_usd: 1 } })   // §5.1 rule 6
const guard = createGuard(policy, { meter: createBudgetMeter({ prices }, {}), sink: mySink })   // mySink: any EventSink, even an array
const a = guard.beforeModelCall(estimate); if (a.verdict !== 'admit') return a.outcome // typed TerminalOutcome
const b = guard.afterResponse(res.usage, res.stop); if (b.verdict !== 'admit') return b.outcome
```

**`authority`** (standalone-required; from S3 §4.9 and K7 §3.3; presets are S7's)

```ts
import { createDecisionPoint, presets } from '@scope/authority'
const dp = createDecisionPoint(presets['coding@1'], { approvals: myApprovalChannel })
const d = await dp.decide(proposedEffect, decisionContext)            // permit | deny | ask, deny by default
if (d.verdict === 'deny') messages.push(toolResult(call, d.modelText))
```

**`sandbox`** with **`sandbox-local`** (standalone-required; from K7 §3.3; S2 owns the contract)

```ts
import { createLocalSandbox } from '@scope/sandbox-local'
const box = await createLocalSandbox({ workspace: './ws', network: 'none' }, {})  // no decide: every weakening is refused (Q-41)
const r = await box.exec({ argv: ['pnpm', 'test'] }, { timeoutMs: 120_000, signal })
await box.close()
```

**`model`** with **`model-aisdk`** (standalone-required; from K4 §3.3, with the injected backend of DU1-15)

```ts
import { createModelClient } from '@scope/model'
import { aisdk } from '@scope/model-aisdk'
const model = createModelClient({ endpoint, prices }, { backend: aisdk(), credentials })
for await (const ev of model.stream(request, { signal, credentials: key, capture: { requestBody: 'digest', raw: false } })) render(ev)
```

**`ledger`** (standalone-required; from R2 §3.4)

```ts
import { openLedger } from '@scope/ledger'
import { sqliteStore } from '@scope/ledger/sqlite'
const ledger = await openLedger({}, { store: sqliteStore({ path: './runs.db' }), keystore })   // Q-48: content encrypted from its first write
const w = await ledger.createRun({ conversationId, principal: 'unknown', participantClass: 'native',
  specVersion: 'heniochos/ledger@1', effectiveEnvelope: 'absent', start: 'started' })
await w.append([{ kind: '_acme.step.noted', schemaVersion: 1, mediation: 'mediated', body: { step } }])
```

**`effects`** (standalone-required; from R3 §3.5)

```ts
import { createEffectGate } from '@scope/effects'
const { writer, lease } = await ledger.acquire(runId, { leaseMs: 30_000, holder })
const fx = createEffectGate({}, { writer, reader: ledger.reader(), lease }); await fx.recover()
const out = await fx.run(intent, decisionRecord, (p) => sendEmail(args, { idempotencyKey: p.key, signal: p.signal }))
```

**`profiles`** (C1; illustrative: I3 completes the API on K4's accepted design)

```ts
import { compileProfile } from '@scope/profiles'
const { overlays, digest } = compileProfile(profileDocument, { model: modelRef })   // HarnessProfile → overlay operations (§5.3 rule 6)
```

**`scheduler`** (C2; illustrative, R5) and **`engine-<name>`** (C2; illustrative, R6; R3, the provisional owner, is accepted)

```ts
import { createScheduler } from '@scope/scheduler'
const sched = createScheduler({}, { reader: ledger.reader(), wake: (runId) => myLoop.resume(runId) })
import { engineEffects } from '@scope/engine-<name>'                     // one package per engine
const fx2 = engineEffects({ policy }, { client: engineClient })         // the EffectGate contract over the engine's steps
```

### 7.3 Compute, Authority and Harness parts

**`egress`** (C1; illustrative, S4)

```ts
import { createEgressBroker } from '@scope/egress'
const broker = await createEgressBroker({ allow: ['api.anthropic.com'] }, { decide: dp, credentials })
const { baseUrl, placeholderKey } = broker.route('anthropic')           // the loop's own SDK points at the broker
```

**`trust`**, **`ifc`**, **`identity`** (C1, C2, C1; illustrative, S6, S5, L6)

```ts
import { verifyAdmission } from '@scope/trust';   const ok = await verifyAdmission(admissionRecord, { pkg, implDigest })
import { labelOf, checkFlow } from '@scope/ifc';  const flow = checkFlow([labelOf(segment)], { sink: 'net.fetch' })
import { createPrincipalResolver } from '@scope/identity'; const who = await createPrincipalResolver(cfg, {}).resolve(request)
```

**`hosting`** with an adapter (standalone-required; from H1 §3.4 depth 1 and 2)

```ts
import { createHostedParticipant } from '@scope/hosting'
import { codexAppServer } from '@scope/hosting-codex'
import { localLauncher } from '@scope/sandbox-local'
const run = createHostedParticipant({}, { adapter: codexAppServer({ approvalPolicy: 'untrusted' }),
  sandbox: localLauncher(), egress: broker, decide: dp, meter: guard, sink: mySink, clock })
  .start(runSpec, env)
const outcome = await run.done                                          // TerminalOutcome, mediation 'reported'
```

**`context`** (first adoption tier; from K2 §8.4 component kinds; the factory names are illustrative)

```ts
import { assemble, compact, createContextAssembler } from '@scope/context'
const ctx = createContextAssembler({}, { assemble: assemble.tiered(), compact: [compact.summarizeOldest({ triggerFractionOfWindow: 0.8 })],
  model, content })
const request = await ctx.assemble(projection, { kind: 'full' })      // tiered, cache-stable request for the loop's own model call
```

**`tools`** and **`tools-mcp`** (next tier; from K1 §3.3's `ToolRuntime` and K3; names of components follow K7 §5.8)

```ts
import { createToolRuntime, coding, args, output } from '@scope/tools'
import { mcpProvider } from '@scope/tools-mcp'
const rt = createToolRuntime({}, { providers: [coding.basic({ edit: { strategy: 'exact-unique' } }), mcpProvider({ command: ['node', 'srv.js'] })],
  args: [args.repair(), args.validateStrict()], output: output.spillToHandle({ thresholdChars: 10_000 }) })
const outcome = await rt.dispatch(call, { decide: dp, exec: box, effects: fx, signal })   // CallOutcome: ok | denied | tool_error | timeout | …
```

**`instructions`** (next tier; illustrative, K5)

```ts
import { loadInstructions } from '@scope/instructions'
const set = await loadInstructions({ files: ['AGENTS.md'] }, { exec: box })   // ordered InstructionSet with path, digest, trust (K2 open question 4)
```

**`verify`** (next tier; illustrative, K6)

```ts
import { testCommand } from '@scope/verify'
const v = testCommand({ argv: ['pnpm', 'test'], onNotScorable: 'escalate' })
const verdict = await v.validate({ exec: box, signal })                // passed | failed | not-scorable, shared with evals (A3 REQ-ARCH-117)
```

**`strategies`** (next tier; from K1 §4.3 and §4.5)

```ts
import { toolLoop } from '@scope/strategies'
const s = toolLoop({ onFinal: 'finish' }); let st = s.init(strategyContext)
for (;;) { const d = s.decide(st, observation); if (d.kind === 'finish' || d.kind === 'give_up') break
  const facts = await myExecute(d); st = facts.reduce((x, f) => s.reduce(x, f), st) }   // the loop interprets directives itself
```

### 7.4 Coordination, Measurement and Foundation parts

**`subagents`**, **`workflows`** (C1; illustrative, W1, W2), **`fleet`**, **`shared-state`** (C3; illustrative, W3, W4)

```ts
import { createSpawner } from '@scope/subagents'
const spawn = createSpawner({}, { start: (spec) => myLoopAsParticipant(spec), guard, decide: dp, sink })   // carve-on-spawn (K1 §5.5)
import { runWorkflow } from '@scope/workflows';     await runWorkflow(workflowDoc, { startRun: (node) => myLoop(node), writer })
import { reconcile } from '@scope/fleet';           await reconcile(trackerItems, { startRun: myLoop, reader })
import { createSharedState } from '@scope/shared-state'; const board = createSharedState({ name: 'plan' }, { writer, reader })
```

**`trace`** (standalone-required, C1; illustrative, T1 is designing it)

```ts
import { exportRun } from '@scope/trace'
await exportRun(ledger.reader(), runId, { exporter: myOtlpExporter, profile: 'no-content' })   // a projection; never writes run events
```

**`evals`** (standalone-required; S-HR1's one eval; illustrative, E3 is the provisional owner)

```ts
import { testCommandScorer, scoreRun } from '@scope/evals'
const score = await scoreRun({ runId, reader: ledger.reader() }, testCommandScorer({ argv: ['pnpm', 'test'] }, { exec: freshBox }))
```

**`experiments`** (standalone-required, C1; from E2 §3.7's adoption story, factory names illustrative)

```ts
import { createExperiment } from '@scope/experiments'
const exp = createExperiment(spec, { reader: ledger.reader(), scorers, startTrial: (cell, kase) => myLoop(cell, kase) })
const result = await exp.run({ signal })                                // verdicts over trials the adopter's loop ran
```

**`improve`**, **`interop`**, **`distribution`** (C2–C3, C1, C2; illustrative, I1, L2, U5)

```ts
import { proposeCandidate } from '@scope/improve';  const cand = await proposeCandidate(baseDefinition, experimentResult)   // proposes, never deploys
import { pythonBridge } from '@scope/interop';      const bench = await pythonBridge({ module: 'harbor' }, { exec: box })
import { installSkill } from '@scope/distribution'; await installSkill(skillRef, { verify: verifyAdmission })
```

**`contracts`** (foundation)

```ts
import { digest, canonicalize, type TerminalOutcome } from '@scope/contracts'
const outcome: TerminalOutcome = { kind: 'completed', reason: 'answered', cause: 'subject', verification: { status: 'not-run', required: false } }
const id = digest(myRecord)                                             // the same sha256 over JCS that every part computes
```

**`compose`** (foundation; S-HR4, from K7 §3.3)

```ts
import { createCompose, registryFromPackages } from '@scope/compose'
import { unwrap } from '@scope/contracts'; import { TOOLS_ARGS } from '@scope/contracts/compose'
const c = createCompose({}, { registry: await registryFromPackages(['@scope/context', '@scope/tools']) })
const plan = c.compile(definition)                                      // Result<ResolvedPlan, Issue[]>; issues carry paths
const asm = c.assemble(unwrap(plan), seams); const argsChain = unwrap(asm).chain(TOOLS_ARGS)   // a correctly ordered chain for any loop
```

**`documents`** (foundation, C1)

```ts
import { load } from '@scope/documents'
const doc = load(bytes, { kinds: ['RunSettings', 'Policy'] })           // Result<DefinitionDocument, Issue[]>; no tags, aliases or evaluation
```

**`testkit`** (tooling)

```ts
import { bareLoop, runKit } from '@scope/testkit'
const report = await runKit(mySandboxBackendKit, { loop: bareLoop({ model: replay(fixture) }) })   // a third-party backend runs the sandbox kit
```

### 7.5 Combining parts without the kernel (the flagship scenarios)

K7's S-HR1 (ledger, sandbox, evals) and S-HR2 (budget, authority) are the examples above composed in one loop; neither imports a composition:

```ts
import { openLedger } from '@scope/ledger'; import { sqliteStore } from '@scope/ledger/sqlite'
import { createLocalSandbox } from '@scope/sandbox-local'; import { scoreRun, testCommandScorer } from '@scope/evals'
import { createGuard, createBudgetMeter, resolveEnvelope } from '@scope/budget'; import { createDecisionPoint, presets } from '@scope/authority'
// S-HR2 adds the guard and the decision point around each step of the same loop; S-HR1 records, confines and scores it.
```

Platforms are an adopter class too (FND-P10-008): a platform's own runtime embeds the same parts behind its API (the `server` composition is Heniochos's own instance of that pattern), importing parts directly, never `sdk`.

### 7.6 Compositions: how they are used (not standalone by definition)

The six compositions wire parts and are leaves (A3 §5.1); their examples necessarily import the kernel or `sdk`:

```ts
import { createKernelFromAssembly } from '@scope/kernel'                // §5.4: a native Participant from a plan
import { codingAgent } from '@scope/sdk'                                // default composition: a definition document plus RunSettings (data, P10)
const run = codingAgent({ workspace: './ws', model: 'binding:model.default' }).start(task)   // sandbox on, budgets finite, deny-first
```

`reference-agent` is a CLI (U2), `server` an HTTP service (U4), `web` a browser app over `server` (U3), and `expose` serves any `Participant` over ACP or MCP (H2).

### 7.7 The index and its check

[`U1_artifacts/adoption-index.csv`](U1_artifacts/adoption-index.csv) has one row per example: part, imported packages, tier, status (from an owner's note or illustrative) and section. `check-graph.mjs`, given the index, asserts that every non-composition part has at least one example and that no example imports a composition (rule R9, §7.9).

### 7.8 OBS-K1-007: the kernel and a hand-rolled loop on one case (re-owned to L7)

OBS-K1-007 asks whether a hand-rolled loop of about 100 lines with the budget guard and the kernel produce the same terminal vocabulary, budget events and P-eval rows on one coding case. The composition unit is closed, so U1 designs the pairing fixture here and re-owns the obligation to L7, which builds fixtures and CI (superseding row in the closing section).

| Element | Design |
|---|---|
| Case | One C0 coding fixture from L7's set: a tiny repository with one failing test, solved by an edit and a test run |
| Model | Replay of a recorded model transcript (two variants): A completes in about six steps; B is the same transcript under `budget.steps = 3`, so it must end `budget_exhausted` |
| Loop H (no kernel) | The §7.1 bare loop plus `budget` (guard from `resolveEnvelope('default@1', overrides)`), `sandbox-local`, `tools` and `ledger`; it writes the header `[created, started]` and records its own steps with standard kinds where they fit (R2 §3.4) |
| Loop K (kernel) | `createKernelFromAssembly` with `@scope/strategies#toolLoop`, the same envelope, tools, sandbox and ledger store |
| Scoring | One `evals` test-command scorer reads both runs through `LedgerReader` |
| Oracle | (1) equal `TerminalOutcome` (kind, reason, cause, and `dimension` in variant B); (2) the same sequence of `budget.*` kinds and equal consumed totals per dimension; (3) equal P-eval rows (outcome class, score, tokens and cost with provenance, step count); (4) differences allowed only in the header (`compose.plan.bound` and `kernel.strategy.bound` absent from H), in `kernel.*` kinds and in producer references |
| Layers | fixture-verified at C0 (replay), then the same pairing live-executed in build round 1 (K1 §9.4) |
| Blocks | thesis T7 evidence; K1 REQ-KRN-124 acceptance |

### 7.9 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-U1-E1 | Every non-composition part has an example in the index; no example imports a composition (R9) | engineered (C0; this note) → fixture-verified (C0, examples compiled and run in CI) |
| AC-U1-E2 | Each C0 part's example runs in CI against the bare loop with only its listed imports installed | fixture-verified (C0) |
| AC-U1-E3 | The OBS-K1-007 pairing passes with fixtures, then live | fixture-verified (C0); live-executed (round 1) |

---

## 8. Cross-cutting: authority, tiers, theses and outline obligations

### 8.1 Authority and security obligations (consolidated)

| Obligation | Where | Source |
|---|---|---|
| No install-time code; no import-time I/O, environment or registry reads | §3.3 P9, §4.3 C1, C8 | F1; K7 REQ-KRN-200 |
| Vendor SDKs, including proprietary ones, are optional peers and never bundled | §3.3 P7 | K1 §3.2 |
| `contracts` holds no type that can carry a credential value | §3.11 | K4 §3.3; K7 §5.4 |
| Error messages and `toJSON` carry no captured content | §4.3 C4 | R2 F18; Q-48 |
| Untrusted schemas are validated without code generation | §4.7 | F3 (derivation) |
| Loosening a safety default is a breaking change | §6.3 V2 | Q-21 G1-3 |
| `ExecHandle` refuses without a verified `Authorization` when built with a decision point | §5.7 | S3 §4.9 |
| Definitions and documents evaluate nothing on load; one safe loader | §3.6 | K7 REQ-KRN-209 |

### 8.2 Tier hypotheses and build-round placement (Q-19)

| U1 deliverable | C0 (round 1) | C1 | Later |
|---|---|---|---|
| Package graph | 21 packages; graph, example and census checks in CI; peers; tier removability | 23 more packages as parts land; `documents` | 7 more |
| Conventions | all of C1–C11 | Bun and Deno conformance of the conventions (L7) | — |
| Reconciled contracts | plan digest with the full envelope; slots and knobs; the `Assembly` adapter; header; handles (`out`, `hist`); capability@2; effects schemas | component-host@1; `proc` and `in` handles; profile documents; research-only plans | — |
| Versioning | V1–V4, V8, V9 from the first publish | V6 trains; V7 first 1.0 releases | — |
| Examples | every C0 part's example run in CI; OBS-K1-007 fixture | examples of C1 parts run as their parts land | C2–C3 parts |

### 8.3 Theses touched

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | supports (weak) | Only R2's logical envelope is public; every part's payload schemas live in one place, readable without the producer (§3.5) |
| T2 enforced safety by default | supports (weak) | No ambient authority, content-free errors, non-generating validation of untrusted schemas, safety-default loosening as a breaking change (§8.1) |
| T3 harness as an experimental factor | supports | The plan digest now covers the whole envelope and the model adapter, so non-budget knobs are attributable from the plan alone (F12); research-only knobs are fenced (§5.3) |
| T4 hosted participants | neutral | Hosting is packaged as a part with adapter satellites; fidelity is H1's and H3's |
| T5 profiles and assumption debt | neutral | `HarnessProfile` becomes a document kind with debt status outside the digest (§5.3) |
| T6 verification as runtime | neutral | — |
| T7 library of parts | **supports (structural, conditional)** | Acyclic graph with `contracts` as the only shared dependency; 33 kernel-free examples; strategies and the envelope reachable without the kernel; a mechanical check (F11). Conditional on the kits passing in round 1 (OBS-K7-002) and on the counter-evidence that adopters may copy rather than import (K7 F13 counter-evidence, from P11 F22) |
| T8 integration as moat | supports (weak) | One contracts package and one schema source keep the parts integrable as a set while each is adoptable alone |
| T9 TS-first for systems layers | not touched | — |
| T10 small live core first | weakens (mild) | 21 C0 packages against A3's 17 C0 parts; every package adds a report, a kit and an example (§3.12) |

### 8.4 Outline obligations

| OL | Obligation (abridged) | Discharged by | Status |
|---|---|---|---|
| OL-004 | One-stop-shop single open-source repository and ecosystem | §3: one workspace, one scope, 51 packages over every A3 part, one `contracts`, one release train (§6.3 V6) | answered for packaging (U5, U6, X1 and X3 hold the rest) |
| OL-024 | Q-20: library of independently adoptable parts; kernel and reference agent optional | §3.3 P3, §3.4 (no part depends on a composition), §7 | answered |
| OL-036 | Each part adoptable by a hand-rolled harness without the kernel | §7 (33 examples, none importing a composition; R9), §7.8 (pairing fixture) | answered as a design; measured in round 1 (OBS-K7-002, OBS-K1-007 re-owned to L7) |
| OL-063 | All parts in one open-source repository, independently packaged | §3.3 P1, §6.3 V1 | answered |
| OL-120 | One schema source per contract; generated artefacts; drift fails the build | §4.3 C2, §5.11; REQ-DX-122, REQ-DX-123 | answered for the SDK (U4 applies the same source to the server API; L7 runs the gates) |

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| Q1a | Package boundaries and names | §3.3 P1, §3.4, `U1_artifacts/packages.csv`; F4, F10, F11 | answered (names wait for L4's scope, Q-15) |
| Q1b | Dependency direction between parts | §3.3 P3–P5, §3.4 (layers, rules R0–R9) | answered |
| Q1c | Public API conventions: schemas (zod vs TypeBox vs other) | §4.2, §4.3 C2–C3; F2, F3 | answered: TypeBox as the one internal source, JSON Schema 2020-12 as the public currency, Standard JSON Schema accepted at edges, no zod dependency |
| Q1d | Errors | §4.3 C4; F5 | answered |
| Q1e | Cancellation via `AbortSignal` | §4.3 C5; F1, F8 | answered |
| Q1f | Streams | §4.3 C7; F1 | answered |
| Q1g | Effect-TS or plain promises | §4.2, §4.3 C6; F9 | answered: plain promises |
| Q2a | Standalone-adoption example per part | §7.2–§7.6, `U1_artifacts/adoption-index.csv` | answered for all 33 non-composition parts; 18 are *illustrative* because their owner units have not designed the API (§7.1 rule 4) |
| Q2b | How the public API is versioned | §6 | answered |
| AC-1 | The package graph is acyclic | §3.4; F11 (check passes at every tier; five mutants fail it) | answered at design level; the CI form over real manifests is REQ-DX-104 (OBS-U1-001) |
| AC-2 | Every part has an install-and-use example that does not import the kernel | §7; R9 | answered for every non-composition part. The six compositions are not standalone by definition (A3 §5.1); their usage is shown in §7.6, and `kernel` and `sdk` necessarily import the kernel |
| Dispatch | Collect and disposition every register row that names U1 | §5.12 (44 rows) | answered: 39 resolved, 4 partly resolved, 1 routed |
| Dispatch | OBS-K1-007 pairing fixture, then re-own to L7 | §7.8; superseding row | answered |

## What I did not examine

1. **Nothing was built.** No workspace, manifest, import graph, API report or JSON Schema file exists; the graph check ran over `packages.csv`, the example check over `adoption-index.csv`. Disposition: **observation obligation OBS-U1-001** (L7, build round 1: the same rules over real manifests and import graphs, and AC-U1-A4's install-closure test).
2. **TypeBox's behaviour on untrusted schemas.** Whether `typebox` offers validation without code generation, how its JIT escapes schema content, and how it handles very large or deeply nested schemas were not examined; only the README's fallback sentence was read. Disposition: **observation obligation OBS-U1-002** (L3 with an L7 fixture) and open question 3.
3. **TypeBox's maintenance.** Only registry metadata and the `author` field were read; contributor counts, issue latency and the 0.x LTS line's policy were not. Disposition: **deferred to L3** (dependency admission).
4. **Absence claims across the nine repositories** (no API reports, no dated deprecation tags) rest on the worker's file-name and same-line scans (F6); multi-line JSDoc after a `@deprecated` line was not read. Disposition: **out of scope** beyond F6's wording, which states the scan's limit.
5. **Bun and Deno** behaviour of the conventions (`require(esm)`, `process.emitWarning`, `AbortSignal.any`, `Symbol.asyncDispose`) was not checked; the local Node is v25.2.1, not an LTS line, and was not used for any claim. Disposition: **deferred to L7** (C1 conformance, REQ-PLAT-104).
6. **Other TypeScript SDKs** (Google ADK JS, Inkeep, Strands, Agno and others) were not read for conventions. Disposition: **out of scope**; the nine read are the TypeScript SDKs the P units audited at code level.
7. **Effect-TS** was assessed from registry metadata and the incumbents' manifests only; its documentation and code were not read. Disposition: **out of scope** (the rejection rests on the adoption derivation, F9).
8. **Vendor SDK licences.** The Claude Agent SDK's licence text was not read; U1 relies on K1 §3.2's statement that it is proprietary. Disposition: **deferred to L3**.
9. **Owners' APIs for 18 parts.** The illustrative examples fix only the adoption shape; the names and signatures are their owners'. Disposition: **deferred to** R5, R6 (engine adapters; their provisional owner R3 is accepted), I3 (profiles, on K4's accepted design), S4, S6, S5, L6, K5, K6, W1, W2, W3, W4, T1, E3, I1, L2 and U5.
10. **The component-host framing.** Codex's code-mode host protocol (K3 F21) was not read; the JSON-RPC 2.0 line framing is a design choice aligned with MCP's and ACP's stdio transports. Disposition: **deferred to L7** (component-host conformance and OBS-K7-004).
11. **The accepted notes beyond their anchors.** P1, P5, P6, P7, P9, P10, P11 and P12 were not re-read, and P3 only at its seam-stability lesson; where this note relies on them it names the accepted note or register row it read them through. The dispatch listed them for incumbent conventions, which this unit read at code level instead (F1–F6). Disposition: **out of scope**.

## Open questions

No operator ruling is required, and no §Q row is proposed. Each question names a unit that has not been accepted.

1. **X1: the part map and vocabulary syncs.** (a) Accept `strategies` (Harness) and `documents` (Foundation) as parts, or record them as packages of `kernel` and `compose` (§3.6). (b) Re-sync `parts.csv`: six parts drop `compose`, and split `depends_on` into seam and implementation dependencies (§3.3 P4). (c) Sync the frozen notes: `capability@2` wording in K3, K7 §5.4 and S1 REQ-SEC-112; the handle grammar (`proc`, `read_handle`) in K2 and K3; rename K3's code-mode `Cell`; rule on `Mediation` (FND-K2-022); the handling rows for `paused` and `compaction` (FND-K4-021, with K2 §8.2's answer); slot keys in K7 and K1 (§5.3).
2. **L4: names and release mechanics.** The npm scope and package names (Q-15; A3 open question 12); the versioning tool (changesets or an equivalent) and the API report tool; when `contracts` reaches 1.0; whether the release train is the `sdk` package itself or a separate manifest (§6.3 V6, V7).
3. **L3: dependencies.** Admit TypeBox at an exact pin despite its cadence (F3), and settle untrusted-schema validation (OBS-U1-002); admit a YAML parser for `documents`; admit the development tools named in F6; rule on vendor SDKs as optional peers, including the proprietary Claude Agent SDK (§3.3 P7); admit the QuickJS and Cedar satellites' dependencies (S3 and K3 open questions).
4. **L7: enforcement.** Build the CI forms of rules R0–R9 over real manifests and per-entry-point import graphs (REQ-DX-104); the contracts census (REQ-DX-123); schema-drift and API-report gates (REQ-DX-122, REQ-DX-167); the abort, brand and untrusted-schema fixtures (AC-U1-B5 to B7); RFC 8785 vectors; component-host@1 conformance; and the OBS-K1-007 pairing fixture (§7.8).
5. **T3: usage and accounting.** The `UsageRecord` additions H1 needs (an egress channel and an accumulation scope, §5.11); a `tool` usage purpose (FND-K3-024 item 4); compaction accounting, the `steps` exclusion and `INV-K2-1` (FND-K2-023 item 6); the `createBudgetMeter` configuration schema.
6. **W1: child plans.** Confirm that a child's effective envelope is the per-dimension minimum of its plan's envelope and the carve, recorded on its header, and that the child's plan digest is its own (§5.1 rule 3).
7. **X3: architecture convergence.** Confirm the standalone-required set with `strategies` and `documents` (FND-A3-003, FND-K7-015); rule on FND-R3-020; confirm that `ledger` implements the run lease (§5.9); record ESM-only packaging, TypeBox as the schema source and the rejection of an effect system as ADR candidates with refresh conditions (a TypeBox major or maintenance change; Node dropping `require(esm)` stability; Standard Schema 2.0).
8. **S6: in-realm isolation and admission.** Assess Hardened JavaScript compartments (U1 adds no placement class at C0 or C1, §5.7); define the admission record that in-process placement references; forward idempotency keys through admitted MCP mappings (FND-R3-005).
9. **U2: the reference agent.** Import only stable entry points (§6.3 V3); set the interactive default of `turns.keepOpen` (§5.3 rule 7); adopt or replace `default@1`, now shipped by `budget` (§5.1 rule 6).
10. **K6: the completion gate.** Map a definition's `verify.stopOn` to the task contract that `createKernelFromAssembly` passes to the kernel (§5.4; FND-K7-019).
11. **U6: documentation.** Generate each part's docs page from its §7 example (compiled in CI) and its API report (G1-1: every part needs its own docs).

## Spec requirements emitted

Proposed, within REQ-DX-100 … REQ-DX-199. 58 ids are used, in groups with deliberate gaps: package graph 100–113, conventions 120–134, contract reconciliation 140–158 (150 is the adoption-example requirement), versioning 160–168, adoption fixture 180. The rest are unused.

**Package graph (§3)**
- REQ-DX-100 — Each part has one core package named after its part id under one npm scope; a satellite package `<part>-<suffix>` exists only to isolate a third-party runtime dependency, a native binary or a vendor SDK, and code needing only a runtime built-in sits behind a subpath export of the core package. · engineered · C0 · F4, F11
- REQ-DX-101 — `contracts` is the only package every part shares; it exports only types, TypeBox schemas and pure contract functions, depends at run time only on TypeBox and `node:` built-ins, and performs no I/O, clock, environment or randomness access. · fixture-verified (AC-U1-A3) · C0 · F4
- REQ-DX-102 — Every package depends on `contracts`; a part depends on another part's package only through an implementation edge listed in the package graph, and receives every other collaborator as an injected seam typed in `contracts`. · engineered · C0 · F11, F13
- REQ-DX-103 — The package graph is acyclic at every tier and no part depends on a composition (`kernel`, `sdk`, `reference-agent`, `server`, `web`, `expose`), as checked by rules R0 to R9. · fixture-verified (AC-U1-A1) · C0 · F11
- REQ-DX-104 — CI applies the graph rules to the built packages' manifests, to every public entry point's import graph and to `devDependencies`, and fails on any deep import or undeclared Heniochos import. · fixture-verified · C0 · F11
- REQ-DX-105 — An edge introduced at tier T targets a package of tier T or lower, and with every package above C0 removed the C0 set builds and passes its kits. · fixture-verified (AC-U1-A2) · C0 · F11
- REQ-DX-106 — No core part package has a third-party runtime dependency, except `contracts` (TypeBox) and `documents` (a YAML parser). · fixture-verified · C0 · F4
- REQ-DX-107 — Adapter satellites declare vendor SDKs as optional peer dependencies, never bundle them, and refuse at construction with a typed reason naming the missing peer. · fixture-verified · C1 · F11 (§3.3 P7)
- REQ-DX-108 — Every package declares `contracts`, and every satellite its core package, as a peer dependency at a caret range of the major, so an install holds one copy; a part refuses with `contracts/version_mismatch` when loaded against an incompatible `contracts` major. · fixture-verified · C0 · F5
- REQ-DX-109 — No published package has an install script; native helpers ship as per-platform optional dependencies and are digest-checked before first use. · fixture-verified (AC-U1-A5) · C0 · F11 (§3.3 P9)
- REQ-DX-110 — `sdk` re-exports parts and provides default compositions as definition documents and run settings plus assembly code; it adds no mechanism, and a program using the parts directly behaves identically. · fixture-verified (census) · C0 · F4
- REQ-DX-111 — A `strategies` package holds the control strategies (`tool-loop` and `verify-retry` at C0) and their combinators, depends only on `contracts`, and no strategy imports the kernel. · fixture-verified (kit S0, S2) · C0 · F10
- REQ-DX-112 — A `documents` package is the one safe loader for every document kind under K7's parse rules; `compose`, `authority` and `profiles` load documents only through it, and loading evaluates nothing. · fixture-verified · C1 · F10
- REQ-DX-113 — A type or schema enters `contracts` only if two packages without a dependency between them both use it in a seam, a ledger payload, a document or a process-boundary message; `contracts` is cut into per-plane subpaths, each with its own API report. · engineered · C0 · F7

**Public API conventions (§4)**
- REQ-DX-120 — Every package is ESM-only with an explicit `exports` map of named subpaths carrying `types`, ships compiled JavaScript with declarations, has no top-level await and no import-time effects, and declares `engines.node` at the oldest supported LTS minimum (`>=24.15.0` while v24 is the floor). · fixture-verified (AC-U1-B1) · C0 · F8
- REQ-DX-121 — Core parts use only `node:` built-ins and web-standard globals and do not rely on `AsyncLocalStorage`, `async_hooks` or `diagnostics_channel` for correctness; run identity, signals and seams are passed explicitly. · fixture-verified · C0 · F1
- REQ-DX-122 — Every recorded, exchanged or documented shape has exactly one TypeBox definition; its TypeScript type is derived from it, its JSON Schema 2020-12 file is generated by serialisation and committed, and CI fails when regeneration differs. · fixture-verified (AC-U1-B2) · C0 · F3, F7
- REQ-DX-123 — Every contract type has one declaration site, and a CI census fails when a name exported by `contracts` is declared again in any package. · fixture-verified · C0 · F7
- REQ-DX-124 — Public APIs accept adopter schemas as JSON Schema or `StandardJSONSchemaV1`, normalise them once at registration to JSON Schema 2020-12 (refusing `schema_unconvertible`), record only the normalised schema, and expose no TypeBox, zod, Effect or Node-stream type in any public signature. · fixture-verified (AC-U1-B3, AC-U1-B4) · C0 · F2, F3
- REQ-DX-125 — A schema from an untrusted source (an unadmitted MCP server or component) is validated without generating code. · fixture-verified (AC-U1-B7) · C0 · F3
- REQ-DX-126 — Expected failures are values of the operation's own outcome type (or `Result` where none exists); errors are thrown only for construction refusals, broken documented preconditions and infrastructure faults in operations without an outcome type. · fixture-verified · C0 · F5
- REQ-DX-127 — Every thrown error is a `HeniochosError` with a stable `<part>/<code>` code, its part, `retryable` and `cause`, recognisable across duplicated copies through a `Symbol.for` brand, and its message and JSON form contain no captured content. · fixture-verified (AC-U1-B6) · C0 · F5
- REQ-DX-128 — Every operation that waits on I/O, a process, a model or a human takes `signal?: AbortSignal` in a trailing options object; on abort it settles with its cancelled variant or rejects with the caller's `signal.reason`. · fixture-verified (AC-U1-B5) · C0 · F1, F8
- REQ-DX-129 — Asynchronous APIs are plain promises and decisions and folds are synchronous pure functions; no effect system appears in a public signature; long-lived handles have an idempotent `close()`. · engineered · C0 · F9
- REQ-DX-130 — Event streams are `AsyncIterable`, byte streams are web `ReadableStream<Uint8Array>`, a stream with a terminal event emits exactly one, and ending iteration early releases what the stream owns. · fixture-verified · C0 · F1
- REQ-DX-131 — Parts are created by `createX(config, deps)` or `openX(config, deps)`, where `config` is JSON-compatible data validated against the part's published schema and `deps` holds seams only; parts read no environment, file or registry to find configuration, accept injected clocks, id sources and randomness, and throw `RefusedError` with a typed `Refusal` for a missing seam or invalid configuration. · fixture-verified (kit S3a) · C0 · F4, F5
- REQ-DX-132 — Identifiers follow one grammar per kind (event kinds `<part>.<noun>.<verb>`, schema ids `heniochos/<name>@<major>`, slot keys `<part>/<name>@<major>`, component kinds `<package>#<export>`, error codes `<part>/<code>`, deprecation codes `HENIOCHOS_DEP_<nnnn>`), field names are lower camelCase, and the `_` prefix is reserved for third-party extensions. · engineered · C0 · F7
- REQ-DX-133 — Records crossing a package, process or storage boundary are I-JSON (no class instances, dates, maps or bigints), state absence with explicit values, and keep integers below 2^53. · fixture-verified · C0 · F7
- REQ-DX-134 — Parts never write to standard output or error; diagnostics go to an injected callback and deprecation warnings are emitted once per process with their code. · fixture-verified · C0 · F6

**Contract reconciliation (§5)**
- REQ-DX-140 — `RunSettings` carries the execution envelope as a profile plus overrides; compilation resolves it into `ResolvedPlan.bindings.envelope` with every dimension a number or `'not-enforced'`; a top-level run whose recorded `effectiveEnvelope` differs from it is refused `definition_invalid`, and a child's effective envelope is the per-dimension minimum of its plan's envelope and its carve. · fixture-verified · C0 · F12
- REQ-DX-141 — The plan digest covers component code and configuration, the model reference and adapter identity, the whole resolved envelope, the effect policy, and the policy, sandbox, workspace and profile digests; it excludes price tables, capability snapshots and a hosted participant's reported version, which are recorded beside it. · fixture-verified · C0 · F12
- REQ-DX-142 — Envelope profiles and `resolveEnvelope` ship in `budget`, so a loop without the kernel resolves the same profile the kernel uses. · fixture-verified · C0 · F12
- REQ-DX-143 — Slot keys take the form `<part>/<name>@<major>`, their constants live in `contracts/compose`, and the slot catalogue includes the kernel's decision and outcome-observer slots and `context/notice@1`. · engineered · C0 (C1 slots as their owners land) · F13
- REQ-DX-144 — Knobs are declared only as `KnobSpec` (bounds in the JSON Schema) and digested only as `configDigest`; a plan that sets a research-only knob away from its default is marked `researchOnly`, refused by production compositions and accepted by experiments only under purpose `research`. · fixture-verified · C0 (research flag C1) · F12
- REQ-DX-145 — `HarnessProfile` is a document kind with the K7 envelope and K4 body, loaded by `documents`, and its digest excludes debt status. · fixture-verified · C1 · F10
- REQ-DX-146 — The parts that own slots export pure binders from an `Assembly` to their runtime objects, and `kernel` exports `createKernelFromAssembly`, so the kernel, a hand-rolled loop and an experiment cell consume the one `Assembly` type in `contracts`. · fixture-verified (K7 AC-A5) · C0 · F13
- REQ-DX-147 — `KernelDefinition` carries the run's `PlanBinding` instead of a definition hash, and the kernel writes R2's header group with `compose.plan.bound` at seq 2. · fixture-verified · C0 · F12
- REQ-DX-148 — `EventSink` is the minimal append seam and `RunWriter` extends it with run id, fence and head; sequence positions are numbers. · engineered · C0 · F7
- REQ-DX-149 — Handles use one grammar (`out`, `hist`, `in`, `proc`, `_`-prefixed extensions) with lineage-monotonic ordinals and one dereference path (`read` with a handle at C0, `read_handle` from C1); `proc` handles are live bindings kept through compaction that resolve `ended` after their session exits or the run resumes. · fixture-verified · C0 (`out`, `hist`); C1 (`in`, `proc`) · F7
- REQ-DX-151 — `contracts` carries `heniochos/capability@2` only; the kernel passes the decision context on every decision, requests budget extensions as `budget.extend`, hands the `Authorization` to `ExecHandle`, and ends a run whose decision point keeps faulting `failed/seam_fault` with cause `infrastructure`. · fixture-verified · C0 · F7
- REQ-DX-152 — The model capability and price records carry per-model cache facts (maximum breakpoints, automatic opt-in, write premiums per TTL), native compaction, mid-conversation system support, tool deferral, freeform and provider tools, and each model call records the requested and applied strict mode. · fixture-verified · C0 (cache and strict echo); C1 (the rest) · F12
- REQ-DX-153 — `contracts` carries the effect lifecycle types with K3's `EffectSpec` extended by probes, compensation from key or snapshot and `absenceSafe`, and exports the idempotency-key derivation as a pure function. · fixture-verified · C0 · F7
- REQ-DX-154 — The `ledger` package implements run leases on the run row beside the fence; `effects` consumes them through the `RunLease` seam; `sandbox` and `hosting` implement `ComputeFence`. · fixture-verified · C0 · F11
- REQ-DX-155 — `heniochos/component-host@1` messages are schemas in `contracts/compose`, framed as JSON-RPC 2.0 objects one per line on the host process's standard streams, with integer versions, slot-key capabilities and typed refusals; the host side is in `compose` and the child side in `@scope/compose/host`. · fixture-verified · C1 · F10
- REQ-DX-156 — `hosting` holds the adapter SPI and the launch envelope; each participant family is a satellite implementing it; the types other parts read are in `contracts/harness`. · engineered · C1 · F11
- REQ-DX-157 — One `UsageRecord` type (K4's) serves model calls and hosted participants, `Mediation` keeps its three values until X1 rules otherwise, and `Cell` in `contracts` names the experiment cell only. · engineered · C0 · F7
- REQ-DX-158 — `canonicalize`, `digest` and `keyedDigest` are pure functions in `contracts` used by every part that hashes, and refuse integers above 2^53 − 1 and non-finite numbers instead of rounding them. · fixture-verified · C0 · F7

**Adoption (§7)**
- REQ-DX-150 — Every non-composition part has an install-and-use example that imports no composition, is compiled and run in CI against the bare loop, and becomes the part's documentation example; an index of examples is checked by rule R9. · fixture-verified (AC-U1-E1, AC-U1-E2) · C0 for C0 parts, otherwise the part's tier · F11
- REQ-DX-180 — A fixture runs one coding case through a hand-rolled loop with the budget guard and through the kernel, on one ledger and one scorer, and requires equal terminal outcomes, equal budget-event sequences and totals, and equal P-eval rows, differing only in the header, `kernel.*` kinds and producer references; the same pairing then runs live. · fixture-verified (C0); live-executed (round 1) · C0 · F13

**Versioning and deprecation (§6)**
- REQ-DX-160 — Packages follow semantic versioning independently, and any break of a stable entry point is a major of that package. · fixture-verified (AC-U1-D1) · C0 · F6
- REQ-DX-161 — A breaking change includes removing a closed-vocabulary value or an emitted event kind, changing a schema id's major or a payload's schema version without an upcaster, loosening a safety default, removing a satellite and moving an entry point between packages. · engineered · C0 · F6
- REQ-DX-162 — Experimental exports exist only under `./experimental` subpaths and may break in minors; the `sdk` defaults and the reference agent import none; nothing marked internal is exported. · fixture-verified (AC-U1-D4) · C0 · F6
- REQ-DX-163 — Every deprecation carries a since-version, a removal date at least six months after the deprecating release, a replacement and a `HENIOCHOS_DEP_*` code, warns once per process, is listed in a generated registry, and is removed only in a major released on or after its date; a lint fails on a missing field or a past-due symbol. · fixture-verified (AC-U1-D2) · C0 · F6
- REQ-DX-164 — Record and document schemas carry their own versioned ids, independent of package versions; a schema major runs beside the previous one, document `apiVersion`s retire on a one-year cycle, and ledger kinds are never migrated. · engineered · C0 · F6
- REQ-DX-165 — Each `sdk` release pins exact versions of the packages it re-exports, and is published only when every kit and the census pass against that set. · fixture-verified (AC-U1-D3) · C1 · F6
- REQ-DX-166 — A package publishes `0.x` until its part's tier ships and reaches `1.0.0` when its conformance report is public; `contracts` reaches 1.0 first, and the reference agent's first public release imports only packages at 1.0 or later. · engineered · C1 · F6
- REQ-DX-167 — Each public entry point has a committed API report, and CI fails when the report changes without a recorded version bump of at least the implied size. · fixture-verified (AC-U1-D1) · C0 · F6
- REQ-DX-168 — A Node LTS line is dropped only at its end of life and only in a major release; adding a runtime's conformance is a minor. · engineered · C0 · F8

## Proposed register entries

CSV fragments for the coordinator to merge. Workers never edit the registers.

**sources.csv** (new rows only). Reused, not re-proposed: the A2 manifest rows for PIN-001 (`mastra-ai/mastra`), PIN-002 (`VoltAgent/voltagent`), PIN-005 (`earendil-works/pi`), PIN-016 (`openai/openai-agents-js`), PIN-020 (`cloudflare/agents`), PIN-021 (`vercel/ai`), PIN-032 (`langchain-ai/langgraphjs`), PIN-053 (`temporalio/sdk-typescript`) and PIN-069 (`modelcontextprotocol/typescript-sdk`), all read at their pins; DECISIONS (Q-6, Q-11, Q-19, Q-20, Q-21, Q-41, Q-46, Q-47, Q-48). Accepted program notes are cited by path and are not sources rows.

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U1-001,npm:typebox@1.3.37,TypeBox published package (unpacked under ~/heniochos-audits/_packages/U1/),sinclairzx81 (npm),2026-10-23T01:34:24Z,typebox@1.3.37 dist.shasum 7006dc1bb4113c93d51d85689bf9054139c3033f,inspected-code,"package.json and readme read; build searched for '~standard' only; the JIT compiler's code generation and escaping not read (OBS-U1-002)"
SRC-U1-002,npm:@standard-schema/spec@1.1.0,Standard Schema and Standard JSON Schema interfaces (published package),Standard Schema (npm),2026-10-23T01:34:24Z,@standard-schema/spec@1.1.0 dist.shasum a79b55dbaf8604812f52d140b2c9ab41bc150bb8,inspected-code,dist/index.d.ts read at the StandardJSONSchemaV1 declaration only
SRC-U1-003,npm:zod@4.6.7,zod published package,colinhacks (npm),2026-10-23T01:34:24Z,zod@4.6.7 dist.shasum e806cf64a7f4e37635ce9f2f52c04c3766f75e5b,inspected-code,"package.json dependencies and v4/core/standard-schema.d.ts jsonSchema converter only"
SRC-U1-004,npm view (typebox time and 1.4.3; effect 4.0.0 to 4.0.6; yaml; ajv; valibot; arktype),npm registry metadata for schema and runtime-library candidates,npm registry,2026-10-23T01:32:46Z,"typebox 1.3.10..1.4.3 publish times; typebox@1.4.3 dist.shasum a859f3ea9694b2ec811b9bc298126ce98b05c4be; effect@4.0.6 dist.shasum d92f3cdc1c7bd240eac7142db17e649a3850135e, unpacked 53470246 bytes; yaml 2.9.1 ISC; ajv 8.20.0 MIT 4 deps; valibot 1.5.0 MIT; arktype 2.2.9 MIT",official-docs,"Registry metadata only (versions, licences, dependency lists, publish times, sizes); no tarball read except SRC-U1-001 to -003; window 01:32:46Z-01:32:57Z"
SRC-U1-005,npm view (@microsoft/api-extractor; @changesets/cli; publint; @arethetypeswrong/cli; dependency-cruiser),npm registry metadata for API-report and package-hygiene tools,npm registry,2026-10-23T01:35:29Z,"api-extractor 7.59.4 MIT 13 deps (2026-10-06); changesets/cli 3.0.3 MIT 21; publint 0.3.25 MIT 4; attw 0.18.5 MIT 7; dependency-cruiser 18.7.0 MIT 18 (2026-10-19)",official-docs,Registry metadata only; tools not run
SRC-U1-006,https://nodejs.org/docs/latest-v24.x/api/modules.html,Modules: CommonJS modules (Loading ECMAScript modules using require()),Node.js project,2026-10-23T01:35:45Z,Node.js v24.22.1 documentation; sha256 prefix 7bee31721c351cec,official-docs,History table and requirements list of require(esm) read; Bun and Deno behaviour not covered
SRC-U1-007,https://nodejs.org/docs/latest-v24.x/api/globals.html,Global objects (AbortSignal.any),Node.js project,2026-10-23T01:35:45Z,Node.js v24.22.1 documentation; sha256 prefix 60601831bba4f77f,official-docs,AbortSignal.any section only
SRC-U1-008,docs/design/U1_artifacts/contracts-census.mjs over docs/design/*.md,Contracts census of TypeScript declarations in accepted design notes,U1 (local measurement),2026-10-23T01:36:08Z,11 design notes at the working tree of program/wave-1; output docs/design/U1_artifacts/contracts-census.csv,local-measurement,"Line-start interface/type declarations inside ts fences only; differently named duplicates not detected"
SRC-U1-009,docs/design/U1_artifacts/check-graph.mjs over packages.csv and adoption-index.csv,Package-graph and adoption-example check with five mutants,U1 (local measurement),2026-10-23T02:07:18Z,"output docs/design/U1_artifacts/check-graph.out.txt; mutants 01:40:32Z and 01:58:43Z",local-measurement,Runs over declared CSVs; real manifests and import graphs do not exist yet (OBS-U1-001)
SRC-U1-010,find/node count of package.json manifests in the Mastra and VoltAgent clones,God-package dependents count,U1 (local measurement),2026-10-23T01:35:29Z,"mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f (141 of 189 public manifests depend on @mastra/core; excluding ee/, examples, templates, e2e); VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70 (27 of 35, excluding examples)",local-measurement,dependencies and peerDependencies only; private or unnamed manifests skipped; a subagent's different exclusions gave 127 of about 168 for Mastra
SRC-U1-011,find/node scan of 874 package.json manifests in nine clones for effect or @effect/* runtime dependencies,Effect-TS usage scan,U1 (local measurement),2026-10-23T01:44:23Z,the nine A2 pins listed above,local-measurement,"dependencies, peerDependencies and optionalDependencies; two hits, both private (vercel/ai examples/ai-functions, cloudflare/agents site/agents)"
SRC-U1-012,find and grep over the nine clones' working trees (api-extractor configs and API reports; @deprecated tags in .ts and .mts),Deprecation and API-report scan,U1 (local measurement),2026-10-23T02:08:18Z,the nine A2 pins listed above,local-measurement,"find at 02:08:10Z (two Mastra api-extractor.json files, no reports); grep at 02:08:18Z (1,463 tags; same-line only, multi-line JSDoc not read)"
```

**findings.csv** (F1–F13 in order, then 43 superseding rows for the register rows U1 resolves or partly resolves; the verification status is in each rationale)

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-U1-001,U1,major,"Nine incumbent TypeScript agent SDKs converge on plain promises, AbortSignal cancellation in an options object and AsyncIterable streams; no published package of 874 manifests depends on Effect-TS",open,"VERIFIED (inspected-code at nine pins; local-measurement scan): grounds conventions C5-C7",U1 §4.3; REQ-DX-128 to REQ-DX-130,docs/design/U1_sdk_packages.md#F1
FND-U1-002,U1,major,"The convergent public schema input is Standard Schema with a JSON Schema converter, normalised once; JSON Schema targets differ between SDKs (draft-2020-12 vs draft-07); only pi uses TypeBox natively",open,"VERIFIED (inspected-code; @standard-schema/spec 1.1.0 read): Heniochos accepts JSON Schema or StandardJSONSchemaV1 and normalises to 2020-12",U1 §4.3 C3; REQ-DX-124,docs/design/U1_sdk_packages.md#F2
FND-U1-003,U1,major,"TypeBox 1.x builds JSON Schema values with no runtime dependencies and validates plain JSON Schema to 2020-12, but released 32 versions in 81 days and does not implement Standard Schema; zod 4 implements Standard JSON Schema as a converter",open,"VERIFIED (published packages and registry metadata): TypeBox is the one internal schema source and never appears in public types; exact pin and cadence for L3",U1 §4.3 C2; REQ-DX-122; L3 (admission),docs/design/U1_sdk_packages.md#F3
FND-U1-004,U1,minor,"Mastra and VoltAgent each grew a god-package core (30 and 44 runtime dependencies) that 141 of 189 and 27 of 35 of their public packages depend on",open,"VERIFIED (local-measurement): Heniochos's one shared package holds types, schemas and pure contract functions only",U1 §3.3 P2 and P6; REQ-DX-101; REQ-DX-106,docs/design/U1_sdk_packages.md#F4
FND-U1-005,U1,minor,"Incumbents throw typed errors; the AI SDK, MCP SDK and Temporal brand them with a Symbol.for marker because duplicated bundles break instanceof",open,"VERIFIED (inspected-code): one HeniochosError base with a stable code and a cross-bundle brand; expected failures stay typed values",U1 §4.3 C4; REQ-DX-126; REQ-DX-127,docs/design/U1_sdk_packages.md#F5
FND-U1-006,U1,major,"No incumbent of nine publishes API reports or dates its deprecations; only the MCP SDK documents a deprecation window; versioning splits between lockstep and independent",open,"VERIFIED (worker scans of nine trees: API Extractor only in Mastra with reports disabled; 1,463 @deprecated tags, none dated on the tag line): API report gate, dated deprecations, independent versions with an sdk release train",U1 §6; REQ-DX-160 to REQ-DX-167; L4 (tooling),docs/design/U1_sdk_packages.md#F6
FND-U1-007,U1,major,"The eleven accepted design notes declare 14 type names in more than one note, 13 with different text: eight refinements, two vocabulary versions and three conflicts (UsageRecord H1/K4, Mediation H1 vs A3/R2, Cell E2/K3)",open,"VERIFIED (local-measurement, contracts census): one declaration site per contract type, a CI census, and rulings or routes for the three conflicts",U1 §5.11; REQ-DX-123; REQ-DX-157; T3 (UsageRecord); X1 (Mediation; Cell rename),docs/design/U1_sdk_packages.md#F7
FND-U1-008,U1,minor,"On Node v24 require(esm) is stable from v24.15.0 for modules without top-level await, and AbortSignal.any exists since v20.3.0",open,"VERIFIED (official-docs, Node v24.22.1): ESM-only packages with no top-level await and engines.node >=24.15.0",U1 §4.3 C1; REQ-DX-120,docs/design/U1_sdk_packages.md#F8
FND-U1-009,U1,minor,"Effect 4 is a three-week-old major (4.0.0 on 2026-10-01; 53 MB unpacked) used by no incumbent agent SDK, and an effect system in public signatures would force adopters onto its runtime",open,"VERIFIED (registry metadata) plus derivation: plain promises; an Effect adapter can only ever be an optional outside package",U1 §4.2; REQ-DX-129,docs/design/U1_sdk_packages.md#F9
FND-U1-010,U1,minor,"Control strategies and the safe document loader each need their own package (strategies, documents) because their consumers must not load the kernel or the composer",open,"VERIFIED (derivation over K1 §4.5, K7 §5.3 and S3 open question 14): two packages added and proposed to X1 as parts",U1 §3.6; REQ-DX-111; REQ-DX-112; X1 (parts.csv),docs/design/U1_sdk_packages.md#F10
FND-U1-011,U1,major,"The proposed graph of 51 packages is acyclic at every tier with depth four, every non-composition part has a kernel-free example, and the check rejects five injected violations",open,"VERIFIED (local-measurement over the declared CSVs): the CI form over real manifests and import graphs is OBS-U1-001",U1 §3.4 and §7.7; REQ-DX-103; REQ-DX-104; REQ-DX-150; L7,docs/design/U1_sdk_packages.md#F11
FND-U1-012,U1,major,"The plan digest should cover what Heniochos executes and configures, including the whole execution envelope and the model adapter, and leave price tables and capability snapshots beside it",open,"VERIFIED (derivation over K7, K1, K4, R2, E2): resolves FND-K7-018 and E2 open question 9 for U1",U1 §5.1 and §5.2; REQ-DX-140; REQ-DX-141; W1 (child plans),docs/design/U1_sdk_packages.md#F12
FND-U1-013,U1,minor,"An Assembly reaches the kernel through slot binders owned by the slot-owning parts plus createKernelFromAssembly, so the kernel, a hand-rolled loop and an experiment cell share one interface",open,"VERIFIED (derivation over K7 §3.3-§3.11 and K1 §3.3): resolves FND-K7-021",U1 §5.4; REQ-DX-146; K6 (stopOn mapping),docs/design/U1_sdk_packages.md#F13
FND-A3-003,A3,note,"Q-20's standalone list omits budget, authority and hosting, without which a hand-rolled loop adopting sandbox+ledger has no decision point or cost cap",accept,"Resolved by U1: budget, authority and hosting are standalone-required packages with kernel-free examples; X3 confirms the set at G2 (superseding row proposed by U1)",U1 §3.4 and §7.2-§7.3; X3 (G2 confirmation),"docs/design/U1_sdk_packages.md §3.4, §7"
FND-P2-008,P2,major,"Cordis is a design model for compose, not a mandatory substrate (breaks H7 standalone adoption; no authority or durability guarantees)",accept,Resolved by U1: no Cordis dependency anywhere in the package graph; parts take seams by constructor injection (C8) (superseding row proposed by U1),"U1 §3.3 P4 and §4.3 C8; REQ-DX-102, REQ-DX-131","docs/design/U1_sdk_packages.md §3.3, §4.3"
FND-P3-004,P3,major,"Library-of-parts risk: the most visible products on pi's published loop SDK forked it (OpenClaw; oh-my-pi); parts need seam stability, policy neutrality and host decision seams",adapt,Resolved by U1: dated deprecations and API reports give seam stability (§6); host decision seams are the kernel/decision.*@1 slots (§5.3); switchable embedded policies stay K7 kit stage S3(b) (superseding row proposed by U1),"U1 §5.3 and §6; REQ-DX-143, REQ-DX-160 to REQ-DX-167","docs/design/U1_sdk_packages.md §5.3, §6"
FND-P10-008,P10,minor,Dify's new agent runtime embeds Pydantic AI and pydantic-ai-harness,accept,"Resolved by U1: platforms are an adopter class shown in the adoption section; they embed parts directly, never sdk (superseding row proposed by U1)",U1 §7.5,docs/design/U1_sdk_packages.md §7.5
FND-P11-022,P11,info,"OL-036 adoption order derived: budget, authority, context, sandbox, hosting first, each with a kit against a ~100-line loop",accept,"Resolved by U1: adoption examples ordered budget, authority, sandbox, model first over one bare loop; L7 builds the kits (superseding row proposed by U1)",U1 §7.1-§7.3; L7 (kits),docs/design/U1_sdk_packages.md §7
FND-P12-001,P12,major,"Q-1 persona holds, sharpened: the primary adopter takes Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel; researchers and evaluators remain the unclaimed differentiating audience",accept,Resolved for U1 (Q-21 G1-1 decided): every part has its own example and docs page from it; O5 confirms Q-1 (superseding row proposed by U1),U1 §7; REQ-DX-150; O5,docs/design/U1_sdk_packages.md §7
FND-P12-003,P12,minor,"Q-4 product and library holds, with two rules: product defaults live in compositions; any hook the reference agent needs becomes a typed public seam",accept,Resolved by U1: product defaults live in sdk and reference-agent compositions (P10); hooks the product needs become stable public seams before its first release (V3) (superseding row proposed by U1),U1 §3.3 P10 and §6.3 V3; U2 (stable entry points only),"docs/design/U1_sdk_packages.md §3.3, §6.3"
FND-L1-001,L1,major,"Node v26 becomes active LTS on 2026-10-28 (EOL 2029-04-30) and v24 is in Maintenance until 2028-04-30; the Q-6 7-day floor held back two Node security releases (v24.22.1, v26.12.1) at the run",adapt,Resolved by U1 after Q-46 and Q-47: engines.node >=24.15.0 while v24 is the floor; an LTS line is dropped only at end of life in a major; L3 owns the floor policy text (superseding row proposed by U1),"U1 §4.3 C1 and §6.3 V8; REQ-DX-120, REQ-DX-168; L3","docs/design/U1_sdk_packages.md §4.3, §6.3"
FND-L1-002,L1,minor,"Node starts a trivial script in about 22-23 ms; running .ts directly adds about 18 ms (type stripping, stable since v24.12/v25.2); compile caches inert at this size",accept,"Resolved by U1: packages ship compiled ESM with declarations, no runtime type stripping (superseding row proposed by U1)",U1 §4.3 C1; REQ-DX-120,docs/design/U1_sdk_packages.md §4.3
FND-L1-007,L1,minor,"Bun starts fastest: 4.9 ms trivial, 4.4 ms .ts, 9.4 ms imports; compiled binary 10.1 ms (7.6 ms with --bytecode)",accept,Resolved by U1: core parts use only node: built-ins and web globals so they stay runnable on Bun; conformance is L7 at C1 (superseding row proposed by U1),U1 §4.3 C1; REQ-DX-121; L7,docs/design/U1_sdk_packages.md §4.3
FND-L1-011,L1,minor,"Bun 1.4.3's own compatibility page marks node:child_process, async_hooks (createHook stubs), diagnostics_channel (missing built-in channels), inspector, node:test and crypto (BoringSSL) partial; Node-API reimplemented; Windows 10 1809+",adapt,"Resolved by U1: no AsyncLocalStorage, async_hooks or diagnostics_channel for correctness in parts; context passed explicitly (superseding row proposed by U1)",U1 §4.3 C1; REQ-DX-121; L7 and T1,docs/design/U1_sdk_packages.md §4.3
FND-L1-012,L1,minor,"Deno 2.9.7 starts in 7.6 ms (19.3 ms imports); its node:sqlite (3.53.2) is close to Node on commits but slowest on reads; node-pty fails; the same node:sqlite code ran unchanged on Node, Bun and Deno",accept,"Resolved by U1: the SQLite store is the @scope/ledger/sqlite subpath (built-in only, no satellite) (superseding row proposed by U1)",U1 §3.3 P1,docs/design/U1_sdk_packages.md §3.3
FND-L1-017,L1,major,"Toolchain recommendation: pnpm workspaces + Turborepo + Vitest on Node, because bun test runs tests in the Bun runtime rather than the Node runtime Heniochos ships; Bun and Deno as an extra conformance job",accept,"Resolved for U1: workspace layout on pnpm workspaces, Turborepo and Vitest; L7 owns the test strategy (superseding row proposed by U1)",U1 §3.12; L7,docs/design/U1_sdk_packages.md §3.12
FND-K1-002,K1,major,"The kernel stays optional only if every mechanism it uses is reachable without it: guard in budget, types in contracts, strategies depending only on contracts",accept,"Resolved by U1: guard in budget, types in contracts, strategies in the strategies package; the graph check forbids any part depending on a composition (superseding row proposed by U1)","U1 §3.4 and §3.6; REQ-DX-103, REQ-DX-111; T3 (guard semantics)","docs/design/U1_sdk_packages.md §3.4, §3.6"
FND-K1-018,K1,info,"Placement proposal: no new part; execution-envelope types in contracts, ExecutionGuard in budget (T3 meter, K1 guard semantics), driver mechanics in kernel; keeps the A3 C0 part count unchanged",adapt,Resolved by U1: placement accepted (no envelope part; guard in budget; driver in kernel) plus a strategies package; envelope profiles ship in budget (superseding row proposed by U1),"U1 §3.6, §5.1 rule 6 and §5.3; X1 (parts.csv)","docs/design/U1_sdk_packages.md §3.6, §5.1, §5.3"
FND-K7-001,K7,major,"No incumbent mechanism meets both standalone adoption and swap-for-measurement; Heniochos composes parts by seam injection, harness behaviour by typed slots with declared ordering, and wiring by data compiled to a content-addressed plan",accept,"Resolved for packaging: constructor injection (C8), component types in contracts/compose, composer in compose (superseding row proposed by U1)",U1 §3.5 and §4.3 C8,"docs/design/U1_sdk_packages.md §3.5, §4.3"
FND-K7-002,K7,minor,"Component-providing parts (context, tools, instructions, verify, profiles, improve) should depend on contracts only, not on compose; manifest and slot types move to contracts",accept,"Resolved by U1: manifest, slot, ordering and knob types in contracts/compose (no compose-types package); six parts drop compose; X1 re-syncs parts.csv (superseding row proposed by U1)",U1 §3.5; REQ-DX-113; X1,docs/design/U1_sdk_packages.md §3.5
FND-K7-015,K7,major,"The standalone-required set is Q-20's six subsystems (seven A3 parts) plus budget, authority and hosting; context, tools, instructions and verify are the next adoption tier; all 37 A3 parts have one contract owner, three provisionally",accept,"Confirmed by U1 (packages and kernel-free examples for all ten standalone-required parts); X3 confirms at G2; S2, E3 and R3 remain provisional owners (superseding row proposed by U1)",U1 §3.4 and §7; X3,"docs/design/U1_sdk_packages.md §3.4, §7"
FND-K7-018,K7,major,"Cross-note conflict on the execution-envelope field set: K7's RunSettingsSpec and ResolvedPlan carry only budget: BudgetVector (camelCase keys), while K1's ExecutionEnvelopePolicy carries the profile default@1, a Ceiling on every dimension including not-enforced, guards, timeouts, retry, steering and validation, all knobs, with snake_case dimensions; so a K7 RunSettings omits K1's C0-required dimensions (K1 admission would refuse it as definition_invalid), the plan digest cannot see non-budget envelope knobs (against REQ-KRN-205), and a child's carved budget can disagree with its own plan's settings",adapt,"Resolved by U1: RunSettingsSpec.envelope (profile plus overrides) replaces budget, resolved into ResolvedPlan.bindings.envelope inside the plan digest; top-level effectiveEnvelope must equal it; child = min(child plan, carve), semantics with W1 (superseding row proposed by U1)","U1 §5.1 and §5.2; REQ-DX-140, REQ-DX-141; W1 (child plans)","docs/design/U1_sdk_packages.md §5.1, §5.2"
FND-K7-020,K7,minor,"Cross-note naming conflicts on strategies and knobs: K7's slot kernel/control.strategy and illustrative kind @scope/kernel#control.toolLoop against K1's control-strategy slot with strategies depending only on contracts (no strategy imports kernel); K7's KnobSpec (EffectDescriptor, effectTest) against K1's KnobSchema (bounds, runtime reader, effectTestId); K1's knobsHash duplicating K7's configDigest; K7's kernel/decision.* list omits K1's decideRetry and afterOutcome seams",adapt,Resolved by U1: slot keys <part>/<name>@<major> with K1 decision and observer slots; one KnobSpec; configDigest replaces knobsHash; strategies are @scope/strategies components; X1 syncs vocabulary (superseding row proposed by U1),"U1 §5.3; REQ-DX-143, REQ-DX-144; X1",docs/design/U1_sdk_packages.md §5.3
FND-K7-021,K7,minor,"Cross-note gap on the Assembly seam: K7 says the kernel implements Participant and consumes Assembly, and AC-A5 requires one Assembly interface for the kernel, hand-rolled loops and cells, while K1's createKernel(def: KernelDefinition, parts: KernelParts, seams?: Partial<HostSeams>) takes typed parts and host seams and never an Assembly; no adapter from an Assembly to K1's inputs is specified",adapt,Resolved by U1: Assembly moves to contracts; slot owners export binders; kernel exports createKernelFromAssembly with a fixed mapping table; K6 maps stopOn to the task contract (superseding row proposed by U1),U1 §5.4; REQ-DX-146; K6 (FND-K7-019),docs/design/U1_sdk_packages.md §5.4
FND-R2-001,R2,major,"Run-start identity and order: a run's first commit group is its atomic header: ledger.run.created at seq 1, compose.plan.bound at seq 2 when a plan exists (plan digest, definition digest or sdk-built, binding digests incl. price table and capability snapshot), kernel.strategy.bound for native kernel runs, then ledger.run.started or the terminal refusal; K1's definitionHash moves to compose.plan.bound as definitionDigest",accept,Resolved by U1: contracts carries R2 RunHeader and PlanBinding; KernelDefinition carries plan: PlanBinding instead of definitionHash (superseding row proposed by U1),U1 §5.5; REQ-DX-147,docs/design/U1_sdk_packages.md §5.5
FND-R2-006,R2,major,"OBS-R1-001 answered: R1's §5.3 envelope stored as JSON costs 3.3x the row bytes and 4x the disk per event of a normalized row (1,534 vs 384 B on SQLite) and slows replay 54 %, with commit latency inside the run-to-run spread; the minimal envelope uses more disk than the normalized row; the physical row is normalized and readers see the full logical envelope",accept,Resolved by U1: only the logical envelope is a public type; the normalised physical row is internal to each store package (superseding row proposed by U1),U1 §5.5; X1 (vocabulary),docs/design/U1_sdk_packages.md §5.5
FND-R2-011,R2,major,"Directives stay in executing events' payloads (K1 REQ-KRN-130 final form): a model step writes 6 durable events (about 3.2 KB) and a tool call 5 (about 1.4 KB); kernel.directive.issued would add one event per directive (+18 %) and nothing a replay check needs, given the rule that every directive has exactly one executing event (compact, exec_code and guard refusals mapped); K1's control family and three budget kinds accepted",accept,Resolved by U1: Directive types in contracts/harness ride in executing events; no kernel.directive.issued kind; L7 asserts completeness (superseding row proposed by U1),U1 §5.5; L7,docs/design/U1_sdk_packages.md §5.5
FND-R2-014,R2,minor,"Digest primitive: SHA-256 over RFC 8785 (JCS) canonical JSON of I-JSON values, written sha256:<hex>; JCS is an Informational RFC; integers above 2^53-1 must be strings",adapt,"Resolved by U1: canonicalize, digest and keyedDigest are pure functions in contracts used by every part; L7 owns RFC 8785 vectors (superseding row proposed by U1)",U1 §3.5 and §5.5; REQ-DX-158; L7,"docs/design/U1_sdk_packages.md §3.5, §5.5"
FND-R2-018,R2,info,"Temporal encrypts payloads client-side but leaves failure messages and stack traces unencoded by default; Heniochos classifies error bodies, command lines and outputs as content per kind",adapt,Resolved by U1: HeniochosError messages and toJSON carry no captured content; content goes to the content store by reference; S4 owns redaction (superseding row proposed by U1),U1 §4.3 C4; REQ-DX-127; S4,docs/design/U1_sdk_packages.md §4.3
FND-R2-024,R2,note,"R2 decisions that amend proposals in frozen notes: K1 definitionHash moves to compose.plan.bound (D8); K1's directive mapping gains compact, exec_code and guard refusals; K4's request digest is the manifest digest; R1 REQ-RUN-112's in-run branches and R1 §5.3's id, parentId, hlc and inline payload are replaced; A3 and K1's bigint positions become numbers (D1-D12)",accept,"Resolved for contracts: Seq is a number, definitionDigest on compose.plan.bound, request digest is the manifest digest; coordinator annotations remain (superseding row proposed by U1)",U1 §5.5 and §5.13; coordinator,"docs/design/U1_sdk_packages.md §5.5, §5.13"
FND-H1-021,H1,major,"Derivation: the minimal observational participant ABI is seven operations plus a governed launch envelope (box, egress broker, isolated config)",accept,Resolved for packaging: hosting holds the SPI and launch envelope; one satellite per participant family with vendor SDKs as optional peers; shared types in contracts/harness (superseding row proposed by U1),U1 §5.10; REQ-DX-156; L3 (vendor peers),docs/design/U1_sdk_packages.md §5.10
FND-K3-021,K3,minor,"Answer to K7 open question 6: out-of-process tool providers are MCP servers; other components use heniochos/component-host@1 with Codex code-mode-host-style versioned hello, capability negotiation and typed rejections",adapt,"Resolved by U1: component-host@1 messages as schemas in contracts/compose, JSON-RPC 2.0 line framing over stdio, host side in compose, child side in @scope/compose/host; L7 fixtures and OBS-K7-004 (superseding row proposed by U1)",U1 §5.10; REQ-DX-155; L7,docs/design/U1_sdk_packages.md §5.10
FND-K2-018,K2,minor,"K4 F10 reads OpenAI caching as marker-free at the dialect level; at GPT-5.6 and later OpenAI supports explicit breakpoints (up to four writes) and charges 1.25x for 30-minute writes, so cache mode and write rates are per-model facts",adapt,"Resolved by U1: per-model cache facts (maxBreakpoints, automaticOptIn, write premiums per widened Ttl) in the capability and price records; the OpenAI adapter rendering is K4 implementation with L7 fixtures (superseding row proposed by U1)",U1 §5.8; REQ-DX-152; L7 (cache fixtures),docs/design/U1_sdk_packages.md §5.8
FND-K2-020,K2,minor,"Cross-note: K2 proposes that its per-model cache facts (OpenAI GPT-5.6+ explicit breakpoints and a 1.25x write charge) correct the model-plane note's F10; the spot-check found F10 not contradicted (its OpenAI sentence is a gpt-5-nano measurement and pre-5.6 models have implicit breakpoints and no write charge), so K2 extends rather than corrects it; what is incomplete for GPT-5.6+ is FND-K4-010's 'automatic with cache key' and the model-plane §3.9 OpenAI translation and ttl enum, and the nearer tension is F10's 'Anthropic caches only at explicit breakpoints', since the Anthropic page also documents opt-in automatic caching through one top-level cache_control",accept,Resolved by U1: capability-record additions landed in contracts/model (superseding row proposed by U1),U1 §5.8; REQ-DX-152; L7 (OBS-K2-002),docs/design/U1_sdk_packages.md §5.8
FND-K2-021,K2,minor,"Cross-note gap between the context and tool-system handle grammars: out:<n> is consistent (printed, ordinal folded from ledger state, stable across resume and compaction) and K2 refines 'monotonic per run' (REQ-KRN-422) to monotonic per lineage, but the dereference tool differs (read_output, with C0 read{handle} typed to out:<n>, against K2's read_handle, which also needs hist:<n> at C0), and K2's HandleKind excludes the tool system's proc:<n> live-session handles, so the tool-system open question 7 (preserve out and proc handles across compaction) is unanswered; K2 treated the tool-system note as an unaccepted draft because it was accepted while K2 was running",adapt,"Resolved by U1: one HandleKind with proc, one dereference path (read with handle at C0, read_handle from C1), proc handles as live bindings kept through compaction and ended after resume; X1 syncs K2 and K3 wording (superseding row proposed by U1)",U1 §5.6; REQ-DX-149; X1,docs/design/U1_sdk_packages.md §5.6
FND-S3-020,S3,minor,"Cross-note: S3 replaces the tool-system note's heniochos/capability@1 (14 kinds) with heniochos/capability@2 (16 kinds); the spot-check found @2 a lossless refactor (13 kinds retained with the same, extended scopes; exec.unsandboxed becomes exec plus sandbox.weaken{mode:'none', placement:'exec'}; net.connect and budget.extend added) and the effect-class map complete for all five classes and all 17 built-ins, with three wording fixes (sandbox.weaken is one-shot only, not 'by default'; rule 2 omits further added fields: mcp.call admitted, model.call provider and model, spawn requestDigest and isolation, state.write owner and stores; exec's argv is replaced by commands). Separately, the prior-program lessons note attributes a four-part NEAT principle (non-bypassable, evaluable, always invoked, tamper-proof) to Anderson 1972 through a secondary source, while the primary states three conditions (tamper proof, always invoked, small enough to analyse and test) and no separate non-bypassable principle",accept,"Resolved by U1: contracts carries heniochos/capability@2 only; X1 syncs the frozen notes; S5, S6 and S7 consume (superseding row proposed by U1)",U1 §5.7; REQ-DX-151; X1,docs/design/U1_sdk_packages.md §5.7
FND-R3-001,R3,major,"Effect lifecycle: intended (with its decision) -> dispatched (durable marker per attempt under the current fence) -> settled, with accepted and input_required at C1 and resolved after an unknown settle; the marker is its own commit for compensable, irreversible and precondition-carrying idempotent effects and may fold into the decide group otherwise (answers R2 OQ3)",accept,Resolved by U1: EffectGate and lifecycle types in contracts/run; effects depends on contracts only; L7 builds the kit (superseding row proposed by U1),U1 §5.9; REQ-DX-153; L7,docs/design/U1_sdk_packages.md §5.9
FND-R3-005,R3,major,"Idempotency key = sha256(JCS({runId, effect})), stable across attempts, writers and recoveries, bound to the recorded argument digest and forwarded by keyed tools; recovery, not the model, completes in-doubt keyed effects",accept,"Resolved by U1: idempotencyKey(runId, effect) is a pure function in contracts; S6 owns forwarding through admitted MCP mappings (superseding row proposed by U1)",U1 §5.9; REQ-DX-153; S6,docs/design/U1_sdk_packages.md §5.9
FND-R3-017,R3,note,"R3 decisions that amend proposals in frozen notes: K3 §6.2 precondition digests move from the intent to the dispatch marker; K3 §7.6 task creation record moves to effects.effect.accepted; K3 REQ-KRN-439 refined for keyed idempotent calls; K3 EffectSpec gains probe, compensation.from key|snapshot and absenceSafe, plus two registry rules; K3 CallOutcome gains abandoned; R2 §3.5 per-call groups split for at-most-once classes; K1 INV-2 allows the pure one-group fold (CG-6)",adapt,"Resolved for schemas: EffectSpec gains probe, compensation from key or snapshot and absenceSafe; precondition digests on the dispatch marker; abandoned outcome; registry rules in tools; X1 reconciles vocabulary (superseding row proposed by U1)",U1 §5.9 and §5.13; X1; coordinator (annotations),docs/design/U1_sdk_packages.md §5.9
FND-E2-009,E2,major,"Cell identity reconciles K7, K1, R2, K4 and H1: CellKey = digest of plan digest, recorded envelope digest, price-table and capability digests, adapter implementation digest, pinned endpoint, approval mode and scorer versions, with a closed refusal list; answers R2 open question 11, K7 open question 12, H1 open question 5 and K4 open question 6",adapt,Resolved by U1 (E2 open question 9): plan digest includes the adapter identity and the whole envelope; price tables and capability snapshots stay binding digests beside it; CellKey unchanged (superseding row proposed by U1),U1 §5.2; REQ-DX-141,docs/design/U1_sdk_packages.md §5.2
FND-K7-016,K7,minor,"K7 acceptance spot-check (fresh context ad206f6f, general-purpose on the session model, Opus 5.5 XHigh per Q-38, read-only; F3, F7, F8, F10, F15; 1 PASS, 4 PARTIAL, 0 FAIL; Open Agent Spec re-read at its pin, Cordis tags, release page and a blobless scratch compare re-derived, cited notes and DECISIONS re-read) errata: F3's 'defines every element as a Component' is contradicted by language_spec_26_3_1.rst L53-L56 ('Not all the building blocks of Agent Spec are necessarily Components'), and its 'no slot semantics' and 'no compaction strategy slot' understate the spec: Agent.transforms is a typed but unordered list of message transforms (L420, L451-L452) that includes ConversationSummarizationTransform (L2400-L2417); read 'no declared ordering or slot contract beyond transforms'; F7's Hermes 'content-addressed before/after manifests' is P9 F4 (not only P9 F29), and 'none records the resolved composition on the run' is anchored only for the resolved profile of Deep Agents, Pydantic AI and MAF (P5 §5.2), not for Cordis, Open Agent Spec or compositions generally; F8's 'every extension system read runs in-process components with the host's full authority' is contradicted by the cited P8 row (Omnigent browser extensions run in a sandboxed iframe with no egress); read 'every in-process extension mechanism read'; F15's 'next adoption tier is context, tools, instructions and verify' has no written support: P11 F22 puts context in its first tier, its next tier is only instructions and tools, and verify is absent; the placement is K7's unwritten derivation over UNVERIFIED inputs (A3 F11, P11 F22), so REQ-KRN-226's tier split is for U1 and X3 to confirm (K7 open question 9); F10 PASS, with a P2 F14 note: at Cordis 01b396240ce4 F14 still holds but its anchors moved (include/src/index.ts L20-L29, loader/src/config/entry.ts L75-L77, loader/src/index.ts L105), and Cordis HEAD has since moved to 35fdc969e4b6; the first worker's Retrieved windows are not re-checkable (WIP log local-only)",adapt,"Resolved for U1: the ten-part standalone-required set is confirmed (packages and kernel-free examples); the F15 tier split follows P11 F22 (context in the first adoption tier, tools and instructions next, verify keeps a C0 kit without adoption-order evidence); X3 confirms at G2 (superseding row proposed by U1)",U1 §3.4 and §7.1 rule 4; X3,"docs/design/U1_sdk_packages.md §3.4, §7.1"
FND-A4-006,A4,minor,"A4 acceptance spot-check (fresh context; F1, F2, F5, F9, F18, F22, F23 and the §2.1 acceptance rule; 6 PASS, 2 PARTIAL, 0 FAIL): F2's quoted manifest sentence concerns crypto backlog rows (BL-19, BL-45), not the BL-31 transports, so 'live transports could not be built' is an inference (no TLS in a pure-std workspace + BL-31 owed + Round-4 rustls ruling) and F2 should read PARTIALLY VERIFIED; 'ring as the only exception' is the only runtime exception (a tempfile dev-dep is also excepted); F1/O-06 spec-mass counts are as of the readiness audit (spec is 9,995 lines and 361 ADRs at the pin); '3.5k tests pass' is implied, not stated; concept-port rows P-08 and P-12 give a principle name rather than a first-principles argument",accept,Resolved by U1: tier removability restated from Q-20 and O4 item 4 as packaging rule P5 with acceptance AC-U1-A2 (superseding row proposed by U1),U1 §3.3 P5; REQ-DX-105,docs/design/U1_sdk_packages.md §3.3
FND-K4-021,K4,note,"K4 open questions and deferrals addressed to units already closed when K4 returned: open question 1 (handling rows for the paused and compaction stop reasons, and ModelErrorClass@1 as the retry policy's error type) and open question 3 (a HarnessProfile document kind; cache markers and profile renderers on the model/request chain) were addressed to the loop and composition units, and the structured-output fixtures were deferred to the loop unit with K3",defer,"Partly resolved by U1: HarnessProfile document kind, model/request chain confirmed, debt status outside the profile digest, RetryPolicy.retryable typed ModelErrorClass@1 (U1 §5.3, §5.1); remaining: handling rows for paused and compaction (superseding row proposed by U1)","X1 (handling rows, using K2 §8.2); K3 and K6 (structured-output fixtures, FND-K3-020); U1 part landed at U1 §5.3",docs/design/U1_sdk_packages.md §5.3
FND-K3-024,K3,note,"K3 open questions addressed to units already closed when K3 returned: open question 4 (a tool usage purpose in the closed usage-purpose set, addressed to the loop and model-plane units with T3), open question 6 (capability-record fields tools.deferral, tools.freeform, tools.providerTools and a per-call strict echo, addressed to the model-plane unit) and open question 10 (the heniochos/component-host@1 protocol and a generic stdio adapter, addressed to the composition unit with U1)",defer,Partly resolved by U1: capability fields and per-call strict echo (item 6) and component-host@1 with the stdio adapter (item 10) landed; remaining: item 4 (superseding row proposed by U1),T3 (tool usage purpose); L7 (fixtures); U1 part landed at U1 §5.8 and §5.10,"docs/design/U1_sdk_packages.md §5.8, §5.10"
FND-K2-023,K2,note,"K2 open questions and owners addressed to units already closed when K2 returned: open question 3 (adopt the handle grammar, tool system), 5 (two capability fields and per-model cache facts, model plane), 6 (driver-applied threshold compaction, INV-K2-1, compaction calls not counted as steps, loop unit, with T3), 7 (a context/notice slot and a research-only knob flag, composition unit) and 10 (a re-delivery knob after hosted compaction, participant-ABI unit, with H3); and obligations OBS-K2-002 and OBS-K2-005 plus four model-plane obligations whose owner was a K4 follow-up unit that does not exist",defer,"Partly resolved by U1: items 3, 5 and 7 and the contracts additions of item 6 (Observation.context, Directive.compact.implicit) landed; remaining: compaction accounting and item 10 (superseding row proposed by U1)","T3 (compaction accounting, steps exclusion, INV-K2-1, with X1); H3 (item 10); U1 part landed at U1 §5.3, §5.6, §5.8","docs/design/U1_sdk_packages.md §5.3, §5.6, §5.8"
FND-S3-021,S3,note,"S3 open questions addressed to units already closed when S3 returned: Hardened JavaScript compartments (to the composition unit with S6), request mappings in fidelity records and outcome annotations (to the participant-ABI unit with H3), the capability@2 vocabulary sync (to the tool-system unit with X1) and passing decision context and the Authorization through the kernel (to the loop unit)",defer,Partly resolved by U1: kernel side of the authority seam and capability@2 in contracts landed; remaining: compartments and fidelity-record mappings (superseding row proposed by U1),"S6 (compartments, U1 adds no placement class at C0-C1); H3 (fidelity-record mappings); U1 part landed at U1 §5.7",docs/design/U1_sdk_packages.md §5.7
```

**observation-obligations.csv** (two new rows, and a superseding row that re-owns OBS-K1-007 to L7 with U1's fixture design)

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-U1-001,"When the C0 workspace exists, do rules R0-R9 pass over the built packages' manifests, per-entry-point import graphs and devDependencies, does an install of each C0 part alone resolve to the predicted closure (AC-U1-A4), and do the five mutants still fail?",L7,Build round 1,"CI job output over the real workspace; one isolated install per C0 part with its resolved package list; mutant runs",REQ-DX-103; REQ-DX-104; REQ-DX-150 (measured status); thesis T7,L7,open
OBS-U1-002,"Can TypeBox (at the admitted pin) validate a schema from an untrusted source without generating code, and does a crafted schema reach any code-generation path; if not, which validator serves untrusted schemas?",L3 (with an L7 fixture),At L3's dependency review,"Read of the pinned TypeBox compiler's code-generation and fallback paths; a fixture with crafted schemas (property names and patterns containing code-like text) run in the JIT and non-JIT paths",REQ-DX-125; AC-U1-B7,L3 note or an L7 fixture sheet,open
OBS-K1-007,"Do a hand-rolled ~100-line loop with the budget guard and the kernel produce the same terminal vocabulary, budget events and P-eval rows on one coding case?",L7 (re-owned from K7 with U1; the composition unit is closed and U1 designed the fixture),Build round 1,"Fixture-verified pairing at C0, then the same pairing live, per the U1 §7.8 design: one C0 coding case on replay in two variants (completes; ends budget_exhausted on steps), loop H (bare loop plus budget, sandbox-local, tools, ledger) against loop K (createKernelFromAssembly with strategies#toolLoop), one ledger store and one scorer; equal TerminalOutcome, budget.* sequence and totals, and P-eval rows, differing only in the header, kernel.* kinds and producer references",Thesis T7 evidence (K1 §9.4); REQ-KRN-124 acceptance; REQ-DX-180,"docs/design/U1_sdk_packages.md §7.8 (fixture design); L7 builds and runs it",open
```

**resource-log.csv.** No paid leg: no model, sandbox or other metered call was made; the two read-only subagents ran on the session's host inference, which is not metered here.

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U1,inference_usd,,USD,not-measured,"U1 worker session and two read-only subagents (code-convention surveys); no paid API, sandbox or model calls; host inference not metered; blank is unknown never zero",2026-10-23T02:08:55Z
U1,elapsed_minutes,43,,actual,"U1 worker from 2026-10-23T01:25:55Z (start heartbeat) to the closing checks at 2026-10-23T02:08:55Z (progress.md); two read-only subagents in parallel 01:29:01Z-01:32:33Z",2026-10-23T02:08:55Z
```
