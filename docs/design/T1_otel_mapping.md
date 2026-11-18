# T1 — Ledger → OTel GenAI mapping and export

**Stream:** T · **Kind:** design
**Researched:** 2026-10-23
**Author:** T1 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** T1
**Allocated REQ range:** REQ-OBS-100 … REQ-OBS-199
**Pins:**
- **Specification (the mapping's pin):** `open-telemetry/semantic-conventions-genai@547934afa90a34298441caf80c43b27255c3a292` (A2 PIN-071, spec-pin; clone `~/heniochos-audits/open-telemetry__semantic-conventions-genai`, HEAD verified). No tags or releases. `model/manifest.yaml` declares `schema_url: https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev`, `stability: development`, and a dependency on core semantic conventions `v1.44.0`. Core: `open-telemetry/semantic-conventions@e10a930844c6951757a43b849d364f7d056ac32b` (tag `v1.44.0`, A2 PIN-089; cloned by this unit with `clone-pins.sh --repo`, HEAD verified). Re-check at T1 start: `delta-check.mjs --standards` at 2026-10-23T01:31Z reported the GenAI repo **AHEAD 2**, still with no release (F1).
- **Code read at A2 pins** (HEAD verified for each clone): `langfuse/langfuse@6343bd819089b5fb34795e8e4bd0f095068d5385` (PIN-057, role T1; observability slice); `pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f`; `vercel/ai@bc1a2e9879ce966d8cabee7eb491de8145e54636`; `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f`; `openai/codex@c465563aa9626d99420062135b187d299f904f81`. Langfuse and the four exporters were read by two read-only subagents. This worker re-read nine Langfuse citations and three per exporter project before relying on them.
- **Packages and images exercised by the spike** (digests in the sheet, §2): OTel JS `@opentelemetry/sdk-trace@2.12.0` (npm `dist.shasum` 1fb0b9bd64e547df9561f3a229d7a93f245eeccd), `@opentelemetry/exporter-trace-otlp-proto@0.223.0` (d1abf16dd5ee681b98d14e4133354f6ed56ecba8), `@opentelemetry/exporter-logs-otlp-proto@0.223.0` (0f04fc2a7683304c7b11278ed13d66838e7a6217), `@opentelemetry/otlp-transformer@0.223.0` (2320f3d75efd8370b0fbead3db514792d6bd7852), `@opentelemetry/api@1.9.1` (c1b0346de336ba55af2d5a7970882037baedec05), `@opentelemetry/resources@2.12.0` (3a0fceb16c44d4d024f25f3f76eb773a7df67847), and six transitive packages. Arize Phoenix `20.22.0` (`arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c`; source-available, ELv2 per landscape §L11); its bundled `arize-phoenix` 20.22.0 package was read inside the image. Jaeger `2.22.0` (`jaegertracing/jaeger@sha256:836b967b5abcf1f7758066aa6b348619267a2f1459f72d472840570f9bd88a17`, already on the host).
- **Measurement:** `docs/design/T1_artifacts/spike-otel-export.md` (spike tree `spikes/T1-otel-export/`).
- **Accepted notes read at the anchors cited:** R2 (whole note except the spike sheet), R1 §5, K1 §6.1 and §7.1–§7.3, K4 F18, §3.4–§3.6, §8 and open questions, K3 F22, §3.3 (`ObservabilitySpec`), §3.7, §3.8 and §4.9, K2 §4.9 and the P-span line, H1 F10, §3.5 and §7, E1 F5, §6.7 and REQ-EVAL-100–124, E2 §6.2, R3 §1 and open question 14, S3 F18 and REQ-SEC-209, -223 and -241, K7 §5.3. Also `docs/planning/DECISIONS.md` (Q-1–Q-24, Q-41–Q-50), CONVENTIONS, meta-plan §4, §5 and §8, `docs/OUTLINE_TRACE.md` (OL-006, -025, -030, -053, -065, -089, -103, -125), registers `findings.csv` and `observation-obligations.csv` (last row per id).
- **Read windows (Q-30):** semconv reads 2026-10-23T01:25:30Z–01:27:42Z; register and note reads 01:29:00Z–01:34:19Z; Langfuse and exporter re-reads 01:31:55Z–01:33:14Z; Phoenix package reads 01:36:58Z–01:38:27Z; core semconv 01:52:09Z (heartbeats in `docs/planning/work/T1/progress.md`). Measurements carry their own run stamps.

**Confidence overall:** high for the mapping of the operations Heniochos's C0 and C1 kinds produce (agent, model call, tool, child agent, compaction, approval, score). It rests on the pinned specification and on a spike in which Phoenix and Jaeger received every attribute and parent id unchanged. Medium for the governance design: crypto-erasure, deletion fan-out and redaction were measured on one backend, but the legal sufficiency of erasure and the deletion durability inside backends were not examined. Low for Langfuse behaviour, which was read from code at its pin and not run.

---

## 0. Scope, method and how to read this

- **Unit.** T1 designs the `trace` part's export path. It covers the P-span projection that R2 assigned to T1 (R2 §6.3), its mapping to the OpenTelemetry GenAI semantic conventions at the pinned revision, and the governance of exported content: capture profiles, redaction, sampling, content references, retention and erasure (OL-125, under Q-48). It answers the three brief questions, tests the Q-9 hypothesis (OL-089), dispositions the routed findings and three observation obligations, and states what the local viewer (T2) and the package layout (U1) inherit.
- **Not T1's.** The ledger envelope, content store, keystore and erasure primitive (R2); key custody and exporter credentials (S4, L6); who may export content (S3 REQ-SEC-241); the local viewer (T2); live metrics and dashboards (T3, U3); dataset copies (E5); legal retention defaults (L6, operator).
- **Method.** First, a full read of the pinned semconv model (`spans.yaml`, `registry.yaml`, `events.yaml`, entities, schemas, content-capture prose, MCP propagation, unreleased changelog fragments). Second, code reads of one OTel backend's ingestion (Langfuse) and four exporters' defaults. Third, a local spike: a synthetic conversation in R2's envelope, projected by a throwaway P-span projector and exported with the stock OTel JS OTLP exporters to Phoenix and then to Jaeger, with N = 7 batch reps per profile after one warm-up, 105 per-span measurements, and mechanism checks for re-export, evaluation events, redaction, crypto-erasure and deletion fan-out.
- **Vocabulary.** *Span* and *trace* are OTel's. *Projection*, *run*, *turn*, *step*, *effect* and *conversation* are A3's and R2's. A **destination** is one configured OTLP endpoint with its capability record (§5.6). An **export profile** is the named policy that decides what an export may carry (§5.1). Unit and thesis labels are written "unit T1" and "thesis T1" where both could be meant (FND-A3-001).
- **Reading order.** §1 answers the questions. §2 holds the findings. §3 is the mapping (the deliverable table is §3.5). §4 is the gap list. §5 is export governance. §6 is live context propagation. §7 is the Q-9 verdict. §8 and §9 disposition routed findings and obligations. §10 marks the theses. The closing sections follow CONVENTIONS §6.

## 1. Summary

1. **What maps, and where the gaps are (question 1; §3, §4).**
   - **Maps cleanly at the pin.** A run maps to `invoke_agent` (INTERNAL for native runs, CLIENT for hosted participants). A model step maps to one inference span (`chat`, `generate_content` or `text_completion` by dialect), covering every attempt, with usage from K4's `UsageRecord` (input inclusive of cache reads and writes, reasoning inside output). A tool effect maps to `execute_tool`, with the command refinement's `process.exit.code` and MCP attributes on the same span. A child run is a nested `invoke_agent` in the parent's trace. A `plan`-purpose model call is wrapped in a `plan` span, and a score becomes `gen_ai.evaluation.result` (F2, F5, F6).
   - **No standard operation, so Heniochos spans with `heniochos.operation.name`.** Turns, compaction, approval waits and measurement runs (scorers, experiment controllers). Compaction also sets `gen_ai.conversation.compacted` on later model calls (F2, F8).
   - **Reserved until a Heniochos part produces them.** Retrieval, memory, embeddings and `create_agent` mappings exist at the pin, but no C0 or C1 Heniochos kind produces them (§4).
   - **Gaps.** No cost attribute: Heniochos exports `heniochos.cost.*` (F6). No way to reference externally stored content (the spec says "TODO"; F3). No logs path in Phoenix for evaluation events (F12). Eight recommended inference attributes (request parameters, time to first chunk, server address and port) have no source in K4's payload (F10). A semconv still in development, with seven unreleased breaking changes and a backend that still reads a pre-rename name (F1, F8).
2. **Redaction, sampling, content upload, retention and erasure; the Q-9 verdict (question 2; §5, §7).**
   - **Profiles.** Every export runs under an export profile: `metadata` is the default (no captured content, no opt-in attributes), `refs` carries keyed content digests, and `inline` carries content after redaction. A content-bearing export is a recorded principal action (S3 REQ-SEC-241) and is opt-in, as Q-48 requires for plaintext export.
   - **Redaction.** It runs in the projector, before a value becomes an attribute, because backend masking is per destination and, in Langfuse, enterprise-licensed (F14, F15).
   - **Sampling.** The ledger is never sampled. Export sampling is decided per root trace, deterministically on the trace id, with rules that always keep failed, refused, budget-exhausted and scored runs.
   - **Content upload.** The semconv's external-storage pattern is already Heniochos's content store: `refs` exports point into it, so erasing a scope in the ledger kills every exported reference at once (F3, F13).
   - **Exported copies.** Content-bearing exports are recorded per scope with their trace ids. Erasure fans out as delete-by-trace-id to destinations that can delete (Phoenix deleted both traces, HTTP 204, 0 spans left). Destinations that cannot are recorded as residual copies: Jaeger has no delete, and Langfuse's raw OTLP batch files are outside its deletion log unless configured (F13, F14). Retention of exported data is the destination's, and is recorded, never claimed.
   - **Q-9 holds** (F18). Own the ledger and the local viewer, and treat OTel GenAI as a first-class but derived and versioned sink. It is not a store. Every finding that would have argued for storing traces in an OTel backend instead (development status, backend divergence, no deletion in some backends, no cost or content-reference conventions) argues the other way.
3. **Spike (question 3; F9–F13, sheet).**
   - **Phoenix 20.22.0 received the projection unchanged** and classified it as AGENT, LLM and TOOL spans from `gen_ai.*` alone. The trace nested **agent → tool → model** (a code-mode subcall under `execute_tool run_code`) and agent → tool → agent → model (a subagent spawned by a `task` tool), with 21 of 21 parent ids exact and no attribute lost or changed. This meets the unit acceptance.
   - **Lag.** Projection cost a median 0.38 ms per 100-event conversation. A whole run was visible a median 155 ms after the export call (N = 7). A single span exported incrementally was visible after a median 110 ms (N = 105).
   - **Jaeger 2.22.0** received the same bytes unchanged: parents exact, span link as FOLLOWS_FROM.
   - **Differences between the two backends:**
     - Phoenix has no logs endpoint.
     - On a re-export, Phoenix keeps the first write while Jaeger duplicates.
     - Jaeger has no delete.
     - Phoenix derives cache-write tokens only from the pre-rename attribute name.
   - **Langfuse was not run** (disk headroom, release-age floor, an S3 image published only as a floating `latest`). Its ingestion mapping was read from code at its pin (F14), and a live leg is carried as OBS-T1-001.
4. **Obligations and routing.** OBS-A2-003 has a T1-start readout (no release, still development) and is re-owned to X5 for the scheduled re-checks; OBS-R1-002 and OBS-E1-003 are satisfied. 25 routed findings dispositioned (§8): 7 resolved here with superseding rows, 10 with T1's share resolved while other landings stay open, 4 routed onward (H3, H2), 4 out of scope. Three new observation obligations, all for L7 (a Langfuse live leg, redactor accuracy, live hand-off lag).
5. **Requirements and questions.** 40 proposed requirements in REQ-OBS-100 … REQ-OBS-152, one of them a C0 recording obligation on other parts (REQ-OBS-118). No operator decision is required. Eleven open questions name their resolving units, and one new system-stream kind (`trace.export.recorded`) goes to X1 for R2's deviation record.

## 2. Evidence findings

F1–F8 and F14–F17 rest on the pinned specification and on code read at A2 pins. F9–F13 rest on the spike (sheet `docs/design/T1_artifacts/spike-otel-export.md`). F16 and F18 are derivations over them, and F19 is a local measurement.

### F1 — The pinned GenAI conventions have no release, are entirely `development`, and carry seven unreleased breaking changes; the repo moved two commits past the pin, neither touching spans

**Claim:** At `547934afa90a` the GenAI conventions are one development-status registry with schema URL `gen-ai-dev/1.42.0-dev` and no release (the changelog is "Unreleased" only). Unreleased fragments rename or remove attributes Heniochos would emit: `cache_creation` becomes `cache_write`, `gen_ai.agent.id` and `gen_ai.agent.version` are removed from the internal `invoke_agent` span, cache breakdowns are removed from it, `top_k` changes type, and a provider value is renamed. Since the pin, the repo has gained only a metrics-note commit and a dependency bump.
**Status:** VERIFIED
**Evidence class:** specification; official-docs (forge metadata)
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/manifest.yaml#L1-L12` (`schema_url: https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev`, `stability: development`, dependency `semantic-conventions.git@v1.44.0`); `open-telemetry/semantic-conventions-genai@547934afa90a:CHANGELOG.md#L1-L10` (only "## Unreleased"); `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/440.breaking.md#L1-L1` ("Rename `gen_ai.usage.cache_creation.input_tokens` to `gen_ai.usage.cache_write.input_tokens`"), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/242.breaking.md#L1-L1` (agent id removed from internal agent spans), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/322.breaking.md#L1-L1` (agent version removed from the internal span), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/469.breaking.md#L1-L1` (cache breakdowns removed from internal `invoke_agent`), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/217.breaking.md#L1-L1` (`top_k` to int), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/289.breaking.md#L1-L1` (provider name no longer required on the internal span), `open-telemetry/semantic-conventions-genai@547934afa90a:changelog.d/363.deprecation.md#L1-L1` (`output.messages[].finish_reason` deprecated). `node docs/planning/tools/delta-check.mjs --standards` at 2026-10-23T01:31:36Z (output kept in the WIP path): `open-telemetry/semantic-conventions-genai 547934afa90a spec-pin AHEAD 2`, "OTel GenAI releases none". `gh api repos/open-telemetry/semantic-conventions-genai/commits/9ffc7e00c639` (2026-10-23T01:27:36Z) shows that the one content commit (#602) changes only `token-metrics.yaml` notes and a changelog fragment ("Record only known, strictly positive modality contributions on all five `gen_ai.client.inference.usage.*` counters"); `gh api …/tags` and `…/releases` returned nothing.
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z (reads); 2026-10-23T01:31:36Z (delta-check)
**Counter-evidence:** Development status is the norm for GenAI conventions across vendors, and the spans used here have been stable in name across the fragments read. The core repo's own `gen_ai` documents moved to this repo (A2 F6), so no stable alternative exists.
**Implication for the spec:** The mapping is a versioned table keyed by the schema URL it targets. The exporter stamps that URL on the instrumentation scope. Development names never enter the ledger schema (REQ-OBS-140). Destination profiles may add compat aliases during a rename (REQ-OBS-141). The re-check runs at X5 and O1 (OBS-A2-003).
**Outline delta:** CONFIRMS OL-103 (pin the export to a semconv revision); EXTENDS it with compat aliases.

### F2 — The pinned conventions define every operation Heniochos's agent, model and tool kinds need, plus workflow, plan, memory, retrieval and skill refinements; turns, compaction and approval waits have no operation

**Claim:** `spans.yaml` defines spans for client inference (operation `chat`, `generate_content` or `text_completion`), embeddings, retrieval, fetch-response, seven memory operations, `create_agent`, `invoke_agent` (a CLIENT span for remote agents and an INTERNAL span for in-process agents), `execute_tool`, `invoke_workflow` and `plan`. It refines `execute_tool` for skill loading, skill-resource reads and command execution (`process.exit.code`, `process.executable.name`). The operation-name enum has no value for a conversation turn, a context compaction or a human approval wait.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:**
- Inference: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L171-L187` (inference span; "Span kind SHOULD be CLIENT").
- Agent spans: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L505-L527` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L528-L547` (`invoke_agent` client) and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L549-L573` (internal span, "Describes GenAI agent invocation within the same process").
- Tool span: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L575-L601` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L602-L628` (`execute_tool`; arguments and result `opt_in`).
- Workflow and plan: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L630-L655` (`invoke_workflow`, "SHOULD NOT be reported for standalone agent invocations") and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L682-L716` (`plan`; "The LLM call that generates the plan SHOULD be a child of the plan span").
- Command refinement: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L955-L975`, `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L976-L995` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L996-L1019`.
- Retrieval and memory: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L309-L337` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L404-L431`.
- Operation-name enum: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L646-L675`, `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L676-L705` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L706-L728`; it has no turn, compaction or approval value.
- Logical operation: `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L26-L35` ("If a transient issue happened and the request was retried automatically, the corresponding span SHOULD cover the duration of the logical operation with all retries").
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z
**Counter-evidence:** None found for the operations themselves. The `plan` span applies only "when they can reliably determine that the operation … is planning" (`open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L700-L703`), which Heniochos can, from K4's `purpose: 'plan'`.
**Implication for the spec:** Mapping table §3.5. Turns, compaction and approval waits are Heniochos spans without `gen_ai.operation.name` (REQ-OBS-110), so GenAI-aware backends treat them as generic spans. Retries are span events on one inference span (REQ-OBS-103).
**Outline delta:** EXTENDS OL-065 (ledger-derived spans) with the concrete operation set.

### F3 — Content capture is opt-in at the pin; the external-storage pattern is a hook "regardless of the span sampling decision", and the convention for referencing stored content is still a TODO

**Claim:** The pinned prose says instrumentations "SHOULD NOT capture" instructions, inputs and outputs by default. It names three patterns: none (the default), content on attributes, and external storage with references on spans, the last "recommended in production environments". It says a content-upload hook SHOULD run "regardless of the span sampling decision". It leaves the reference format as "TODO: document a common approach to record references to externally stored content". Every content attribute (system instructions, input and output messages, tool definitions, tool arguments and results, retrieval and memory text) is `opt_in` and marked sensitive.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:**
- Capture patterns: `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L910-L945` (default and the three patterns).
- Content on attributes: `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L947-L972` (JSON string on spans when structured attributes are unsupported; truncation preserving structure).
- Upload hook: `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L973-L998` (the hook runs "regardless of the span sampling decision").
- Reference format: `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L999-L1014` (the TODO).
- `opt_in` attributes: `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L83-L93` (content group); `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L548-L567` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L568-L591` (tool arguments and result, "may contain sensitive information"); `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L834-L844` (memory query capture "SHOULD be gated by an explicit user opt-in").
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z
**Counter-evidence:** Three of the four TypeScript and Python exporters read here record content by default (F7), so the convention's default is not the market's.
**Implication for the spec:**
- The default profile carries no content (REQ-OBS-120).
- The `refs` profile is Heniochos's answer to the TODO. It records keyed content digests under `heniochos.content.<attribute>.ref` (REQ-OBS-124).
- Sampling never decides what the ledger keeps (REQ-OBS-123).
**Outline delta:** EXTENDS OL-125 (export-side content governance).

### F4 — `gen_ai.conversation.id` must come from a real conversation identifier, which Heniochos has; a trace id or a fresh UUID is forbidden as a fallback

**Claim:** The pinned registry says to populate the conversation id when an identifier is readily available. That is the case when the framework manages conversation history. It says "a new UUID, a trace identifier, or a hash of request content SHOULD NOT be used as a fallback value". R2's `ConversationId` is the managed conversation (the erasure scope), so it qualifies. A hand-rolled loop without a conversation still has one, because `createRun` requires a `conversationId` (R2 §3.4).
**Status:** VERIFIED
**Evidence class:** specification; derivation
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L424-L447`; R2 §3.3 (`RunHeader.conversationId`) and §4.4 (conversation is the default erasure scope). Spike: Phoenix copied the attribute into its `session.id` (sheet §6.2), as Langfuse's ingestion does for its session id (`langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L2767-L2782`).
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z; Langfuse re-read 2026-10-23T01:31:55Z
**Counter-evidence:** The conversation id is a correlation key in third-party backends. That is metadata, not content, but it links every exported run of a conversation.
**Implication for the spec:** `gen_ai.conversation.id` is the R2 conversation id on every span that may carry it (REQ-OBS-102).
**Outline delta:** CONFIRMS OL-030 (one identity across ledger and trace).

### F5 — `gen_ai.evaluation.result` exists at the pin with the attributes E1 expects, as an event parented to the evaluated span; pydantic-evals emits exactly that as a log record (OBS-E1-003)

**Claim:** `events.yaml` defines `gen_ai.evaluation.result` ("SHOULD be parented to GenAI operation span being evaluated when possible or set `gen_ai.response.id`") with `gen_ai.evaluation.name` (required), `gen_ai.evaluation.score.value` and `gen_ai.evaluation.score.label` (conditionally required), `gen_ai.evaluation.explanation` (recommended), `error.type` and `gen_ai.response.id`. pydantic-evals at its pin emits one OTel `LogRecord` per result under that event name. It uses the same four attribute names and three extensions of its own, and parents the record through a non-recording span context built from the evaluated span's ids.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/events.yaml#L16-L41`; `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L1013-L1037`; `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-events.md#L15-L20` (events are log-model events). `pydantic/pydantic-ai@1935d2890277:pydantic_evals/pydantic_evals/_otel_emit.py#L37-L54` (names; extensions `gen_ai.evaluation.target`, `.evaluator.source`, `.evaluator.version` "on the assumption that this is where analogous attributes will land upstream"); `pydantic/pydantic-ai@1935d2890277:pydantic_evals/pydantic_evals/_otel_emit.py#L113-L129` (parent context from trace and span ids); `pydantic/pydantic-ai@1935d2890277:pydantic_evals/pydantic_evals/_otel_emit.py#L140-L146` (`LogRecord(event_name=_EVENT_NAME, …)`).
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z (spec); 2026-10-23T01:31:36Z (pydantic-evals)
**Counter-evidence:** The pinned event has no scorer-identity or scale attributes, so E1's scorer id, version and declared scale (REQ-EVAL-100) need `heniochos.evaluation.*`. A backend without a logs endpoint drops the event (F12).
**Implication for the spec:** REQ-EVAL-107 is adopted at this pin: each `evals.score.recorded` exports as `gen_ai.evaluation.result` with these names, parented to the evaluated span through deterministic ids (REQ-OBS-114, REQ-OBS-101). Heniochos does not adopt pydantic's three extension names in the `gen_ai` namespace; it uses `heniochos.evaluation.*` until upstream decides (REQ-OBS-141).
**Outline delta:** CONFIRMS E1 F5; satisfies OBS-E1-003.

### F6 — Usage maps onto the pinned attributes; cost has no standard home, and consumers disagree on where to put it

**Claim:**
- **Usage maps.** `gen_ai.usage.input_tokens` "SHOULD include all types of input tokens, including cached tokens". Cache read and write and reasoning tokens are subsets, and the Anthropic refinement says to sum Anthropic's separate cache fields into input. This matches K4's `UsageRecord`.
- **No cost attribute.** The registry has none.
- **Consumers place cost differently:**
  - Langfuse ingestion reads a non-standard `gen_ai.usage.cost` (after its own `langfuse.observation.cost_details`) and computes cost from its price table only when none is supplied.
  - pydantic-ai writes `operation.cost`.
  - Vercel's and Mastra's OTel exporters write no cost.
  - Codex emits cost as a `codex.turn_cost` log event.
**Status:** VERIFIED
**Evidence class:** specification; inspected-code
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L278-L314` and `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml#L346-L352`; `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml#L842-L867` (Anthropic: "`gen_ai.usage.input_tokens = input_tokens + cache_read_input_tokens + cache_write_input_tokens`"); K4 F18 (`grep` for cost returned nothing). `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L3440-L3461` (cost precedence); `pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/_instrumentation.py#L778-L784` (`attributes['operation.cost'] = float(cost)`). `grep -rni cost` over vercel/ai `packages/otel/src` and Mastra `observability/otel-exporter/src` at their pins returned 0 lines (local-measurement, re-run by this worker at 2026-10-23T02:08:23Z). `openai/codex@c465563aa962:codex-rs/otel/src/events/session_telemetry.rs#L440-L446` (a cost counter plus a `codex.turn_cost` log event with `usage.estimated_usd`).
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z; 2026-10-23T01:31:55Z–01:33:14Z; 2026-10-23T02:08:23Z (greps)
**Counter-evidence:** A Heniochos-only cost attribute is invisible to Langfuse's cost views unless an alias is added, so "standards-only" export loses cost in the most-used open backend.
**Implication for the spec:** Cost exports as `heniochos.cost.usd`, `heniochos.cost.basis` (`reported` or `estimated`) and `heniochos.cost.state` (`unpriced`, `free`), never as a zero (REQ-OBS-104). A destination profile may alias cost to a vendor key (`gen_ai.usage.cost` for Langfuse), marked in the destination record as non-standard (REQ-OBS-127). This answers K4 open question 8.
**Outline delta:** CONFIRMS K4 F18 and P1 REQ-POS-113.

### F7 — Three of the four exporters read here record prompts and tool data on spans by default; only Codex keeps prompts out and exports nothing until configured

**Claim:** Each exporter's default:
- **vercel/ai.** Its OTel integration emits `gen_ai.*` spans and records inputs and outputs unless `recordInputs` or `recordOutputs` is set to `false`. Tool arguments go into `gen_ai.tool.call.arguments`, and it has no redaction hook.
- **Mastra.** Its OTel exporter always adds input and output. It applies a `SensitiveDataFilter` by default.
- **pydantic-ai.** `include_content` defaults to `True`.
- **Codex.** It uses its own `codex.*` vocabulary, replaces the user prompt with `"[REDACTED]"` unless `log_user_prompt` is set, and defaults its log and trace exporters to none.
**Status:** VERIFIED (defaults at the pins; Codex's metrics default is out of scope here)
**Evidence class:** inspected-code
**Evidence:** `vercel/ai@bc1a2e9879ce:packages/ai/src/telemetry/telemetry-options.ts#L34-L48` ("Enable or disable input recording. Enabled by default."); `vercel/ai@bc1a2e9879ce:packages/otel/src/select-attributes.ts#L30-L52` (skipped only when `=== false`); `vercel/ai@bc1a2e9879ce:packages/otel/src/open-telemetry.ts#L1062-L1074` (`execute_tool`, `gen_ai.tool.type` `extension` if provider-executed else `function`, arguments recorded); `mastra-ai/mastra@bb9afad45846:observability/otel-exporter/src/gen-ai-semantics.ts#L286-L302` ("Always add input/output"); `mastra-ai/mastra@bb9afad45846:observability/mastra/src/config.ts#L157-L174` (`SensitiveDataFilter` "`true` (default)"); `pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/models/instrumented.py#L84-L96` (`include_content: bool = True`); `openai/codex@c465563aa962:codex-rs/config/src/types.rs#L670-L695` (`log_user_prompt: false`, `exporter: OtelExporterKind::None`, `trace_exporter: OtelExporterKind::None`); `openai/codex@c465563aa962:codex-rs/otel/src/events/session_telemetry.rs#L1170-L1178` (`"[REDACTED]"`).
**Retrieved:** 2026-10-23T01:32:00Z–01:33:14Z (worker re-reads of subagent citations)
**Counter-evidence:** Recording content by default is what makes these backends useful in development, and Heniochos's local viewer (T2) shows content from the ledger anyway. The posture question is only about what leaves the machine.
**Implication for the spec:** Exports are off until a destination is configured. The default profile carries no captured content. Content-bearing profiles are opt-in, recorded and redacted in the projector (REQ-OBS-120, -121, -129). Hosting adapters leave a hosted participant's own telemetry off (§3.7; routed findings FND-P4-004, FND-P6-009).
**Outline delta:** EXTENDS OL-125 with the market's default postures.

### F8 — Phoenix 20.22.0 converts `gen_ai.*` to OpenInference at ingestion, maps agent, model and tool operations to its span kinds, and reads the pre-rename cache-write name

**Claim:** At span decode, Phoenix fills in OpenInference attributes synthesized from `gen_ai.*` without overriding attributes the span already carries. Its span kind comes from `gen_ai.operation.name`: `chat`, `text_completion` and `generate_content` become LLM, `embeddings` EMBEDDING, `execute_tool` TOOL, `retrieval` RETRIEVER, and `invoke_agent` and `create_agent` AGENT. Anything else, including `invoke_workflow` and `plan`, gets no kind. Usage conversion reads `gen_ai.usage.cache_creation.input_tokens`, the name the pinned semconv renamed to `cache_write`. The spike confirmed all three behaviours (sheet §6.1, §6.4).
**Status:** VERIFIED
**Evidence class:** inspected-code (published package inside the image digest); measured-spike
**Evidence:** `pypi:arize-phoenix@20.22.0:phoenix/trace/otel.py#L74-L108` (`_merge_synthesized_attributes`; `get_openinference_attributes(raw_attributes)` at decode); `pypi:arize-phoenix@20.22.0:phoenix/trace/gen_ai/conversion.py#L58-L82` (entry point; spans without `gen_ai.*` skipped); `pypi:arize-phoenix@20.22.0:phoenix/trace/gen_ai/conversion.py#L127-L148` (usage, `GEN_AI_USAGE_CACHE_CREATION_INPUT_TOKENS`); `pypi:arize-phoenix@20.22.0:phoenix/trace/gen_ai/conversion.py#L289-L325` (span kind). The bundled `opentelemetry-semantic-conventions` 0.66b0 resolves that constant to `gen_ai.usage.cache_creation.input_tokens` (in-container probe, 2026-10-23T01:38Z). Files copied out of `arizephoenix/phoenix@sha256:fa28e9cd96dd…` (sha256 `9de1ed0d0ef42c04…` and `29785361d5f93939…`). Sheet §6.1 (kinds AGENT, LLM, TOOL, UNKNOWN), §6.4 (cache write derived only with the alias).
**Retrieved:** 2026-10-23T01:36:58Z–01:38:27Z (reads); measurements 2026-10-23T01:45:24Z–01:45:46Z
**Counter-evidence:** Phoenix keeps the original `gen_ai.*` attributes beside the synthesized ones (sheet §6.2, 0 changed values), so nothing is lost. The skew affects only Phoenix's derived token views.
**Implication for the spec:** The Phoenix destination needs no OpenInference overlay. It needs one compat alias while backends lag the rename (REQ-OBS-141). Heniochos-only spans (turn, compaction, approval) show as UNKNOWN, which is acceptable.
**Outline delta:** EXTENDS OL-065 (export targets) and OL-103 (version skew between emitter and consumer).

### F9 — The projection of an R2-shaped run exports unchanged to Phoenix and Jaeger as a nested agent → tool → model trace (unit acceptance)

**Claim:** A synthetic conversation in R2's envelope (100 events, 22 spans) was projected and exported with the stock OTel JS OTLP/HTTP protobuf exporter. Phoenix returned every span with exact parent ids (21 of 21 in each of 16 batch reps), no attribute missing or changed, and these chains:
- AGENT `invoke_agent reference-coding` → `turn 1` → TOOL `execute_tool run_code` → LLM `chat` (a code-mode subcall);
- AGENT → `turn 1` → TOOL `execute_tool task` → AGENT `invoke_agent test-runner` → `turn 1` → LLM `chat` (a subagent).

Jaeger 2.22.0 received the same projection with exact CHILD_OF parents, all 20 span events and the scorer run's span link as FOLLOWS_FROM.
**Status:** VERIFIED (fixture-verified, local, one host)
**Evidence class:** measured-spike
**Evidence:** Sheet §6.1 (the tree as Phoenix returned it), §6.2 (fidelity columns), §6.8 (Jaeger). Code: `spikes/T1-otel-export/` (how to reproduce).
**Retrieved:** 2026-10-23T01:45:24Z–01:45:46Z (Phoenix run); 2026-10-23T01:47:54Z–01:47:58Z (Jaeger run)
**Counter-evidence:** The runs are synthetic and one conversation shape. Real kernel runs, hosted runs and very long runs were not projected. Langfuse was not run (F14 is a code reading).
**Implication for the spec:** The P-span projection's output is a finished-span record that any OTel `SpanExporter` can send (REQ-OBS-145). The trace part depends on no backend.
**Outline delta:** CONFIRMS OL-065 (ledger-derived spans, OTel export) at fixture level.

### F10 — OBS-R1-002 readout: projection costs about 0.4 ms per 100 events; lag is the backend's (about 155 ms per run, about 110 ms per span); no required GenAI attribute lacks a ledger source, and eight recommended ones need fields K4 does not record

**Claim:**
- **Cost and lag.** Projecting one 100-event conversation took a median 0.38 ms with no content (1.23 ms with content and redaction). A whole run was visible in Phoenix a median 155 ms after the export call started (N = 7 per profile), and a single span exported alone 110 ms (N = 105). The export call itself took about 5–7 ms.
- **Loss.** The declared drop list is per kind and field (sheet §6.9). Every *required* attribute of the emitted span types was set. With no content, the attributes left unset were the opt-in content attributes (by design), plus these recommended ones:
  - with no source in K4's payload: `gen_ai.request.top_p`, `gen_ai.request.stop_sequences`, `gen_ai.request.reasoning.level`;
  - filled only from fields this unit added to the fixture: `gen_ai.request.temperature`, `gen_ai.request.stream`, `gen_ai.response.time_to_first_chunk`, `server.address` and `server.port`.
**Status:** VERIFIED (local, one host)
**Evidence class:** measured-spike; derivation
**Evidence:** Sheet §6.2, §6.3, §6.9, §7. K4 §8 lists `model.call.requested` with `estimate.outputCap` but no request parameters, timing or endpoint host (`docs/design/K4_model_plane.md` §8).
**Retrieved:** 2026-10-23T01:45:24Z–01:45:46Z
**Counter-evidence:** The lag excludes the projector's wake-up delay on a live store (R2 measured in-process commit callbacks, not this path). It also excludes backend behaviour under load. Phoenix and Jaeger are single-node local stores, and a hosted backend adds network time.
**Implication for the spec:** P-span declares `maxLagMs` 1,000 for the projector hand-off at C1, measured by L7, while backend visibility is the destination's (REQ-OBS-130). Three body fields are proposed for K4's payload, routed to U1 (contracts) and T3 (latency): request parameters, first-chunk timing and endpoint host and port (open question 1). Thesis T1: tracing is served by a projection at negligible cost.
**Outline delta:** EXTENDS OL-030 (tracing use of the one ledger, measured).

### F11 — Re-exporting the same span ids behaves differently per backend: Phoenix keeps the first write, Jaeger stores duplicates

**Claim:** The same 21 spans were re-exported with one attribute changed. Phoenix still held 21 spans with the first values; Jaeger then returned 42 spans with 21 distinct ids. Neither backend offers an update path through OTLP.
**Status:** VERIFIED (one re-export per backend)
**Evidence class:** measured-spike
**Evidence:** Sheet §6.5, §6.8.
**Retrieved:** 2026-10-23T01:45:24Z–01:45:46Z; 2026-10-23T01:47:54Z–01:47:58Z
**Counter-evidence:** Langfuse's behaviour on a repeated span id was not measured. R1 F15 describes mostly immutable wide rows behind a staging table, so it is unknown here.
**Implication for the spec:** Each span is exported once, when its closing event commits. Retries resend the same ids, and the destination record states its re-export semantics. Corrections such as a post-capture redaction or a late resolution are new zero-duration child spans or a delete and re-export, never an "update" (REQ-OBS-131, REQ-OBS-107).
**Outline delta:** EXTENDS OL-119 (durable before visible) to export: exported means immutable.

### F12 — Phoenix 20.22.0 has no OTLP logs endpoint, so `gen_ai.evaluation.result` as a log event is lost there; the same result as a span event arrives intact

**Claim:** The OTLP/HTTP protobuf log export of one `gen_ai.evaluation.result` record returned "Method Not Allowed" (`POST /v1/logs` gives HTTP 405, and Phoenix's REST description lists no logs path). The same result attached as a span event on the evaluated run's root span was stored with its four attributes.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** Sheet §6.6; `spikes/T1-otel-export/out/phoenix-openapi.json` (no `/v1/logs`).
**Retrieved:** 2026-10-23T01:36:58Z (probe); 2026-10-23T01:45:24Z–01:45:46Z (run)
**Counter-evidence:** Phoenix has its own span-annotation REST API, which a vendor adapter could use. Langfuse maps no `gen_ai.evaluation` events to scores (F14). The semconv form (a log event) is the right default for backends with a logs pipeline.
**Implication for the spec:** Score export has two paths, chosen by the destination's capability record: a log event parented to the evaluated span, and a span event on that span when the score commits within a settle window before the span is exported (REQ-OBS-114). Neither is the source of truth. P-eval is (R2 §6.3).
**Outline delta:** CORRECTS E1 REQ-EVAL-107's single path; the event form depends on the destination.

### F13 — Crypto-erasure in the ledger empties every re-projection and every exported reference; exported content copies are erased only by a deletion fan-out the destination supports

**Claim:**
- **The export.** A content-bearing export with redaction sent 40 content attributes in 2 traces to Phoenix, and the fake marker never left the projector.
- **Erasure in the ledger.** Destroying the conversation scope's keys took 0.38 ms. Afterwards, re-projection produced 0 content attributes (33 reads returned `erased`), and the `refs` profile's 30 references became unresolvable.
- **Fan-out.** `DELETE /v1/traces/{trace id}` on Phoenix for both recorded trace ids returned 204, and 0 spans remained. Jaeger has no delete endpoint (404).
**Status:** VERIFIED for the mechanism on Phoenix; whether deletion reaches Phoenix's database files and backups was not examined
**Evidence class:** measured-spike
**Evidence:** Sheet §6.7, §6.8; Phoenix REST description (`DELETE /v1/traces/{trace_identifier}`: "This will permanently remove all spans in the trace", read from `phoenix-openapi.json` at 2026-10-23T01:36:58Z).
**Retrieved:** 2026-10-23T01:36:58Z; 2026-10-23T01:45:24Z–01:45:46Z
**Counter-evidence:** NIST SP 800-88r2's cryptographic erase covers only data never stored in plaintext (R2 F13). Content sent to a backend is plaintext there, so the ledger's crypto-erasure cannot reach it. Deletion in a backend is a logical delete whose physical effect (SQLite free pages, ClickHouse merges, S3 versions) is unknown.
**Implication for the spec:**
- **Erasure scope.** Each content-bearing export is an `export` erasure scope (R2 §4.4). Its record lists destination, trace ids and source scopes.
- **Fan-out.** `erase(scope)` calls each destination's delete by trace id where declared and records every result in the system stream. A destination without a delete, or one known to keep raw batches (Langfuse, F14), is recorded as a residual copy (REQ-OBS-125, -126, -127).
- **Q-48.** This keeps exported content consistent with Q-48: the ledger's guarantee is unchanged, and the export's extra exposure is opt-in and recorded.
**Outline delta:** EXTENDS OL-125 (erasure across exports) with a measured fan-out and a residual-copy record.

### F14 — Langfuse at its pin ingests OTLP/HTTP (protobuf or JSON) and maps `gen_ai.operation.name` to its observation types and the conversation id to its session; it ignores evaluation events and agent-span usage, reads cost from a non-standard key, masks only with an enterprise licence, and keeps raw OTLP batches outside its deletion log

**Claim (read from code at `6343bd819089`, not run):**
- **Endpoint and limits.**
  - The endpoint accepts protobuf or JSON (any other content type gets a 400) and gunzips gzipped bodies. No gRPC path was found.
  - The default body limit is 512 MiB, against `4.5mb` on the legacy `/api/public/ingestion`.
  - Each accepted batch is written as JSON to the S3 event bucket and queued.
- **Mapping.**
  - Observation type: `chat`, `text_completion` and `generate_content` become GENERATION, `invoke_agent` and `create_agent` AGENT, `execute_tool` TOOL.
  - Session: `langfuse.session.id`, then `session.id`, then `gen_ai.conversation.id`.
  - Usage: input and output totals, plus cache read and write under both names (`cache_creation`, `cache_write`).
  - `invoke_agent` spans have their model, usage and cost skipped, to avoid double counting.
  - Cost: `langfuse.observation.cost_details`, then `gen_ai.usage.cost`, then OpenInference `llm.cost.total`.
- **Masking** needs an enterprise licence.
- **Evaluation events.** No `gen_ai.evaluation` handling exists in the web, worker or shared sources.
- **Trace deletion.**
  - `DELETE /api/public/traces/{traceId}` queues deletion of the ClickHouse rows.
  - S3 event files are removed only when `LANGFUSE_ENABLE_BLOB_STORAGE_FILE_LOG` is `"true"`. A worker comment says the OTel batch files are not added to that log ("We could recommend lifecycle rules").
- **Compose telemetry.** The shipped compose file defaults `TELEMETRY_ENABLED` to `true`.
**Status:** PARTIALLY VERIFIED (code read at the pin; not run, so runtime behaviour is unobserved)
**Evidence class:** inspected-code; official-docs (compose file, docs at pin)
**Evidence:**
- Endpoint and body limits:
  - `langfuse/langfuse@6343bd819089:web/src/pages/api/public/otel/v1/traces/index.ts#L48-L82` (body limit, gzip);
  - `langfuse/langfuse@6343bd819089:web/src/env.mjs#L624-L629` (`.default(512 * 1024 * 1024)`);
  - `langfuse/langfuse@6343bd819089:web/src/server/otel/processOtelIngestion.ts#L56-L70` (content types);
  - `langfuse/langfuse@6343bd819089:web/src/pages/api/public/ingestion.ts#L50-L56` (`sizeLimit: "4.5mb"`).
- Batch handling:
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L346-L352` (batch uploaded to the S3 event bucket).
- Mapping:
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/ObservationTypeMapper.ts#L250-L268` (operation map);
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L2767-L2782` (session keys);
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L3324-L3355` (usage aliases);
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L2978-L2996` (`shouldSkipModelUsageAndCost`: "Skip their model/usage/cost to avoid double counting");
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L3440-L3461` (cost).
- Masking:
  - `langfuse/langfuse@6343bd819089:packages/shared/src/server/ee/ingestionMasking/applyIngestionMasking.ts#L44-L57` ("requires Langfuse Cloud or a self-hosted enterprise license").
- Deletion:
  - `langfuse/langfuse@6343bd819089:web/src/pages/api/public/traces/[traceId].ts#L209-L235`;
  - `langfuse/langfuse@6343bd819089:worker/src/features/traces/processClickhouseTraceDelete.ts#L228-L245`;
  - `langfuse/langfuse@6343bd819089:worker/src/queues/otelIngestionQueue.ts#L501-L504` (the TODO).
- Compose telemetry default:
  - `langfuse/langfuse@6343bd819089:docker-compose.yml#L26-L26`.
- Evaluation events: `grep -rn "gen_ai.evaluation" web/src worker/src packages/shared/src` in the clone returned nothing (local-measurement, 2026-10-23T01:53Z).
**Retrieved:** subagent read 2026-10-23T01:29:00Z–01:31:55Z; worker re-reads 2026-10-23T01:31:55Z–01:32:06Z and 2026-10-23T01:53:00Z–01:54:00Z
**Counter-evidence:** The pin is `main` after v4.66.0. The newest image past the 7-day floor is 4.59.0, so a live leg would run older code than was read. The subagent did not read the flattened `gen_ai.prompt.*` reconstruction, the metrics endpoint or the full deletion queries.
**Implication for the spec:**
- **Langfuse destination profile.** It needs no OpenInference overlay, an optional cost alias (`gen_ai.usage.cost`), scores sent through Langfuse's own score API by a vendor adapter if wanted (not through OTel), and a residual-copy entry for raw batches unless the operator enables the file log and lifecycle rules (REQ-OBS-127).
- **Self-hosted Langfuse** should be run with `TELEMETRY_ENABLED=false` in Heniochos's documentation.
- **FND-R1-010.** Its two numbers belong to different endpoints: OTLP at 512 MiB by default, the legacy endpoint at 4.5 MB. Heniochos's OTLP batches are far below either.
**Outline delta:** EXTENDS landscape §L11 (Langfuse as an OTel-native export target) with its observed limits.

### F15 — Redaction must happen in the projector: backend masking is per exporter or enterprise-only, and the spike's projector-side rule kept a planted marker out of every stored attribute

**Claim:** In the measured backends, nothing in the ingestion path redacts:
- Langfuse's ingestion masking is off unless an enterprise-licensed callback is configured.
- Langfuse's SDK masking runs per exporter, so a second exporter "receives its own unmodified copy" (R2 F19).
- Phoenix stored every attribute as sent.

The spike's projector applied one redaction rule to every content string before it became an attribute. Across 9 content-bearing exports (8 batch reps and the erasure leg) the fake marker never reached the backend, and each export carried exactly one recorded replacement.
**Status:** VERIFIED (mechanism; detector accuracy not measured)
**Evidence class:** inspected-code; official-docs; measured-spike
**Evidence:** `langfuse/langfuse@6343bd819089:packages/shared/src/server/ee/ingestionMasking/applyIngestionMasking.ts#L44-L57`; R2 F19 (Langfuse masking page, fetched 2026-10-22T20:45:37Z); sheet §6.2 (`secretLeaked: false` in every rep), §6.7.
**Retrieved:** 2026-10-23T01:31:55Z; 2026-10-23T01:45:24Z–01:45:46Z
**Counter-evidence:** A regex redactor finds only what it was told to find. PII detection quality is unmeasured (R2 deferred it to S4 and T1; here it is deferred to C1 detectors, OBS-T1-002).
**Implication for the spec:** Export-time redaction runs in the projector on every content-bearing value before it becomes an attribute or event attribute. Span names, status descriptions and metadata attributes never carry content (REQ-OBS-121, -122).
**Outline delta:** CONFIRMS R2 F19 and REQ-RUN-227 at the trace boundary.

### F16 — Deterministic trace and span ids, derived from ledger identity, make late events, idempotent retries, deletion and live propagation work without storing any OTel id

**Claim:** The trace id is derived from the root run id, and a span id from the run id, the position of its opening event and a role. With these:
- a score committed in another run attaches to the already exported span (F12);
- a retried export resends the same ids (F11);
- an erasure fan-out deletes by trace id without a lookup table (F13);
- because the opening event is durable before the external action (R2 REQ-RUN-204), the span id of a model or tool call is known before dispatch and can go out as W3C `traceparent` (§6).

The spike derived every id this way, and both backends reproduced the parent chains exactly.
**Status:** VERIFIED (mechanism, measured); the live-propagation part is a derivation
**Evidence class:** derivation; measured-spike
**Evidence:** Derivation: R2 F15 (identity is `(runId, seq)`), REQ-RUN-204 (events preceding an external action are committed first). Measurement: sheet §6.1, §6.2 (21/21 parents), §6.6 (score event on the root), §6.7 (delete by derived id), §6.8.
**Retrieved:** derivation written 2026-10-23T01:56Z over measurements 2026-10-23T01:45:24Z–01:47:58Z
**Counter-evidence:**
- A derived trace id is guessable by anyone who holds the run id. It is not a capability, but the backends' own access control decides who can read.
- Two Heniochos deployments that import the same run would export colliding ids, which is the intended behaviour for an import (the same run) but must be documented.
- Ids from SHA-256 output are uniformly distributed, but this unit did not read W3C Trace Context's randomness rules.
**Implication for the spec:** `traceId = first 16 bytes of SHA-256("heniochos.trace\0" ‖ rootRunId)`. `spanId = first 8 bytes of SHA-256("heniochos.span\0" ‖ runId ‖ "#" ‖ seq [‖ "\0" ‖ role])`, where seq is the position of the span's opening event (REQ-OBS-101). A child run uses its root's trace id. Measurement runs and experiment trials are their own roots, linked by `causes`.
**Outline delta:** EXTENDS OL-030 (one identity from ledger to trace).

### F17 — The pinned MCP conventions propagate trace context in `params._meta` and fold MCP attributes into an existing `execute_tool` span

**Claim:** The pinned MCP conventions say instrumentations SHOULD inject context into the MCP request's `params._meta`, using unprefixed `traceparent`, `tracestate` and `baggage` keys. The server uses that context as the parent. When an outer GenAI instrumentation already traces the tool execution, the MCP instrumentation "SHOULD NOT create a separate span" and adds MCP attributes to that span instead.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/mcp.md#L43-L64` and `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/mcp.md#L102-L111`; `open-telemetry/semantic-conventions-genai@547934afa90a:model/mcp/spans.yaml#L43-L50`.
**Retrieved:** 2026-10-23T01:25:30Z–01:27:42Z
**Counter-evidence:** Whether the pinned MCP SDK and servers honour `_meta` trace keys is K3's and H2's to check. A malicious MCP server learns the trace id, which is metadata.
**Implication for the spec:** MCP tool calls are `execute_tool` spans carrying `mcp.method.name`, `mcp.protocol.version` and `mcp.session.id`, with no second span. K3's MCP client injects `traceparent` from the deterministic ids when a destination is configured (REQ-OBS-106, -132).
**Outline delta:** EXTENDS OL-053 (protocol support) with trace propagation over MCP.

### F18 — Verdict on Q-9: the hypothesis holds; OTel GenAI is a first-class but derived and versioned sink, and the ledger with its local viewer stays the store

**Claim:** Heniochos should keep its own ledger and local viewer and treat OTel GenAI export as a first-class sink (Q-9). The evidence favours this over storing traces in an OTel backend:
- the conventions are unreleased and changing (F1);
- backends disagree on logs, re-export, deletion and attribute versions (F8, F11–F13);
- no convention exists for cost or for content references (F3, F6);
- crypto-erasure is possible only where the plaintext never was, which an OTel backend cannot be once content is exported (F13).

The projection costs about 0.4 ms per hundred events and exports with no transport loss (F9, F10), so a first-class sink is cheap.
**Status:** VERIFIED as a derivation over F1–F17 (measured for two backends; Langfuse from code)
**Evidence class:** derivation
**Evidence:** F1–F17; R1 F21 and F24 (trace stores and journals are physically separate in every surveyed runtime); R2 F22 (H1 supported in projection form).
**Retrieved:** derivation written 2026-10-23T01:56Z
**Counter-evidence:** Teams already running Langfuse or Phoenix will treat the OTel backend as their primary view. For them the local viewer is redundant, and a metadata-only default makes the backend less useful until they opt into content. The design answers with profiles, not by changing the store.
**Implication for the spec:** Q-9 is confirmed in the sharpened form "own ledger and local viewer; OTel GenAI export as a first-class, versioned, governed projection with per-destination capability records". X3 records it, and O5 confirms it (OL-089).
**Outline delta:** CONFIRMS OL-089 and Q-9; CONFIRMS landscape §5.6 "Own a local viewer, export OTel".

### F19 — The OTel JS SDK just cut a major version and renamed its trace package; the floor kept the spike on 2.x, and U1 must pin the export dependency deliberately

**Claim:** On 2026-10-20 the OTel JS packages published 3.0.0 (stable) and 0.300.0 (experimental), inside the 7-day floor. The 2.12.0 `sdk-trace-base` package installed with a deprecation notice pointing to `@opentelemetry/sdk-trace`. The OTLP exporters already depend on `@opentelemetry/sdk-trace`.
**Status:** VERIFIED
**Evidence class:** local-measurement
**Evidence:** `npm view <pkg> --json` at 2026-10-23T01:33Z (latest `@opentelemetry/exporter-trace-otlp-proto` 0.300.0, published 2026-10-20T18:35:50Z; `@opentelemetry/resources` 3.0.0, published 2026-10-20T18:23:21Z; newest past the floor 0.223.0 and 2.12.0, published 2026-10-06). `npm install` at 2026-10-23T01:34:38Z printed "deprecated @opentelemetry/sdk-trace-base@2.12.0: Use @opentelemetry/sdk-trace package". `npm ls` showed `exporter-trace-otlp-proto@0.223.0 → sdk-trace@2.12.0`.
**Retrieved:** 2026-10-23T01:33:00Z–01:34:39Z
**Counter-evidence:** None. The 3.x change log was not read, so its API changes are unknown.
**Implication for the spec:** The projection package depends on no OTel package. Only the exporter adapter depends on `@opentelemetry/api` and the trace SDK and exporter packages, behind the 7-day floor (Q-47 exception for security releases). U1 and L3 decide between 2.x and 3.x at build time (open question 6; REQ-OBS-146).
**Outline delta:** none (dependency input to U1 and L3).

## 3. Part 1 — the `trace` part: the P-span projection and the OTel GenAI mapping

### 3.1 Responsibility and boundary

- **Owns.**
  - The P-span projection on R2's contract (R2 §6.2): per-run cursors, idempotent emission, declared drops and lag.
  - The mapping table from ledger kinds to OTel GenAI spans, events and attributes at a pinned semconv schema URL.
  - The deterministic id scheme.
  - Export profiles and their redactors at the trace boundary.
  - Destination adapters and their capability records.
  - Export records and the erasure fan-out to destinations.
  - The `heniochos.*` attribute registry for exported telemetry.
- **Does not own.**
  - The ledger, content store, keystore and `erase` primitive (R2).
  - Who may export content, a principal action (S3 REQ-SEC-241).
  - Exporter credentials, which are handles (S4).
  - Live metrics and run monitoring (T3, U3).
  - The local viewer (T2), which reads the ledger and P-transcript directly, not OTel.
  - Datasets (E5).
  - Legal retention (L6).
- **Boundary rule.** The `trace` part reads the ledger through `LedgerReader` and content through the reader's authority. It never writes run events. Its only ledger writes are system-stream facts about exports (§3.8).

### 3.2 Alternatives considered

| Option | Verdict | Evidence |
|---|---|---|
| Ledger events projected to finished spans after their closing event commits (P-span) | **Chosen** | R2 §6.3; F9, F10, F16 |
| Live instrumentation: the kernel opens OTel spans around calls with the OTel SDK | Rejected as the source; kept for `traceparent` injection only (§6) | Spans would be a second write path that can disagree with the ledger (R1 F21; R2 REQ-RUN-109), and hosted participants, replays and hand-rolled loops would need separate instrumentation |
| Store traces in an OTel backend as the system of record (strong reading of landscape H1) | Rejected | F1, F11–F13; R1 F21, F24 |
| OpenInference (`openinference.span.kind`, `llm.*`) as the primary vocabulary | Rejected; not needed as an overlay either | F8: Phoenix converts `gen_ai.*` itself; Langfuse reads `gen_ai.*` (F14); OTel GenAI is the standard the landscape names (OL-053, OL-103) |
| Vendor SDK exporters (Langfuse SDK, Phoenix client) | Rejected for the core path; allowed as destination adapters for vendor-only features (scores via a vendor API) | F12, F14; the OTLP path is backend-neutral (F9) |
| Content inline by default (Vercel, Mastra, pydantic-ai defaults) | Rejected | F3, F7; Q-48 (plaintext export is an explicit opt-in); S3 REQ-SEC-241 |
| Random OTel ids stored beside events | Rejected | F16: deterministic ids need no storage and work for late events, retries, deletes and propagation |
| One trace per conversation (all runs of a chat in one trace) | Rejected | Long-lived conversations make unbounded traces; R2's erasure scope is the conversation, but its fan-out needs only the list of trace ids (§5.5) |
| Turn spans omitted (model and tool spans directly under `invoke_agent`) | Rejected as default; available as a profile switch | Multi-turn runs (K1 `idle` runs) need the turn boundary; spans without `gen_ai.operation.name` are harmless to GenAI backends (F8) |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// Package split (U1 decides names): `trace` (projection, no OTel dependency) and `trace-otel` (exporter adapter).
type SchemaUrl = 'https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev'      // the pin; one mapping table per supported URL
type MappingVersion = 'heniochos/otel-genai@1'

interface SpanRecord {                     // pure data; what P-span emits; maps 1:1 onto OTel ReadableSpan / OTLP Span
  traceId: string; spanId: string; parentSpanId?: string          // deterministic (F16)
  name: string; kind: 'INTERNAL' | 'CLIENT'
  start: Instant; end: Instant                                    // from event `at` (display time; R2 §3.5)
  status: { code: 'unset' | 'error' }                             // never 'ok'; description left empty (core recording-errors)
  attributes: Record<string, AttrValue>                           // gen_ai.*, server.*, process.*, mcp.*, error.type, heniochos.*
  events: { name: string; at: Instant; attributes: Record<string, AttrValue> }[]
  links: { traceId: string; spanId: string; attributes: Record<string, AttrValue> }[]
  source: { runId: RunId; open: Seq; close: Seq }                 // ledger provenance of the span (not exported)
}
interface EventRecord {                    // OTel log-model event (gen_ai.evaluation.result)
  name: 'gen_ai.evaluation.result'; at: Instant; traceId: string; spanId: string; attributes: Record<string, AttrValue>
}
interface LossReport {
  mapping: MappingVersion; schemaUrl: SchemaUrl; profile: ProfileRef
  dropped: { kind: EventKind; field: string; reason: DropReason; count: number }[]
  redactions: { rule: RuleId; count: number }[]
  erasedReads: number                      // content reads that returned erased / redacted / expired
  requirementGaps: { spanType: SpanType; level: 'required' | 'conditional' | 'recommended'; key: string; count: number }[]
}
type DropReason = 'content-excluded-by-profile' | 'no-destination' | 'aggregated' | 'unknown-value' | `content-${'erased' | 'redacted' | 'expired'}` | 'unmapped-kind'

interface ExportProfile {                  // §5.1; content-bearing profiles are principal actions (S3)
  id: string; digest: Digest
  content: 'none' | 'refs' | 'inline'     // default 'none'
  structural: boolean                      // tool definitions, plan-only system instructions, agent descriptions
  redactors: RedactorRef[]                 // applied to every content string before it becomes an attribute
  truncate?: { maxAttrBytes: number }      // preserving JSON structure (semconv gen-ai-spans.md#L970)
  turnSpans: boolean                       // default true
  sampling: SamplingRule                   // §5.3
}
interface DestinationRecord {              // §5.6; one per configured OTLP endpoint; checked by the conformance kit
  id: string; endpoint: { url: string; protocol: 'http/protobuf' | 'http/json' | 'grpc' }; credential?: CredentialHandle  // S4
  accepts: { logs: boolean; spanEvents: boolean; links: boolean }
  reexport: 'first-write-wins' | 'last-write-wins' | 'duplicates' | 'unknown'
  deleteByTrace?: { method: 'otel-trace-id' | 'vendor-id'; residual: string[] }   // e.g. Langfuse raw batches unless file log on
  retention: { declared: string | 'unknown' }                                       // recorded, never enforced by Heniochos
  aliases: AliasSetRef[]                   // compat (cache_creation) and vendor (gen_ai.usage.cost) aliases
  limits: { maxBodyBytes?: number; maxAttrBytes?: number }
}

interface SpanProjector {                  // R2 Projection<Row> specialised; per-run cursor; pure except for content reads
  project(run: RunId, after: Seq, events: LedgerEvent[], read: ContentReader, p: ExportProfile):
    { closed: SpanRecord[]; events: EventRecord[]; loss: LossReport; cursor: Seq }
}
interface TraceExporter {                  // `trace-otel`; wraps any OTel SpanExporter / LogRecordExporter
  export(dest: DestinationRecord, spans: SpanRecord[], events: EventRecord[]): Promise<ExportReceipt>
  erase(dest: DestinationRecord, traceIds: string[]): Promise<{ traceId: string; result: 'deleted' | 'unsupported' | 'failed'; residual?: string[] }[]>
}
type ExportReceipt = { batch: string; spans: number; events: number; status: 'ok' | 'rejected' | 'retryable'; at: Instant }
```

### 3.4 Standalone-adoption story (a team that wants OTel export of its runs without the kernel)

```ts
// A hand-rolled loop that already adopted the ledger alone (R2 §3.4) adds export in a few lines.
const ledger = await openLedger({ store: sqliteStore({ path }) })
const projector = spanProjector({ mapping: 'heniochos/otel-genai@1' })            // `trace`: no OTel dependency
const exporter = otelTraceExporter({ spanExporter: new OTLPTraceExporter({ url }) }) // `trace-otel`: any SpanExporter
for await (const run of ledger.reader().runs({ closedAfter: since })) {
  const ev = await collect(ledger.reader().events(run.runId))
  const { closed, events, loss } = projector.project(run.runId, 0, ev, ledger.reader(), metadataProfile)
  await exporter.export(destination, closed, events)
}
```

- **What the team gets:** GenAI spans for its standard kinds (`model.call.*`, `effects.effect.*`, `ledger.*`) and a loss report. Its `_<owner>.*` kinds pass through as span events on the enclosing span, with a `heniochos.event.kind` attribute and no body. Deterministic ids, so a re-run of the job re-sends the same spans. No kernel, budget or composer is needed: a run without a plan exports `invoke_agent` without `gen_ai.agent.name`, which is conditional ("when available").
- **The other direction:** a team with no Heniochos ledger can use `trace-otel`'s span-record adapter alone, with its own `SpanRecord`s. That is a thin wrapper over the OTel SDK's `ReadableSpan` (F9), so it is a convenience, not the product.
- **Measured basis:** the spike's projector and exporter adapter are 242 and 53 lines of throwaway code, on twelve npm packages (eight direct; sheet §2).

### 3.5 The mapping table (ledger kinds → OTel GenAI at the pin)

**Pin:** `open-telemetry/semantic-conventions-genai@547934afa90a`, schema URL `https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev`, core `v1.44.0`. Basis column legend:
- **S** = `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/spans.yaml`;
- **R** = `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/registry.yaml`;
- **E** = `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/events.yaml`;
- **M** = `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/mcp.md`;
- **G** = `open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md`.

"Content" means captured content (R2 REQ-RUN-210), exported only under a content profile (§5.1). "Struct." means structural artifacts, exported only when the profile's `structural` switch is on. Tier is the export's tier; the kinds' own tiers are R2 §8.1's.

**Resource and scope.** Resource `service.name` (configured; default `heniochos`), `service.version`, `heniochos.mapping.version` = `heniochos/otel-genai@1`. Instrumentation scope `heniochos.trace`, with `schema_url` = the pinned URL (F1). Destination-specific resource attributes (Phoenix `openinference.project.name`, Langfuse `langfuse.environment`) come only from the destination record.

| # | Ledger kind(s) (owner) | OTel element · name · span kind | Attributes (semconv / Heniochos) | Content and structural attributes | Basis | Tier |
|---|---|---|---|---|---|---|
| 1 | `ledger.run.created` … terminal `ledger.run.*` (ledger), native run | span `invoke_agent {gen_ai.agent.name}` · INTERNAL; root of its trace, or child of the spawning span (row 25) | `gen_ai.operation.name`=`invoke_agent`; `gen_ai.conversation.id`; `gen_ai.usage.input_tokens`/`output_tokens` = sums over the run's own non-judge calls; `gen_ai.response.finish_reasons` = the last main call's; `error.type` = outcome reason when kind ∈ {failed, refused, budget_exhausted}; `heniochos.run.id`, `.participant_class`, `.outcome.kind`/`.reason`/`.cause`, `.verification`, `heniochos.cost.usd` (sum) or `heniochos.cost.state`, `heniochos.ledger.spec_version`, `heniochos.correlate.*` | `gen_ai.input.messages` (the turn input) and `gen_ai.output.messages` (final answer) only under `inline` | S#L549-L573; S#L113-L135; S#L136-L155; R#L424-L447 | C1 |
| 2 | same, `participantClass: 'hosted'` (hosting) | span `invoke_agent {name}` · CLIENT | as row 1 plus `gen_ai.provider.name` = the participant's provider (`anthropic`, `openai`; a documented `heniochos.*` value where none fits), `heniochos.mediation` = `reported`/`mediated` per H1 rule 1; `gen_ai.agent.id` only for a provider-assigned stable agent resource, never a session id | as row 1 | S#L505-L527; S#L528-L547; R#L458-L469 | C1 |
| 3 | `compose.plan.bound` (compose) | root attributes | `gen_ai.agent.name` = definition `metadata.name` (K7 §5.3); `heniochos.agent.version`; `heniochos.plan.digest`, `heniochos.definition.digest` | Struct.: `gen_ai.agent.description`, `gen_ai.tool.definitions` | S#L95-L111; R#L470-L484 | C1 |
| 4 | `kernel.strategy.bound` (kernel) | root attributes | `heniochos.strategy.id`/`.version`/`.family` | — | none (Heniochos) | C1 |
| 5 | `ledger.run.started`, `.idle`, `.suspended`, `.resumed` (ledger) | root start; span events `heniochos.run.{idle,suspended,resumed}` | `heniochos.run.driver_stop` on suspended | — | none | C1 |
| 6 | `ledger.run.continued` (C1), fork header `forkOf` | span link on the successor's root to the predecessor's root | link attrs `heniochos.link.kind` = `continues`/`fork_of`, `heniochos.link.target` = `runId#seq` | — | OTel links (no GenAI rule) | C1 |
| 7 | `ledger.turn.opened` / `.closed` (ledger) | span `turn {n}` · INTERNAL (switchable, §3.2) | `heniochos.operation.name`=`turn`, `heniochos.turn.ordinal`, `.trigger`, `.outcome` | — | none (F2) | C1 |
| 8 | `ledger.input.received`, `.steered` (ledger) | span events on the turn | `heniochos.input.operation_id`, `.when_busy` | input text → root `gen_ai.input.messages` (row 1) | G#L910-L945 | C1 |
| 9 | `ledger.step.opened` / `.closed` + `model.call.requested` … `.completed` (model) | span `{op} {gen_ai.request.model}` · CLIENT; one per step, covering every attempt; `op` = `chat` (Anthropic Messages, OpenAI Chat and Responses), `generate_content` (Gemini), `text_completion` (legacy completions) | `gen_ai.operation.name`; `gen_ai.provider.name` (endpoint product; gateways per R#L84-L87 "best knowledge"); `gen_ai.request.model`; `gen_ai.response.model`; `gen_ai.response.id` (provider id, a `surface` field); `gen_ai.response.finish_reasons` (row 10); `gen_ai.usage.input_tokens` = `input.total`, `…output_tokens` = `output.total`, `…cache_read.input_tokens`, `…cache_write.input_tokens`, `…reasoning.output_tokens` (each only when known and non-zero; `unknown` is omitted, never 0); `gen_ai.conversation.id`; `gen_ai.conversation.compacted`=`true` after an applied compaction; `server.address`/`server.port`, `gen_ai.request.max_tokens`/`temperature`/`top_p`/`stop_sequences`/`reasoning.level`/`stream`, `gen_ai.response.time_to_first_chunk` **when K4 records them** (gap G4); `heniochos.model.purpose`, `.stop`, `.raw_stop`, `heniochos.request.digest`, `heniochos.adapter.id`, `heniochos.usage.*.provenance`, `heniochos.usage.channel`, `heniochos.cost.usd`/`.basis`/`.state`, `heniochos.profile.digest` | `gen_ai.input.messages` (rendered from the request manifest), `gen_ai.output.messages`, `gen_ai.system_instructions` (content unless plan-only, K2 §3.3); Struct.: `gen_ai.tool.definitions` | S#L171-L187; S#L188-L227; S#L228-L271; R#L278-L314; R#L336-L352; S#L842-L867 | C1 |
| 10 | `model.call.completed.stop` (K4 `StopReason@1`) | `gen_ai.response.finish_reasons` | `end_turn`, `stop_sequence` → `stop`; `tool_use` → `tool_call`; `max_tokens`, `context_window_exceeded` → `length`; `content_filter`, `refusal` → `content_filter`; `compaction` → `compaction`; `error` → `error`; `paused`, `unknown` → the raw provider value. The exact K4 value is always in `heniochos.model.stop`, and the raw one in `heniochos.model.raw_stop` | — | R#L210-L229; `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/gen-ai-output-messages.json#L144-L156` (FinishReason) | C1 |
| 11 | `model.call.failed`, `kernel.retry.scheduled`/`.abandoned` (model, kernel) | span events on the inference span: `heniochos.model.attempt_failed` {`heniochos.model.attempt`, `error.type` = `ModelErrorClass`, `http.response.status_code`}, `heniochos.retry.scheduled` | final failure: status error, `error.type` = class; a retried-then-successful call keeps status unset (core recording-errors: handled errors "SHOULD NOT be recorded") | error body is content (never exported outside `inline`, and never as a status description) | G#L26-L35; `open-telemetry/semantic-conventions@e10a930844c6:docs/general/recording-errors.md#L39-L55` | C1 |
| 12 | `model.call.delta`, `sandbox.exec.output_delta`, `hosting.event.reported` with `durability: eph` | never exported | — | — | G#L1016-L1018 (streaming chunks: "TODO") | — |
| 13 | model call with `purpose: 'plan'` | span `plan {gen_ai.agent.name}` · INTERNAL wrapping the inference span | `gen_ai.operation.name`=`plan`, `gen_ai.agent.name` | — | S#L682-L716 | C1 |
| 14 | model call with `purpose: 'compaction'` + `context.compaction.recorded` (context) | span `compaction {strategy}` · INTERNAL; the summariser's inference span is its child; a compaction without a summariser is a zero-duration span | `heniochos.operation.name`=`compaction`, `heniochos.compaction.outcome`, `.epoch`, `.strategy`, `.op`, `.tokens_before`, `.tokens_after`; sets `gen_ai.conversation.compacted` on later inference spans | summary text (content) | R#L448-L457 (`compacted`); `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/gen-ai-input-messages.json#L130-L150`, `open-telemetry/semantic-conventions-genai@547934afa90a:model/gen-ai/gen-ai-input-messages.json#L151-L170` (CompactionPart) | C1 |
| 15 | `context.edit.recorded`, `context.message.appended` (context) | span events on the turn: `heniochos.context.edit` {op, reason}, `heniochos.context.appended` {purpose} | — | appended text (content) | none | C1 |
| 16 | `effects.effect.intended` … `.settled` (effects), native tool call | span `execute_tool {gen_ai.tool.name}` · INTERNAL, child of the turn (sibling of the proposing inference span), from `intended` to `settled` | `gen_ai.operation.name`=`execute_tool`; `gen_ai.tool.name` = the model-facing surface name; `gen_ai.tool.call.id` iff the provider supplied one; `gen_ai.tool.type` = K3 `ObservabilitySpec.otelType`; `gen_ai.agent.name`; `gen_ai.conversation.id`; `error.type` = outcome for `tool_error`, `denied`, `timeout`, `refused`; `heniochos.tool.id` (canonical), `heniochos.effect.ordinal`, `.class`, `.outcome`, `heniochos.authority.verdict` | `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result` (only on success); Struct.: `gen_ai.tool.description` | S#L575-L601; S#L602-L628; R#L516-L547; R#L548-L591 | C1 |
| 17 | `effects.effect.dispatched` (per attempt), `.accepted` (C1), `.input_required` (C1), `.resolved` | span events `heniochos.effect.dispatched` {attempt}, `heniochos.effect.accepted` {handle surface}; `input_required` → child span `input_wait` until the next dispatch or settle; `resolved` (after an `unknown` settle) → zero-duration child span `effect.resolved` {resolution, by} | `settled` with `unknown`: status unset, `heniochos.effect.outcome`=`unknown`; the in-doubt window is the interval from the last `dispatched` event to `settled` | input request (content) | answers R3 open question 14 | C1 |
| 18 | `sandbox.exec.completed` (sandbox) | command refinement on the `execute_tool` span | `process.exit.code`; `heniochos.sandbox.backend`; `process.executable.name` only under `inline` (it is derived from the command line, which is content) | command line, output | S#L955-L975; S#L976-L995; S#L996-L1019 | C1 |
| 19 | MCP tool calls (`effects.*` with MCP provenance) and `tools.mcp.connected`/`.refused` (tools) | no second span: MCP attributes on the `execute_tool` span; connect and refuse as root span events | `mcp.method.name`, `mcp.protocol.version`, `mcp.session.id` (surface) | — | M#L43-L64; `open-telemetry/semantic-conventions-genai@547934afa90a:model/mcp/spans.yaml#L43-L50` | C1 |
| 20 | `authority.decision.recorded` (authority) | span event `heniochos.authority.decision` on the `execute_tool` span (or the root for `budget.extension`) | `heniochos.authority.verdict`, `.basis` | previews and argument-derived scopes are content (S3 REQ-SEC-223) | none | C1 |
| 21 | `authority.approval.requested` / `.resolved` (authority) | child span `approval` of the `execute_tool` span, requested → resolved | `heniochos.operation.name`=`approval`, `heniochos.approval.decision`, `.by`, `.deadline_ms` | preview (content) | none | C1 |
| 22 | `budget.reservation.made`, `budget.usage.consumed` (budget) | aggregated: `heniochos.cost.*` on inference and root spans | — | — | F6 | C1 |
| 23 | `budget.limit.warned`, `.exhausted`, `budget.guard.tripped` (budget) | span events on the root | `heniochos.budget.dimension`, `.limit`, `.observed`, `.guard` | — | none | C1 |
| 24 | `tools.surface.recorded`, `tools.call.rejected` (tools) | span events: `heniochos.tools.surface` {digest, reason} on the turn; `heniochos.tool.rejected` {surface name, rejection} on the proposing inference span | — | raw rejected arguments (content) | none | C1 |
| 25 | `subagents.child.spawned` / `.joined` (subagents), child run | the child's `invoke_agent` span is a child of the spawning `execute_tool` span when `scope.effect` is set (spawn through a tool), otherwise of the turn; same trace id; `.joined` → span event | `heniochos.child.run_id`, `.outcome` | — | S#L549-L573 | C1 |
| 26 | code-mode `subcall` steps (`purpose: 'subcall'` with `scope.effect`) | inference span is a child of the `exec_code` effect's `execute_tool` span | as row 9 | as row 9 | S#L575-L601 | C1 |
| 27 | `hosting.participant.launched`/`.exited`, `.negotiation.recorded`, `.handle.recorded`, durable `hosting.event.reported` (hosting) | span events on the hosted `invoke_agent` span (foreign kind as `heniochos.foreign.kind`, no payload), capped per span with the excess counted in the loss report; reported effects → row 16 with `heniochos.mediation`=`reported`; egress-mediated model calls → row 9 with `mediated` | `heniochos.participant.adapter`, `.protocol`, `.revision` | foreign payloads (content; P6 F31 via H1 rule 4) | none | C1 |
| 28 | `evals.score.recorded` (evals) | event `gen_ai.evaluation.result`: a log record parented to the evaluated span (deterministic ids) when the destination accepts logs, and a span event on that span when the score commits within the settle window before the span's export (§5.6) | `gen_ai.evaluation.name`; `gen_ai.evaluation.score.value` (number; an assertion exports 1 or 0); `gen_ai.evaluation.score.label`; `error.type` for errored scorers; `heniochos.evaluation.scorer.id`, `.version`, `.outcome` (`scored`, `not-scorable` with reason class), `.scale` | `gen_ai.evaluation.explanation` (the reason is content) | E#L16-L41; R#L1013-L1037 | C1 |
| 29 | measurement runs: scorer runs and experiment controller runs (`producer.part` ∈ {evals, experiments}) | root span named by `heniochos.operation.name` (`evaluate`, `experiment`), no `gen_ai.operation.name`; its `causes` become span links; `experiments.block.dispatched` → span events; trial runs' roots link to the dispatch event's span | `heniochos.correlate.experiment`/`.cell`/`.trial`/`.case` on trial roots (E2 §6.2) | — | none (F2) | C1 |
| 30 | workflow runs (W2) | `invoke_workflow {gen_ai.workflow.name}` · INTERNAL only for user-facing workflow entry points | `gen_ai.workflow.name` (low-cardinality definition name) | `gen_ai.input.messages`/`output.messages` | S#L630-L655; S#L656-L680; R#L1073-L1092 | C2 (with W2) |
| 31 | memory and retrieval operations (no Heniochos kind yet) | reserved: `gen_ai.memory.client` and `gen_ai.retrieval.client` spans once K5 or a retrieval part records them | per S | query text, records, documents | S#L309-L337; S#L404-L431; S#L432-L453 | C2 |
| 32 | `_<owner>.*` kinds (hand-rolled loops) | span event on the enclosing span, name `heniochos.extension`, attribute `heniochos.event.kind`; no body | — | — | R2 REQ-RUN-215 | C1 |
| 33 | system stream: `ledger.redaction.applied`, `.erasure.applied`, `.retention.applied`, `.projection.rebuilt` | not spans; they drive export actions: erasure fan-out (§5.5), and a delete plus re-export of affected traces after a post-capture redaction of exported content | — | — | F13 | C1 |

### 3.6 Span-tree, timing, status and emission rules

1. **Trace boundaries.**
   - A trace is a root run and its child runs. Child runs (subagents, W1) share the root's trace id.
   - Top-level runs that are separate units of work start their own traces and link to their causes. These are scorer runs, experiment trials and controller runs, rollover successors and forks.
   - Conversations are not traces: a conversation's runs are correlated by `gen_ai.conversation.id`, which Phoenix (measured) and Langfuse (from code) turn into a session (F4).
2. **Ids** follow F16: the trace id from the root run id, a span id from (run id, seq of the opening event, role). The role is `''` for a span opened by its own event (including approval, input-wait, resolution and run-closed spans), and `compaction` or `plan` for the wrappers opened by a model call.
3. **Timing.** Span start and end come from the opening and closing events' `at` (R2: display time, microseconds). Ordering inside the ledger stays by `seq`. Span events lie within their span. A fact that arrives after its span was emitted (a late score, an effect resolution) becomes a log event or a zero-duration child span instead. The spike's projector simply stretched the span end, which is acceptable only in batch mode.
4. **Status.**
   - Status is left unset on success and on a retried-then-successful operation, and set to error only for the outcomes listed in rows 1, 11 and 16.
   - `error.type` takes a low-cardinality value: the K1 reason, the K4 error class or the K3 outcome. The status description is left empty, because the core convention calls duplicating `error.type` there "NOT RECOMMENDED" and descriptions must not carry sensitive detail (`open-telemetry/semantic-conventions@e10a930844c6:docs/general/recording-errors.md#L39-L55`).
   - A `cancelled` run is not an error: status unset, outcome in `heniochos.run.outcome.*`.
5. **Names.**
   - Span names are the operation plus a low-cardinality identifier: model id, surface tool name, agent name, strategy id or turn ordinal.
   - Names never include arguments, paths, command lines or user text (REQ-OBS-122).
6. **Emission (incremental, per closed span).**
   - The projector follows each run on its own per-run cursor (R2 F17) and emits a span when its closing event commits: a turn at `turn.closed`, an inference span at `step.closed` (or `model.call.completed` outside a step), a tool span at `settled`, a wrapper at its closing kind.
   - The root `invoke_agent` span is emitted at the terminal event.
   - For a run that goes `idle` (K1 §7.2), the root is emitted at the first idle checkpoint after a configurable hold (default 15 minutes), with `heniochos.run.state`=`idle`. The terminal outcome then arrives later as a zero-duration child span `run.closed`. Re-export cannot update a span (F11).
   - Children before parents are fine: Phoenix stitched the tree when parents arrived (sheet §6.3).
7. **Delivery.** Delivery is at least once: an export batch is retried with the same ids. The projector's cursor advances only after the destination acknowledges, or, for an unreachable destination, the batch is parked with its cursor so the run's ledger writes never block (§3.11).

```mermaid
stateDiagram-v2
  [*] --> pending: opening event committed (step.opened / effect.intended / turn.opened / run.created)
  pending --> pending: inner events (attempts, decisions, deltas ignored)
  pending --> closed: closing event committed (step.closed / settled / turn.closed / terminal)
  pending --> held: run idle beyond hold (root only)
  held --> closed: emitted with state idle; terminal later as run.closed child
  closed --> exported: destination acknowledged (cursor advances)
  closed --> parked: destination unavailable or rejected (retry with backoff; same ids)
  parked --> exported: retry acknowledged
  exported --> deleted: erasure fan-out (destination supports delete by trace id)
  exported --> residual: erasure fan-out unsupported or partial (recorded)
```

### 3.7 Hosted participants, experiments and runs without a plan

- **Hosted runs** (H1 §3.5).
  - The root is an `invoke_agent` CLIENT span, because the participant is another process. Its child spans come from both mediation classes: egress-mediated model calls (row 9) and reported effects and turns (rows 7, 16), each marked `heniochos.mediation`. Where a reported fact and a mediated fact disagree, both are exported, as span events on the same span (H1 rule 2).
  - The participant's own telemetry stays off. Several participants send product telemetry or traces with content off-machine by default: FND-P4-004 (Kilo, Qwen Code, Gemini CLI), FND-P6-009 (Agents JS traces to OpenAI with sensitive data; Codex metrics), FND-P2-007. Heniochos's export is the governed path. Disabling the participant's own telemetry is an adapter duty for H1 and H3 (§8).
- **Experiments** (E2 §6.2). Each trial is its own trace, linked to the controller run's `experiments.block.dispatched` span event through `causes`, with `heniochos.correlate.*` on the trial root. Comparisons and verdicts stay in P-eval and the ledger: OTel carries no experiment analysis.
- **Runs without a plan** (hand-rolled loops, scorer runs). `gen_ai.agent.name` is omitted (conditional, "when available"). A measurement run is named by `heniochos.operation.name`, not `invoke_agent` (row 29).

### 3.8 Data model and ledger events

T1 proposes **one new kind**, in the system stream, for R2's deviation record (REQ-RUN-115):

| Kind | Owner | When | Body (metadata only) | Durability / retention | Tier |
|---|---|---|---|---|---|
| `trace.export.recorded` | trace | after a destination acknowledges a **content-bearing** export batch (profile `refs` or `inline`) | destination id; profile digest; mapping version; schema URL; trace ids; run ids with their head hashes at export; source erasure scopes; span and event counts; loss-report digest; `by` (principal, S3 REQ-SEC-241) | durable / audit | C1 |

- Metadata-only exports are not ledger events. Their progress is the projector's per-run cursor table (R2 §6.2), so the ledger does not grow with telemetry volume.
- Erasure fan-out results ride in R2's `ledger.erasure.applied { …, counts }` as `fanout: { destination, traceIds, result: 'deleted' | 'unsupported' | 'failed', residual?: string[] }[]`. That is an extension of R2's body, also for the deviation record.
- The loss report of each content-bearing batch is stored as a structural artifact. It contains no content: field names, counts and reasons.

### 3.9 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| Reads | `ledger` · R2 | events by per-run cursor, run rows, system stream (erasure, redaction) |
| | `ledger` content store · R2 | content reads under the exporting principal's authority, only for `inline` |
| | `authority` · S3 | the `content.export` principal-action decision for content-bearing profiles |
| | `egress`, credentials · S4 | `CredentialHandle` for the destination's headers |
| Writes | `ledger` system stream | `trace.export.recorded`; fan-out results inside `ledger.erasure.applied` |
| Produces | OTel destinations | OTLP spans and log events |
| Consumers | `web` · U3, `server` · U4 | export status per destination (cursor lag, parked batches, residual copies) |
| | T2 viewer | none: the viewer reads the ledger and P-transcript directly (Q-9), and links out to a destination by deterministic trace id |
| | `tools` · K3, `model` · K4, `hosting` · H1 | the id function, for live `traceparent` injection (§6) |
| | `evals` · E1, E5 | span ids of scored spans, so live scorers can refer to exported spans |

### 3.10 Failure and recovery

| Failure | Behaviour |
|---|---|
| Destination unreachable or 5xx | batch parked with its cursor; exponential backoff; the run is never blocked (export is asynchronous to the run) |
| Destination rejects a batch (4xx, size) | split and retry once; a still-rejected span is dropped and recorded in the loss report with the HTTP status; the cursor advances |
| Projector crash | restart from per-run cursors; re-emitting acknowledged spans is harmless where the destination keeps the first write and noisy where it duplicates (F11), so cursors advance only after acknowledgement |
| Content read returns `erased`, `redacted` or `expired` at export | attribute omitted; loss entry `content-erased` and siblings; refs stay as digests (they resolve to nothing) |
| Mapping version or schema URL change | new mapping table version; already exported spans are not rewritten; the destination record states which mapping a trace was exported under |
| A run is imported from another tier (R2 §5.4) | ids are the same (same run ids), so a re-export to the same destination is first-write-wins or duplicates per destination record; re-export is opt-in |
| Erasure fan-out partial (delete failed, destination lacks delete) | recorded per destination and trace id; the operator sees residual copies in U3/U4 status; retried on the next maintenance run |

### 3.11 Authority and security obligations

- Content-bearing export is a principal action (`content.export`, S3 REQ-SEC-209, REQ-SEC-241). A run can never configure or trigger it. At C0, where exports are not shipped, nothing applies. At C1 the decision is recorded and referenced by `trace.export.recorded.by`.
- Destination credentials are S4 handles. OTLP headers are never logged, and exporter error messages are reduced to status and message (CONVENTIONS §9.3 applies to product logs too).
- The projector decrypts content only in the exporting process and only for `inline`. Keys never leave the keystore (R2 §4.5).
- Exported metadata is not content (R2 REQ-RUN-210 keeps content out of bodies), but conversation ids and agent names are personal-adjacent identifiers in a third-party store. The destination record states the destination's retention so the operator can judge.
- The projector holds no authority over runs and confers none.

### 3.12 Resource expectations

From the spike (one host):
- **Projection:** about 0.4 ms per 100-event conversation without content, about 1.2 ms with content and redaction.
- **Payload:** OTLP protobuf of about 20 KB per 22-span conversation (26 KB with content).
- **Export call:** about 5–7 ms on loopback.
- **Visible in the backend:** about 150–160 ms per batch.

At R2's measured scale (2,412 events per 200-step run) that is roughly 10 ms of projection and about 0.5 MB of OTLP per run, linear in events, against a model latency of 0.45–7 s per call. Memory is bounded by the open spans of the runs being followed.

### 3.13 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-T1-1 | A fixture run (agent, model calls, tool calls, a subagent through a tool, a code-mode subcall, compaction, approval, a score) projects to spans whose required GenAI attributes are all present, with exact parent ids, deterministic ids and a loss report | fixture-verified | C1 |
| AC-T1-2 | The same projection exports unchanged to two OTLP backends and shows a nested agent → tool → model trace in each (met by this spike for Phoenix and Jaeger) | fixture-verified | C1 |
| AC-T1-3 | Profile `metadata` exports no captured content; profile `inline` exports content only after redaction, and a planted marker never reaches the destination | fixture-verified | C1 |
| AC-T1-4 | After `erase(scope)`, re-projection yields no content attributes, and the fan-out deletes every recorded trace id at a delete-capable destination (0 spans left), and records residual copies elsewhere | fixture-verified | C1 |
| AC-T1-5 | A score committed after its target span was exported reaches a logs-capable destination as `gen_ai.evaluation.result` parented to that span; for a trace-only destination within the settle window it arrives as a span event | fixture-verified | C1 |
| AC-T1-6 | The live C1 leg (real model, real sandbox) exports its run to one local backend and a Langfuse destination (OBS-T1-001) | live-executed | C1 |
| AC-T1-7 | The `trace` docs page publishes the mapping table with its schema URL, the `heniochos.*` registry and the standalone example | public | C1 |

### 3.14 Tier hypothesis and build round

- **C1** (build round 2 or later, with T2 and U3): P-span, the mapping at the pinned schema URL, profiles `metadata` and `refs`, the export record, erasure fan-out, the Phoenix and Langfuse destination records.
- **C1, after a principal model exists (L6, U4):** profile `inline`.
- **C2:** derived GenAI metrics, workflow and memory mappings, vendor adapters for scores.
- **C0 obligations without shipping export:** the ledger must already record what the mapping needs. That means K4's request parameters, timing and endpoint host (gap G4), K3's `otelType`, and `scope.effect` on subcall steps and spawns (rows 25–26). A late addition of those fields would leave C0 runs unexportable at full fidelity.

## 4. Gap list

| Id | Gap at the pin (or in the ledger) | Effect | Heniochos treatment | Owner / route |
|---|---|---|---|---|
| G1 | No cost attribute (F6) | Cost invisible to standards-only consumers | `heniochos.cost.usd`, `.basis`, `.state` (never a zero for unknown); vendor aliases per destination (`gen_ai.usage.cost` for Langfuse) | T1 (REQ-OBS-104, -127); upstream proposal at X5 |
| G2 | No convention for references to externally stored content: "TODO" (F3) | `refs` exports are Heniochos-specific | `heniochos.content.<attribute>.ref` = keyed digest (`hmac-sha256:…`), resolvable only through a Heniochos reader with authority | T1 (REQ-OBS-124); T2 and U3 resolve refs |
| G3 | No operation for a turn, a compaction, an approval wait or a measurement run (F2) | Generic spans in GenAI backends (Phoenix UNKNOWN) | Heniochos spans with `heniochos.operation.name`; `gen_ai.conversation.compacted` on later calls; CompactionPart for compaction content | T1 (REQ-OBS-110) |
| G4 | The ledger lacks sources for recommended inference attributes: request parameters (`temperature`, `top_p`, `stop_sequences`, `reasoning.level`, `stream`, `max_tokens` beyond `outputCap`), `time_to_first_chunk`, `server.address`/`server.port` (F10) | Recommended attributes missing on every inference span | Add `params` (non-content request parameters), `timing.firstChunkMs` and the endpoint host and port to K4's `model.call.*` bodies | U1 (contracts) and T3 (latency): open question 1 |
| G5 | `gen_ai.evaluation.result` has no scorer identity, version or scale; Phoenix has no logs endpoint; Langfuse maps no evaluation events (F5, F12, F14) | Scores lose provenance or are dropped | `heniochos.evaluation.*`; two delivery paths by destination capability; vendor score adapters optional | T1 (REQ-OBS-114); E3 and E5 for score placement (open question 3) |
| G6 | Development status; seven unreleased breaking changes; backends lag renames (F1, F8) | Silent attribute loss in consumers | Mapping keyed by schema URL; compat alias sets per destination; re-check at X5 and O1 | T1 (REQ-OBS-140, -141); X5 |
| G7 | Streaming chunks: "TODO" (`gen-ai-spans.md` L1016–L1018) | No place for deltas | Deltas are never exported; `time_to_first_chunk` only | T1 (row 12) |
| G8 | Hosted participants: no mediation concept; generic ACP agents have no provider-name member; `gen_ai.agent.id` reserved for stable hosted agent resources (`registry.yaml` L458–L469) | Reported and mediated facts look alike | `heniochos.mediation`; `gen_ai.agent.id` only for stable resources; documented `heniochos.*` provider value for unknown agents | T1 (row 2, 27); H3 |
| G9 | Retries: a span covers all retries, with no attempt attributes (F2) | Attempt history invisible | Span events `heniochos.model.attempt_failed`, `heniochos.retry.scheduled`, `heniochos.effect.dispatched` | T1 (rows 11, 17) |
| G10 | Effect lifecycle (in-doubt window, `unknown`, `resolved`, accepted handles) has no analogue | Exactly-once facts invisible to OTel consumers | Rows 16–17 (answers R3 open question 14) | T1 |
| G11 | Budget, guard and authority facts have no analogue | Policy facts only as Heniochos events | Span events (rows 20–23) | T1 |
| G12 | Cross-run causality: links have no GenAI semantics | Trials, scorers and rollovers relate only through Heniochos attributes | Links with `heniochos.link.kind` (rows 6, 29) | T1 |
| G13 | Reasoning: `ReasoningPart` exists for text, but provider continuation data is opaque (K4 F11) | Risk of exporting opaque, large, replay-only blobs | Continuation data is never exported, under any profile; reasoning text only under `inline` | T1 (REQ-OBS-121) |
| G14 | Memory and retrieval: conventions exist, no Heniochos producer yet | Nothing to map at C1 | Rows 30–31 reserved | K5 (memory, C1–C2); W2 |
| G15 | Metrics (`gen_ai.client.inference.*`, `gen_ai.invoke_agent.*`, `gen_ai.execute_tool.duration`) are defined but not derived | No GenAI metrics from Heniochos at C1 | Derived from P-span or P-eval at C2 | T3 (live monitoring) |
| G16 | No OTel-level deletion protocol | Erasure of exported copies depends on vendor APIs | Destination `deleteByTrace` capability and residual-copy records (§5.5) | T1 (REQ-OBS-126, -127); L6 for legal reading |
| G17 | OTel JS SDK 3.0 major release and package rename (F19) | Dependency churn for `trace-otel` | Pin by floor; U1 and L3 choose the major | U1, L3 (open question 6) |

## 5. Part 2 — export governance: profiles, redaction, sampling, content references, retention and erasure

The governing constraints:
- OL-125: retention, erasure and PII redaction across ledger, exports and datasets.
- Q-48: captured content is encrypted under per-scope keys from its first write, erasure is key destruction, and plaintext export is an explicit, recorded opt-in.
- S3 REQ-SEC-241: content-bearing export is a principal action.

The ledger's guarantee is unchanged by export. What T1 adds is what leaves the erasure domain, under whose decision, and what happens to it later.

### 5.1 Export profiles

| Profile | Carries | Default | Erasure exposure | Decision |
|---|---|---|---|---|
| `metadata` | §3.5 attributes outside the "Content" and "Struct." columns; usage, cost, outcomes, ids, names, digests | **yes** | none: no captured content leaves; conversation ids and names are identifiers, governed by the destination's retention | configuration (no principal action) |
| `metadata+structural` | plus tool definitions, tool descriptions, agent descriptions, plan-only system instructions (K2 §3.3: structural only when rendered from the plan alone) | no | none for captured content; definitions may still be sensitive (semconv marks them so, F3) | configuration, recorded |
| `refs` | plus `heniochos.content.<attribute>.ref` keyed digests for every content attribute | no | none: digests are keyed per scope (R2 F13), so after erasure they confirm nothing and resolve to nothing | configuration, recorded in `trace.export.recorded` |
| `inline` | plus redacted content in the semconv attributes (`gen_ai.input.messages`, `…output.messages`, `…system_instructions`, `…tool.call.arguments`, `…tool.call.result`, `gen_ai.evaluation.explanation`) | no | **plaintext leaves the erasure domain**; covered only by the fan-out (§5.5) | principal action `content.export` (S3), recorded; per destination; never configurable from inside a run |

- Profiles are versioned documents with digests. A destination binds exactly one, and the profile digest is in every export record.
- Never exported under any profile: reasoning continuation data (G13); credentials (which never reach the ledger anyway, R2 §3.9); ephemeral deltas; raw provider error bodies outside `inline`; foreign payloads from hosted participants outside `inline`.
- Truncation is a profile option that preserves JSON structure, as the semconv allows (`open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L947-L972`). Every truncation is a loss entry.

### 5.2 Redaction

Redaction happens at three points: two are R2's and one is T1's.
1. **At capture** (R2 REQ-RUN-226): credential patterns at C0, PII detectors at C1. The original never reaches the store.
2. **After capture** (R2 REQ-RUN-225): `ledger.redaction.applied` deletes the ciphertext. For runs already exported under `inline`, the projector then deletes the affected traces at delete-capable destinations and re-exports them. A trace is the unit, because spans cannot be updated (F11).
3. **At export (T1):** the profile's redactors run on every content string before it becomes an attribute or event attribute.
   - **Ordering:** export redactors run after capture redaction and before truncation.
   - **Loss report:** every replacement is a loss entry (rule id, count), never the original.
   - **One path:** no other output path carries content. Span names, status descriptions, error types and metadata attributes are content-free by construction (REQ-OBS-122). The spike showed this mechanism (F15).
   - **Detectors:** C1 adds configurable PII detectors, the same seam as R2's capture-time detectors, with an accuracy obligation (OBS-T1-002).

### 5.3 Sampling

- **The ledger is never sampled.** Every durable event is recorded whatever the export does, so the semconv's rule that the upload hook runs "regardless of the span sampling decision" (F3) is met structurally: content lives in the content store, not in the exporter.
- **Export sampling is per root trace.** The rule is `keep(traceId) = hash(traceId) < rate × 2^64`, deterministic on the trace id and therefore reproducible, as E1 REQ-EVAL-108 asks of live scoring.
- **Override rules.** These always export: runs whose outcome is `failed`, `refused`, `budget_exhausted`, or whose cause is not `subject`; runs with a score; runs carrying a correlate key (experiment trials). These never export: runs whose principal opted out.
- **Tail-based by construction.** The projector knows the outcome of a run before it emits the root, but it emits children incrementally (§3.6). The sampling decision is therefore made at the opening of the root, from the trace id and the rules knowable then. A run excluded at opening that later qualifies under an override rule is exported whole at its terminal event, or when its score commits (a late, batch export). The decision is recorded in the export cursor.
- **Children follow the root.** A child run shares the root's trace and its decision.

### 5.4 Content upload: Heniochos's content store is the external storage

The semconv's production pattern is "store content externally and record references on the spans" (F3). Heniochos already stores content externally: in the content store, encrypted under per-scope keys (R2 §4; Q-48). Upload therefore needs no third store and no upload hook.
- **Exporting a reference.** `refs` exports the keyed digest as `heniochos.content.<attribute>.ref`. A viewer with authority resolves it through `LedgerReader.content` (R2 §3.3); T2 and U3 link from a destination's span to Heniochos's view by the same deterministic ids.
- **After erasure.** Erasing the scope destroys the keys. Every exported reference then resolves to `erased` (measured: 30 references, F13), and the digest confirms nothing about the content, because it is keyed (R2 F13).
- **The default for users who want content beside their traces.** `refs` is the recommended production setting, with the content viewed in Heniochos. `inline` is for pre-production and for destinations under the operator's own data controls, as the semconv itself frames the choice (`open-telemetry/semantic-conventions-genai@547934afa90a:docs/gen-ai/gen-ai-spans.md#L910-L945`).

### 5.5 Export records, retention and erasure of exported content (OL-125 under Q-48)

1. **Export record.** Each acknowledged `refs` or `inline` batch appends `trace.export.recorded` (§3.8). It holds the destination, the trace ids, the source scopes, the head hashes of the exported runs, the profile and mapping, and the principal decision. That record is R2's provenance-index entry for an `export` erasure scope (R2 §4.4, REQ-RUN-227).
2. **Retention of exported data** belongs to the destination. The destination record states its retention: Phoenix exposes a per-project retention policy (`PATCH /v1/projects/{project_identifier}/retention`); Langfuse has its own, not read here. Heniochos records the setting the operator configured and never claims retention it does not enforce. Ledger retention (`ledger gc`, R2 §7.3) does not delete exported copies, except where the operator enables "retention fan-out", which uses the same delete path as erasure.
3. **Erasure fan-out.** `erase(scope)` (R2 §7.4) destroys the keys, which makes every ledger read and every exported reference dead (F13). For each export record that carried the scope's content under `inline`, it then calls the destination adapter's `erase(traceIds)`. It records the per-trace result, `deleted`, `unsupported` or `failed`, in `ledger.erasure.applied.fanout`, with the adapter's known residuals:
   - **Phoenix:** delete by OTel trace id (HTTP 204, then 0 spans; measured).
   - **Langfuse:** delete by trace id. Its raw OTLP batch files remain unless the blob-storage file log or bucket lifecycle rules are configured (F14).
   - **Jaeger:** no delete; retention only.
   Failed deletions are retried by the next maintenance run.
4. **What erasure does not reach,** stated in the docs and shown in U3: a destination without delete, a destination's own backups and raw ingestion files, and anything a destination user downloaded. This is why `inline` is a recorded principal decision per destination, and why `refs` is the recommended production setting.
5. **Metadata-only exports** carry no captured content, so content erasure has nothing to delete there. If an operator's policy treats conversation ids or names as personal data, the same fan-out deletes the traces on request; the scope's trace ids are derivable from the run ids (F16).

### 5.6 Destination capability records (with the three examined)

| Field | Phoenix 20.22.0 | Jaeger 2.22.0 (in-memory) | Langfuse at `6343bd819089` (code, not run) |
|---|---|---|---|
| Protocols | OTLP/HTTP protobuf `/v1/traces`; gRPC 4317 (startup banner) | OTLP/HTTP 4318 (used); gRPC 4317 exposed by the image (not used) | OTLP/HTTP protobuf or JSON `/api/public/otel/v1/traces`; no gRPC found |
| Logs (`gen_ai.evaluation.result` as log event) | **no** (HTTP 405) | not tested | no evaluation mapping |
| Span events, links | kept (events shown on spans) | kept (logs; links as FOLLOWS_FROM) | events read for content only, not kept as metadata |
| GenAI interpretation | converts `gen_ai.*` to OpenInference; `invoke_workflow`, `plan` and Heniochos spans → UNKNOWN | none (generic) | `gen_ai.operation.name` → GENERATION, AGENT or TOOL; session from conversation id; agent spans' usage skipped |
| Re-export of the same ids | first write wins | duplicates | not measured |
| Delete by trace | `DELETE /v1/traces/{otel trace id}` → 204 | none (404) | `DELETE /api/public/traces/{traceId}`; residual raw batch files unless the file log is on |
| Retention | per-project policy (REST) | process lifetime (in-memory) | product feature (not read) |
| Aliases needed | `gen_ai.usage.cache_creation.input_tokens` (pre-rename) | none | `gen_ai.usage.cost` (cost; optional) |
| Limits | not measured | not measured | 512 MiB body default; spans above 9.5 MB are logged, not rejected (`langfuse/langfuse@6343bd819089:packages/shared/src/env.ts#L242-L242`, `langfuse/langfuse@6343bd819089:packages/shared/src/server/otel/OtelIngestionProcessor.ts#L1541-L1551`) |
| Telemetry default to fix | none observed | none observed | compose `TELEMETRY_ENABLED=true` |

The conformance kit (L7) checks each destination record against a live container: logs accepted or not, re-export semantics, and delete. The adapter refuses `inline` for a destination whose `deleteByTrace` is absent unless the operator acknowledges residual copies in the principal decision (REQ-OBS-126).

### 5.7 PII

- PII in content is handled by R2's capture-time detectors (C1) and T1's export-time redactors (C1), on the same seam with the same rule format.
- PII in metadata is avoided by construction. Command lines, paths, arguments and messages are content (R2 REQ-RUN-210). Span names use model, tool and agent names only. Ids are opaque UUIDv7-derived values.
- The residual identifiers are the conversation id (an opaque UUID, but a linkage key in third-party stores) and the principal, which is never exported (no `user.id` is set by default; a destination profile may add it for Langfuse's user views, recorded as a principal decision).
- Whether exported metadata needs deletion under a given law is L6's question (open question 5).

## 6. Live context propagation (`traceparent` without live spans)

- **Why.** Some callees emit their own OTel spans: an MCP server, a gateway the operator runs, a hosted participant with its own instrumentation. Propagating W3C trace context lets their spans join Heniochos's trace in the same destination.
- **How, without a second write path.** The ids are deterministic (F16), and the event that opens a model step or an effect is durable before the external action starts (R2 REQ-RUN-204). So at dispatch the caller knows the span id of the span it is inside. The kernel, K3's MCP client and K4's adapters compute `traceparent = 00-<traceId>-<spanId>-<flags>` from (root run id, run id, seq) without asking the projector. `flags` carries the export-sampling decision (§5.3).
- **Where.**
  - **MCP requests:** `params._meta.traceparent` (and `tracestate`, `baggage` when configured), unprefixed, as the pinned MCP conventions specify (F17).
  - **Model endpoints:** only those the operator owns (local runtimes, self-hosted gateways), as an HTTP header, opt-in per endpoint record (K4 `EndpointId`, S4 egress policy). Never to third-party providers by default, because the header discloses trace ids to the provider and buys nothing.
  - **Hosted participants:** only through a channel the participant documents. H3 decides per adapter (open question 7).
- **When not.**
  - No destination is configured: there is nothing to join.
  - The trace is not sampled: `flags` = `00`, or omitted.
  - A run is replayed (R4): a replay is a new run with new ids.
- **Nothing is recorded.** The headers are a pure function of ledger identity, so there is nothing to persist.

## 7. The Q-9 verdict

**Q-9 (own ledger + local viewer; OTel GenAI export as a first-class sink) is supported** (F18; OL-089).
- **The ledger stays the store.**
  - The OTel side is unreleased and changing (F1).
  - Backends diverge on logs, re-export, deletion and attribute versions (F8, F11–F13).
  - There is no convention for cost or for content references (F3, F6).
  - Nothing exported can be crypto-erased (F13).
  Any of these would be a defect in a system of record and is only a property of a sink.
- **Export is cheap and faithful.** Projecting a run costs about 0.4 ms per hundred events without content (1.2 ms with content and redaction). Two different backends received every attribute and parent unchanged, and the GenAI-aware one classified agent, model and tool spans from the conventions alone (F9, F10). So the sink can be first-class at negligible cost to the runtime.
- **The local viewer (T2) reads the ledger, not OTel.** It shows content under the reader's authority, follows forks and replays (R4), and survives erasure honestly (`erased` placeholders), which an OTel backend cannot.
- **Sharpened statement for X3 and O5.** "Own ledger and local viewer. OTel GenAI export is a first-class, derived projection, versioned by semconv schema URL, governed by export profiles (no captured content by default; content export a recorded principal action) and by per-destination capability records that drive erasure fan-out."

## 8. Routed findings: dispositions

**Source.** `docs/planning/registers/findings.csv`, last row per `finding_id`, read at 2026-10-23T01:29:00Z. Every row with disposition `open` or `defer` whose `landing` names T1 is listed: 25 rows. Three rows (FND-A3-001, FND-R2-004 and part of FND-R2-021) match only because they name *thesis* T1.

**Kinds of disposition:**
- **Resolved here**: T1 was the last open landing, and a superseding row is proposed (§Proposed register entries).
- **T1 share resolved**: T1's part is answered at the section given, while other landings that are not yet accepted keep the row open. No superseding row; the coordinator annotates.
- **Routed onward**: to a named, not-yet-accepted unit.
- **Out of scope**: with the reason.

| Finding | Claim (abridged) | Disposition | Where / to whom |
|---|---|---|---|
| FND-A2-004 | OTel GenAI conventions have no release and are development-status | **Resolved here** | F1; §3.5 pin; REQ-OBS-140, -141 |
| FND-R1-010 | Langfuse ingestion body limit: code 4.5 MB vs docs 5 MB | **Resolved here** | F14: 4.5 MB is the legacy `/api/public/ingestion`; the OTLP endpoint defaults to 512 MiB |
| FND-E1-008 | pydantic-evals emits `gen_ai.evaluation.result`; T1 adopts after confirming the revision | **Resolved here** | F5 (present at the pin); row 28; REQ-OBS-114 |
| FND-K4-018 | Usage inclusive of cache; reasoning subset; no cost attribute | **Resolved here** | F6; rows 9–10; REQ-OBS-104, -105 (answers K4 open question 8) |
| FND-R2-019 | Trace-side redaction before data leaves; exports default to no content with loss reports | **Resolved here** | F15; §5.1, §5.2; REQ-OBS-115, -120, -121 |
| FND-K3-022 | Tool span attributes at the pin; tool definitions carry what T1 needs | **Resolved here** | Row 16; REQ-OBS-106 (adopts K3 `ObservabilitySpec`) |
| FND-R1-003 | Durability and retention class per kind | **Resolved here** (R2 and R3, the other landings, are accepted) | Row 12 (ephemeral kinds never exported); §5.5 (export retention is the destination's, recorded) |
| FND-R1-001 | H1 holds only in projection form | T1 share resolved | F9, F10, F18; X3 and the landscape addendum still open |
| FND-R1-013 | Candidate taxonomy for R2, T1, E5 | T1 share resolved | §3.5 maps every family R2 kept (R2 §8.1); E5 still open |
| FND-R2-010 | Reads are fast; a projection rebuild over 24,000 events takes 150–173 ms | T1 share resolved | F10 (P-span projection 0.4 ms per 100 events); L7 and E5 still open |
| FND-R2-013 | Crypto-erasure needs content outside the chained record, encrypted from first write, keyed digests | T1 share resolved | §5.4, §5.5, F13 (export side under Q-48); L6, S4, E5 still open |
| FND-R2-017 | Per-run cursors for cross-run consumers | T1 share resolved | §3.6 item 6 (P-span follows per-run cursors); U4, E5 still open |
| FND-R2-021 | Thesis H1 supported in projection form; T1 measures OBS-R1-002 | T1 share resolved | F10 (OBS-R1-002 satisfied); the thesis verdict is X3's |
| FND-L1-011 | Bun's `async_hooks` and diagnostics channels are partial; context propagation at risk | T1 share resolved | §3.2, §6: P-span and `traceparent` need no async context (ids are a pure function), so Bun's partial `async_hooks` does not affect export; U1 still open |
| FND-P7-009 | AI SDK OPA adapter allows on no rule and records inputs and outputs by default; Cloudflare keeps trace content off | T1 share resolved | F7, §5.1 (content off by default); S4 still open |
| FND-P5-012 | Q-33 completeness check, P5 (Pydantic AI Harness, Deep Agents JS, MAF) | T1 share resolved | The T1 item ("`pydantic_evals` and the semconv string") is F5; the other units' items stay open |
| FND-P6-016 | Q-33 completeness check, P6 (Agents JS, Codex, Claude SDK) | T1 share resolved | The T1 item ("Codex `codex-rs/otel` semconv revision") is F7: Codex uses its own `codex.*` vocabulary and declares no semconv revision; other landings stay open |
| FND-P2-007 | No default off-machine telemetry; hosting DeepSeek Harness requires overriding its upload default | Routed onward | **H3**: adapter duty to disable participant telemetry; T1's own posture is §5.1 (exports off until configured) |
| FND-P4-004 | Kilo, Qwen Code and Gemini CLI send product telemetry off-machine by default | Routed onward | **H3** (adapters must disable it; §3.7) |
| FND-P6-009 | Agents JS exports traces with sensitive data to OpenAI by default; Codex release builds send metrics to a vendor | Routed onward | **H3** (participant governance); Heniochos's own export is §5.1 |
| FND-P1-009 | VoltAgent's protocol SDKs lag A2 pins; its traces use non-`gen_ai` names | Routed onward | **H2** for the protocol-SDK part; T1's vocabulary choice (`gen_ai.*` at the pinned schema URL) is §3.2 and REQ-OBS-140 |
| FND-A3-001 | Unit ids T1–T3 and H1–H3 collide with thesis and hypothesis labels | Out of scope | Addressed to CONVENTIONS or the X1 glossary; this note follows it ("unit T1", "thesis T1") |
| FND-R2-004 | Measured ledger write path | Out of scope | Landing is *thesis* T1 at X3 and L7, not this unit |
| FND-P3-009 | The pi-telemetry README overstates agent-core instrumentation (informational) | Out of scope | Informational; no T1 design decision depends on pi's telemetry |
| FND-P2-016 | Q-33 completeness check, P2 (DeepSeek Harness, Cordis) | Out of scope for T1 | The review's T1-adjacent item (Cordis `logger.ts`) bears on no export decision; listed under What I did not examine |

**Totals:** 7 resolved here (superseding rows proposed), 10 with T1's share resolved, 4 routed onward (H3 ×3, H2), 4 out of scope.

## 9. Observation obligations

**Source.** `docs/planning/registers/observation-obligations.csv`, last row per id, read at 2026-10-23T01:29:00Z. T1 owns three obligations; no other open row names T1.

| Obligation | Required evidence | What T1 obtained | Disposition |
|---|---|---|---|
| OBS-A2-003: has semantic-conventions-genai cut a release or changed stability? | `delta-check.mjs --standards` output plus a manifest citation | At T1 start (2026-10-23T01:31:36Z): AHEAD 2, no tags or releases, manifest still `stability: development` at the pin; the newer commit touches only metrics notes (F1). Freezing names is still impossible, which is what the obligation blocks | **Re-owned to X5** (open) for the scheduled re-checks at X5 and O1, with the T1-start readout in `landing` |
| OBS-R1-002: lag and field loss of the ledger → OTel GenAI projection; does any required GenAI attribute lack a ledger source? | Projection from a fixture run with a declared drop list; lag measured over N ≥ 5 runs | Fixture projection with a declared drop list (sheet §6.9); lag over N = 7 per profile, plus 105 per-span measurements (§7 of the sheet); no required attribute missing; eight recommended attributes need K4 fields (F10) | **Satisfied** |
| OBS-E1-003: is `gen_ai.evaluation.result`, with name, score value and label, and explanation, present at the pinned revision? | Semconv registry read at the pin; compare with `pydantic_evals/_otel_emit.py#L37-L54` | Present (`events.yaml` L16–L41, `registry.yaml` L1013–L1037); pydantic-evals uses the same four names (F5) | **Satisfied** |

**New obligations** (rows below):
- OBS-T1-001: the Langfuse live leg (L7).
- OBS-T1-002: PII-detector accuracy for export and capture redaction (L7).
- OBS-T1-003: P-span hand-off lag on a live C1 run (L7).

## 10. Theses touched

| Thesis | Verdict from T1 | Why |
|---|---|---|
| T1 one logical ledger | **supports** | Tracing is served by a projection of the one ledger, with exact parents, no transport loss, deterministic ids and well under a millisecond per hundred events (F9, F10, F16); the strong single-store reading stays rejected (F18; R1 F21) |
| T2 enforced safety by default | **supports** | No captured content leaves by default; content export is a recorded principal action; redaction sits in the projector, where no destination can bypass it (F7, F15; §5) |
| T7 library of parts | **supports** | A hand-rolled loop exports with the ledger, the projector and any OTel exporter, without the kernel (§3.4; F9) |
| T8 integration as moat | **supports, weakly** | Of the four exporters and one backend read, none ties export to erasure or records what left; Heniochos's export records and fan-out do (F7, F13, F14). This is a design claim, measured on one backend |
| T9 TS-first viable for systems layers | **supports for this layer** | Pure TypeScript projection and the stock OTel JS exporters; the only caution is the OTel JS major-version churn (F19) |
| T10 small live core first | **supports, with a C0 obligation** | Export is C1, but C0 runs must record the fields the mapping needs (gap G4; REQ-OBS-118) or they cannot be exported at full fidelity later |
| T4 hosted participants | **neutral** | Rows 2 and 27 map hosted runs; nothing hosted was exported in the spike |

## Question coverage

| # | Unit question or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Which OTel GenAI conventions (invoke_agent, execute_tool, inference, retrieval, memory; content capture) map from ledger events, and where are the gaps? | §3.5 (table), §3.6, §3.7, §4 (gaps); F2–F6, F8, F17 | answered (retrieval and memory reserved: no Heniochos producer yet, G14) |
| 2 | How do redaction, sampling and content upload work, including retention and erasure of exported content and PII (OL-125)? Does Q-9 hold? | §5.1–§5.7, §7; F3, F7, F13, F15, F18 | answered (mechanism measured on one backend; legal sufficiency with L6, open question 5) |
| 3 | Does a local spike export cleanly into Langfuse and/or Phoenix? | F9–F13; sheet | answered for Phoenix (and Jaeger); Langfuse not run, read from code (F14), live leg carried as OBS-T1-001 |
| A1 | The mapping cites the pinned semconv revision | §3.5 legend and Basis column; F1–F6, F17 | answered |
| A2 | The spike shows a nested agent → tool → model trace in at least one backend | F9; sheet §6.1 | answered (Phoenix; also agent → tool → agent → model) |
| OL-006, OL-065 | Observability and tracing: ledger-derived spans, OTel export (viewer is T2) | §3, §7 | answered for T1's share |
| OL-025, OL-089 | Q-9 tested; confirmed or revised | §7, F18 | answered: supported, sharpened wording for X3 and O5 |
| OL-030 | H1 one logical ledger serving tracing | F9, F10, F16; §10 | answered (projection form) |
| OL-053, OL-103 | OTel GenAI support pinned to a semconv revision; protocol negotiation | F1, F17; REQ-OBS-140, -141; §6 | answered (schema-URL-keyed mapping; MCP propagation) |
| OL-125 | Retention, erasure and PII across exports | §5.5, §5.7; F13 | answered for exports |
| K4 OQ8 | Cost under a Heniochos namespace; finish-reason mapping | F6; rows 9–10 | answered |
| R3 OQ14 | Attempts, dispositions and the in-doubt window on `execute_tool` spans | Rows 16–17 | answered |
| R2 OQ6 | P-span from the normalized row: loss-report fields, content per profile, conversation id from the run row | §3.3 `LossReport`, §5.1, F4 | answered |
| E1 OQ7 / OBS-E1-003 | `gen_ai.evaluation.result` at the pin | F5; §9 | answered |
| Routed findings | 25 rows | §8 | answered (7 resolved, 10 T1 share, 4 onward, 4 out of scope) |
| Obligations | OBS-A2-003, OBS-R1-002, OBS-E1-003 | §9 | two satisfied, one re-owned to X5 |

## What I did not examine

- **Langfuse at runtime.** Not run, for four reasons. The host disk was 97 % full (13–16 GiB free), and Docker Desktop's disk image does not shrink when images are removed. The newest Langfuse image past the 7-day floor (4.59.0, 2026-10-14) is seven releases behind the pinned code. The stack needs five more images. Its S3 store is published only as a floating `latest`. Observation obligation OBS-T1-001 (L7).
- **Langfuse code beyond the observability slice.** Not read: the flattened `gen_ai.prompt.*` reconstruction, the metrics endpoint, the authentication internals, the deletion queries behind `deleteTraces`, and the persistence slice (R1 read it). Partial, read by a subagent; nine citations re-read. Out of scope for T1's question.
- **Phoenix beyond ingestion.** Not examined: Postgres mode, authentication, retention-policy enforcement, and whether `DELETE /v1/traces` reaches database free pages, the WAL or backups. Deletion durability is deferred to L6 (open question 5) and the L7 conformance kit.
- **Other backends** (Opik, Laminar, Helicone, LangSmith, Logfire, Braintrust). Out of scope: two backends answer the question. T2 compares viewers.
- **The OTel core specification beyond `recording-errors.md`.** Not read: the Logs data model, the span-event deprecation discussion, W3C Trace Context's randomness rules, and the environment-variable carrier. The claims that depend on them are marked as derivations (F16, §6).
- **Semconv metrics** (`gen-ai-metrics.md`, `gen-ai-token-metrics.md`) beyond their names and the post-pin note change. Deferred to T3 (G15).
- **Provider-specific refinements** (OpenAI, Azure, Bedrock) beyond the Anthropic usage note. Each K4 dialect table maps its provider at build time; deferred to the K4 adapter work at U1 and L7.
- **Hosted, experiment, workflow and memory runs in the spike.** Not exported. They are mapped by derivation (rows 2, 27, 29, 30, 31). Deferred to L7 (fixtures) and H3.
- **Harbor's ATIF-to-OTel converter** (E1 §6.7, §2.7 row 8). Not read; deferred to E3 (trajectory import).
- **Q-33 completeness items for T1 not covered by F5 and F7:** VoltAgent's Langfuse and Vercel exporter mappings, Kilo's `kilo-telemetry` payloads, Cordis's logger, and Mastra's `experimentId` span lift. Out of scope: none bears on the mapping or the export governance, and the participant-telemetry items are routed to H3 (§8).
- **Runtime parity.** The spike ran on Node v25.2.1 (the host's only Node), not on the Q-46 LTS lines. The projection uses no runtime-specific API. Deferred to L7's runtime matrix.
- **Export under load, remote backends, gRPC.** Not measured (local, loopback, HTTP protobuf only). OBS-T1-003 covers the live hand-off lag.

## Open questions

No operator decision is required: content-bearing export as an opt-in, recorded principal action is already the direction of Q-48 and S3 REQ-SEC-241. Each question names its resolver (open units only; accepted units' follow-ups go to the unit that consumes them).

1. **U1 (contracts) and T3 (latency accounting): the K4 payload fields the mapping needs** (gap G4).
   - `model.call.requested.params`: the non-content request parameters `maxTokens`, `temperature`, `topP`, `stopSequences` (count or the strings, which are structural when plan-derived), `reasoningLevel` and `stream`.
   - `model.call.completed.timing.firstChunkMs`.
   - The endpoint's `host` and `port` on `model.call.requested.endpoint`.
   K4 is accepted, so U1 carries the contract change and T3 the latency semantics. They must be present at C0 (REQ-OBS-118).
2. **W1: spawn through a tool.** When a tool (for example `task`) spawns a child run, `subagents.child.spawned` carries the spawning effect's ordinal in `scope.effect`, so the child's root nests under the tool span (row 25). Likewise, K1's code-mode `subcall` steps carry `scope.effect` (row 26; K1 is accepted, so W1 and U1 carry it).
3. **E3, with E5: where score events live and the settle window.** E2 left score placement relative to a closed trial run to E3 (E2 §6.2, its open question 4). T1 needs only the target `EventRef`, which yields the target span id. The span-event path needs a settle window; T1 proposes a default of 30 seconds after the target run's terminal event, after which only the log path is used.
4. **L7: the export conformance kit.** Containers for Phoenix, Jaeger and Langfuse, checking each destination record: logs, re-export semantics, delete, aliases. AC-T1-1 to AC-T1-6. OBS-T1-001 to OBS-T1-003.
5. **L6: legal reading of exported data.**
   - Do conversation ids and agent names in a third-party trace store count as personal data that an erasure request must reach?
   - Does a backend's delete-by-trace satisfy an erasure duty when the backend keeps raw batches or backups?
   - What default retention should Heniochos's documentation recommend for destinations?
6. **U1 and L3: packages and the OTel JS major.** The split between `trace` (projection, no OTel dependency) and `trace-otel` (adapter), and whether to build on OTel JS 2.x or the 3.0 line released 2026-10-20 once it passes the floor (F19).
7. **H3: participant telemetry and provider attribution.**
   - Per-adapter switches that disable a hosted participant's own telemetry (FND-P2-007, FND-P4-004, FND-P6-009).
   - The `gen_ai.provider.name` value for agents with no enum member.
   - Whether to pass `traceparent` into participants that document a channel (§6).
8. **T2: the viewer's link-out.** Linking from a run in the local viewer to the same trace in a configured destination by deterministic trace id, and resolving `refs` exports back into the viewer.
9. **X5: the semconv re-check and upstream proposals.** OBS-A2-003 is re-owned to X5. Should Heniochos propose upstream a cost attribute and a content-reference convention (G1, G2), and adopt the upstream names if they land?
10. **X1: two additions to R2's deviation record.** R2 is accepted, so the vocabulary unit takes them: the system-stream kind `trace.export.recorded`, and the `fanout` field on `ledger.erasure.applied` (§3.8).
11. **K5: memory events.** When learning memory lands (C1–C2), its ledger kinds should carry the store id, record ids and counts that the `gen_ai.memory.client` mapping needs (row 31).

## Spec requirements emitted

**Range.** Proposed, within REQ-OBS-100 … REQ-OBS-199. The ids used are 100–118, 120–133, 140–141, 145–146 and 150–152, 40 in all. The gaps are deliberate:
- 100–118: mapping and identity;
- 120–133: governance and delivery;
- 140–141: versioning;
- 145–146: packaging;
- 150–152: acceptance legs.
Ids 119, 134–139, 142–144, 147–149 and 153–199 are unused.

**Mapping and identity**
- REQ-OBS-100 — The `trace` part's P-span projection follows R2's projection contract (per-run cursors, declared drops, declared maximum lag), emits finished-span records and evaluation events derived only from ledger events and content reads, is never a source of truth, and never appends run events. · fixture-verified · C1 · F9, F10
- REQ-OBS-101 — Trace and span ids are deterministic: the trace id is the first 16 bytes of SHA-256("heniochos.trace\0" ‖ root run id), and a span id the first 8 bytes of SHA-256("heniochos.span\0" ‖ run id ‖ "#" ‖ seq of the opening event [‖ "\0" ‖ role]). Child runs use the root's trace id; measurement runs, trials, rollovers and forks start their own traces. · fixture-verified · C1 · F16
- REQ-OBS-102 — Each run exports one `invoke_agent` span: INTERNAL for native runs, CLIENT for hosted participants, named by the definition's `metadata.name` when a plan exists. Scorer and experiment-controller runs export a root named by `heniochos.operation.name`. Every span that the pinned conventions allow to carry it gets `gen_ai.conversation.id` = the R2 conversation id. · fixture-verified · C1 · F2, F4
- REQ-OBS-103 — Each model step exports one inference span covering all its attempts, with `gen_ai.operation.name` from the dialect (`chat`, `generate_content`, `text_completion`). Failed attempts and scheduled retries are span events, and a call that succeeds after a retry keeps its status unset. · fixture-verified · C1 · F2
- REQ-OBS-104 — Usage attributes are taken from K4's `UsageRecord` at the pinned semantics: input inclusive of cache reads and writes, reasoning inside output. An `unknown` count is omitted, never exported as 0, and provenance goes in `heniochos.usage.*`. Cost is exported only as `heniochos.cost.usd`, `.basis` and `.state`, and under a `gen_ai.*` key only as a declared destination alias. · fixture-verified · C1 · F6
- REQ-OBS-105 — `gen_ai.response.finish_reasons` follows the mapping table in §3.5 row 10 from K4's `StopReason@1`. The exact value is always exported as `heniochos.model.stop`, and the provider's raw value as `heniochos.model.raw_stop`. · fixture-verified · C1 · F6
- REQ-OBS-106 — Each tool effect exports one `execute_tool` span:
  - `gen_ai.tool.name` is the model-facing surface name, and `gen_ai.tool.call.id` is set only when the provider supplied one;
  - `gen_ai.tool.type` comes from K3's `ObservabilitySpec`, and the canonical tool id goes in `heniochos.tool.id`;
  - `process.exit.code` is exported for command tools;
  - MCP calls carry `mcp.method.name`, `mcp.protocol.version` and `mcp.session.id` on the same span, with no second span.
  · fixture-verified · C1 · F2, F17
- REQ-OBS-107 — An `execute_tool` span runs from `effects.effect.intended` to `.settled`, with one span event per dispatch attempt. An `accepted` handle is an event. An `input_required` wait is a child span. An `unknown` settle leaves the status unset and sets `heniochos.effect.outcome`=`unknown`. A later `resolved` is a zero-duration child span. · fixture-verified · C1 · F11
- REQ-OBS-108 — Authority decisions export as span events on the effect's span. An approval wait (`ask`) exports as a child span `approval` from request to resolution, with the decision and decider. · fixture-verified · C1 · F2
- REQ-OBS-109 — A child run's root span is a child of the spawning `execute_tool` span when the spawn carries `scope.effect`, otherwise of the parent's turn span, in the same trace. A code-mode subcall's inference span is a child of its `exec_code` effect's span. · fixture-verified · C1 · F9
- REQ-OBS-110 — Turns (by default, switchable), compactions and approval waits export as spans without `gen_ai.operation.name`, carrying `heniochos.operation.name`. A compaction span contains its summariser's inference span, and later inference spans carry `gen_ai.conversation.compacted`=`true`. A model call with purpose `plan` is wrapped in a `plan` span. · fixture-verified · C1 · F2, F8
- REQ-OBS-111 — Cross-run `causes`, rollovers and forks export as span links with `heniochos.link.kind` and `heniochos.link.target`. Trial roots carry `heniochos.correlate.experiment`, `.cell`, `.trial` and `.case`. · fixture-verified · C1 · F9
- REQ-OBS-112 — Hosted runs mark every span with `heniochos.mediation`. Egress-mediated model calls export as inference spans, and reported effects as `execute_tool` spans. Durable reported foreign events are capped span events with no payload, and ephemeral deltas are never exported. · engineered · C1 · F2 (with H1 §3.5)
- REQ-OBS-113 — Span status follows the core recording-errors rules:
  - unset on success, on a handled retry, and on a cancelled run;
  - error, with a low-cardinality `error.type` and an empty status description, for runs that end `failed`, `refused` or `budget_exhausted`, for final model failures, and for `tool_error`, `denied`, `timeout` and `refused` tool outcomes.
  · fixture-verified · C1 · F9
- REQ-OBS-114 — Each `evals.score.recorded` exports as `gen_ai.evaluation.result` with the pinned attribute names and `heniochos.evaluation.scorer.id`, `.version`, `.outcome` and `.scale`, parented to the evaluated span by deterministic ids. It is sent as a log event to destinations that accept logs, and as a span event on the evaluated span when the score commits within the settle window before that span is exported. · fixture-verified · C1 · F5, F12
- REQ-OBS-115 — Every export batch has a loss report: dropped fields by kind and reason, redaction counts, erased reads, and the requirement gaps per span type. A content-bearing batch's report is stored as a structural artifact referenced by its export record. · fixture-verified · C1 · F10
- REQ-OBS-116 — The mapping conformance fixture checks that every emitted span type carries its required attributes at the pinned schema URL, and reports conditional and recommended gaps. · fixture-verified · C1 · F10
- REQ-OBS-117 — `_<owner>.*` kinds export as `heniochos.extension` span events on the enclosing span, with `heniochos.event.kind` and no body. · fixture-verified · C1 · F9
- REQ-OBS-118 — From C0 the ledger records the fields the mapping needs:
  - non-content request parameters, first-chunk timing, and endpoint host and port on `model.call.*`;
  - K3's `otelType` per tool;
  - `scope.effect` on code-mode subcall steps and on tool-initiated spawns.
  Runs recorded at C0 are then exportable at full fidelity when export ships at C1. · engineered · C0 · F10

**Governance and delivery**
- REQ-OBS-120 — Exports run under versioned export profiles (`metadata` by default, `metadata+structural`, `refs`, `inline`) whose digest is recorded with each batch. No profile exports reasoning continuation data, credentials, ephemeral deltas, or provider error bodies and foreign payloads outside `inline`. · fixture-verified · C1 · F3, F7
- REQ-OBS-121 — The projector applies the profile's redactors to every content value before it becomes an attribute or event attribute, after capture-time redaction and before truncation, and records each replacement in the loss report without the original. Credential patterns ship with the first exporter; PII detectors are C1 with R2's seam. · fixture-verified · C1 · F15
- REQ-OBS-122 — Span names, status descriptions, `error.type` values and every metadata attribute are free of captured content. Span names are an operation plus a model, tool, agent, strategy or ordinal identifier. · fixture-verified · C1 · F15
- REQ-OBS-123 — Export sampling:
  - the ledger is never sampled;
  - the decision is made per root trace, deterministically on the trace id, at a configured rate;
  - override rules always export failed, refused, budget-exhausted, non-subject-cause, scored and correlated runs;
  - the decision is recorded in the export cursor, and child runs follow their root.
  · fixture-verified · C1 · F3
- REQ-OBS-124 — Profile `refs` exports each content attribute as `heniochos.content.<attribute>.ref` = the content's keyed digest, resolvable only through a Heniochos reader under the reader's authority. · fixture-verified · C1 · F3, F13
- REQ-OBS-125 — Every acknowledged `refs` or `inline` batch appends a system-stream `trace.export.recorded` event: destination, profile digest, mapping version, schema URL, trace ids, run head hashes, source erasure scopes, counts and the principal decision. That event is the export scope's provenance entry. · fixture-verified · C1 · F13
- REQ-OBS-126 — Erasure fan-out:
  - `erase(scope)` calls each recorded `inline` destination's delete-by-trace-id and records `deleted`, `unsupported` or `failed`, with known residuals, in `ledger.erasure.applied`;
  - failures are retried by maintenance;
  - `inline` to a destination without delete requires the principal decision to acknowledge residual copies.
  · fixture-verified · C1 · F13, F14
- REQ-OBS-127 — Each destination has a capability record, checked against a live container by the conformance kit. It covers protocols, logs, events and links, GenAI interpretation, re-export semantics, delete by trace and its residuals, retention, aliases and limits. Vendor aliases such as `gen_ai.usage.cost` are marked non-standard. · fixture-verified · C1 · F8, F11, F12, F13, F14
- REQ-OBS-128 — Retention of exported data is recorded from the destination's configuration and never claimed by Heniochos. Ledger retention deletes exported copies only when retention fan-out is enabled. · engineered · C1 · F13
- REQ-OBS-129 — Export is off until a destination is configured. A content-bearing profile is the principal action `content.export` (S3), recorded per destination and never configurable from a run. Destination credentials are S4 handles, and exporter logs never contain headers or credential values. · fixture-verified · C1 · F7
- REQ-OBS-130 — P-span emits each span once, when its closing event commits. The root is emitted at the terminal event, or at an idle hold with a later `run.closed` child. P-span declares `maxLagMs` 1,000 from closing commit to destination hand-off at C1; backend visibility is the destination's. · fixture-verified · C1 · F10
- REQ-OBS-131 — Delivery is at least once, with the same ids. The cursor advances only after the destination acknowledges. Exported spans are never updated: corrections are new child spans, or a delete and re-export where the destination supports it. · fixture-verified · C1 · F11
- REQ-OBS-132 — With a destination configured and the trace sampled, the kernel, K3's MCP client and K4's adapters inject a W3C `traceparent` computed from the deterministic ids: into MCP `params._meta`, and into HTTP requests only for endpoints the operator marks as owned. Nothing about propagation is recorded. · fixture-verified · C1 · F16, F17
- REQ-OBS-133 — Export never blocks a run. Projection and delivery are asynchronous, and an unreachable destination parks batches with their cursors. · fixture-verified · C1 · F10

**Versioning**
- REQ-OBS-140 — The mapping is a versioned table (`heniochos/otel-genai@N`) keyed by the semconv schema URL it targets, stamped as the instrumentation scope's `schema_url`, re-checked per CONVENTIONS §10 at X5 and O1. No development-status name enters the ledger schema. · engineered · C1 · F1
- REQ-OBS-141 — The `heniochos.*` attribute registry documents every exported Heniochos attribute (type, stability, content class). Heniochos defines no `gen_ai.*` keys of its own; compat aliases (renames) and vendor aliases come only from destination profiles. · engineered · C1 · F1, F5, F8

**Packaging and standalone use**
- REQ-OBS-145 — The projection runs over any `LedgerReader` without the kernel, and its records export through any OTel `SpanExporter` (standalone adoption, §3.4). · fixture-verified · C1 · F9
- REQ-OBS-146 — The projection package depends on no OpenTelemetry package. The exporter adapter depends on the OTel API, SDK and exporter packages pinned behind the 7-day floor. · engineered · C1 · F19

**Acceptance legs**
- REQ-OBS-150 — The C1 conformance kit exports the fixture run to two OTLP backends and asserts a nested agent → tool → model trace, exact parent ids, required attributes, and the erasure fan-out at the delete-capable one. · fixture-verified · C1 · F9, F13
- REQ-OBS-151 — The C1 live leg exports a real run to a local backend and to a Langfuse destination and checks the observation types, session, usage, cost alias and deletion (OBS-T1-001). · live-executed · C1 · F14
- REQ-OBS-152 — The `trace` documentation publishes the mapping table with its schema URL, the `heniochos.*` registry, the destination records and the limits of erasure for exported copies. · public · C1 · F13

## Proposed register entries

CSV fragments for the coordinator to merge; the header rows match the register files. The A2-pinned repositories read here (PIN-057, PIN-071, PIN-089 and the four exporter pins) need no new source rows.

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-T1-001,docker.io/arizephoenix/phoenix@sha256:fa28e9cd96dd554a63ff9bf55ca40799d470ec75bdd7dd85a2dee97b9e8c704c,Arize Phoenix 20.22.0 container image (spike backend),Arize AI (Docker Hub),2026-10-23T01:26:51Z,arize-phoenix 20.22.0 (release arize-phoenix-v20.22.0 2026-10-15T07:02:33Z; arm64 manifest sha256:673600b0549773dad00fa1bea281ee9a71ba5e77063bcb5be13d8a2ba1528cfc),version-pin,"Source-available (ELv2 per landscape §L11); run locally with in-container SQLite; pulled and removed by T1"
SRC-T1-002,pypi:arize-phoenix@20.22.0 (phoenix/trace/otel.py; phoenix/trace/gen_ai/conversion.py; copied from the SRC-T1-001 image),Phoenix OTLP span decode and gen_ai-to-OpenInference conversion,Arize AI,2026-10-23T01:38:27Z,"arize-phoenix 20.22.0 in image sha256:fa28e9cd96dd…; conversion.py sha256 9de1ed0d0ef42c04f4e14ea778e4da31fcc19b322a914a57f93a1a0e64e93832; otel.py sha256 29785361d5f9393927c7b223792f74a3b1d257c0c20c0eea3881566b2699a4bf",inspected-code,"Two files read; bundled opentelemetry-semantic-conventions 0.66b0 and openinference-semantic-conventions 0.1.41; copies outside the repo under ~/heniochos-audits/_tools/T1/phoenix-src/"
SRC-T1-003,http://127.0.0.1:6006/openapi.json (served by SRC-T1-001),Arize-Phoenix REST API description,Arize AI,2026-10-23T01:36:58Z,Phoenix 20.22.0 as served,official-docs,"Read for span query, trace delete, retention and the absence of a logs endpoint; POST /v1/logs probed (405)"
SRC-T1-004,docker.io/jaegertracing/jaeger@sha256:836b967b5abcf1f7758066aa6b348619267a2f1459f72d472840570f9bd88a17,Jaeger 2.22.0 container image (second spike backend),Jaeger project (CNCF),2026-10-23T01:47:54Z,jaeger 2.22.0 (image created 2026-10-06T14:49:07Z),version-pin,"Image pre-existed on the host (not pulled by T1); in-memory storage; query API only"
SRC-T1-005,npm:@opentelemetry/sdk-trace@2.12.0 and 11 related packages (spikes/T1-otel-export/package-lock.json sha256 f05e8d7573368ce9eef007817f77c86f87d234f9c973b19f26c47eddb6e86e97),OpenTelemetry JS SDK trace and OTLP protobuf exporters,OpenTelemetry (npm),2026-10-23T01:34:38Z,"sdk-trace 2.12.0 (1fb0b9bd64e547df9561f3a229d7a93f245eeccd); exporter-trace-otlp-proto 0.223.0 (d1abf16dd5ee681b98d14e4133354f6ed56ecba8); exporter-logs-otlp-proto 0.223.0 (0f04fc2a7683304c7b11278ed13d66838e7a6217); otlp-transformer 0.223.0 (2320f3d75efd8370b0fbead3db514792d6bd7852); api 1.9.1 (c1b0346de336ba55af2d5a7970882037baedec05); resources 2.12.0 (3a0fceb16c44d4d024f25f3f76eb773a7df67847)",version-pin,"Installed with npm install --before=2026-10-16T00:00:00Z; full list with digests in the T1 spike sheet §2; library code not audited"
SRC-T1-006,gh api repos/open-telemetry/semantic-conventions-genai/commits/9ffc7e00c639 and node docs/planning/tools/delta-check.mjs --standards,semantic-conventions-genai commits after the A2 pin; standards delta,GitHub / OpenTelemetry,2026-10-23T01:31:36Z,"AHEAD 2 of 547934afa90a (9ffc7e00c639 #602 token-metrics notes; 8538971bd11d #614 dependency bump); no tags or releases",official-docs,"Forge metadata and one commit patch read; delta-check output kept in the T1 WIP path"
SRC-T1-007,gh api repos/Arize-ai/phoenix/releases and https://hub.docker.com/v2/repositories/arizephoenix/phoenix/tags,Arize Phoenix release and image tag dates (release-age floor),GitHub / Docker Hub,2026-10-23T01:26:32Z,"20.22.0 newest past the 7-day floor (20.23.0 published 2026-10-16T03:16:52Z, inside the floor)",official-docs,Forge metadata only
SRC-T1-008,https://hub.docker.com/v2/namespaces/langfuse/repositories/langfuse/tags and …/langfuse-worker/tags,Langfuse image tags and dates (release-age floor for a live leg),Docker Hub,2026-10-23T01:49:30Z,"4.59.0 (2026-10-14) newest past the floor; 4.61.0-4.68.0 inside it",official-docs,"Forge metadata only; used to record why the Langfuse leg was not run"
SRC-T1-009,npm view @opentelemetry/exporter-trace-otlp-proto and @opentelemetry/resources (registry metadata),OpenTelemetry JS 3.0.0 / 0.300.0 release dates,npm,2026-10-23T01:33:00Z,"exporter-trace-otlp-proto 0.300.0 published 2026-10-20T18:35:50Z; resources 3.0.0 2026-10-20T18:23:21Z",official-docs,"Release metadata only; the 3.x change log was not read"
```

**findings.csv** (new rows FND-T1-001 … 019, then superseding rows for the seven routed findings resolved here)
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-T1-001,T1,major,"OTel GenAI semconv at the pin 547934afa90a has no release, is entirely development-status (schema URL gen-ai-dev/1.42.0-dev) and carries seven unreleased breaking changes; the repo moved two commits since, neither touching spans",open,F1 (manifest; changelog.d fragments; delta-check at T1 start),"REQ-OBS-140, REQ-OBS-141; X5 and O1 re-checks (OBS-A2-003)",docs/design/T1_otel_mapping.md#f1
FND-T1-002,T1,major,"The pinned conventions define every operation Heniochos's agent, model and tool kinds need (invoke_agent client and internal, inference, execute_tool with command and skill refinements, invoke_workflow, plan); turns, compaction, approvals and measurement runs have no operation and export as heniochos spans",open,F2; mapping table §3.5,"U1 (contracts); L7 (mapping fixture); T2 (viewer link-out)",docs/design/T1_otel_mapping.md#35-the-mapping-table-ledger-kinds--otel-genai-at-the-pin
FND-T1-003,T1,major,"Content capture is opt-in at the pin; the upload hook runs regardless of sampling; references to externally stored content are a TODO, so Heniochos exports keyed content digests (refs profile) and no content by default",open,F3,"REQ-OBS-120, REQ-OBS-123, REQ-OBS-124",docs/design/T1_otel_mapping.md#f3
FND-T1-004,T1,minor,"gen_ai.conversation.id must be a real conversation identifier (no fallback UUID or trace id); the R2 conversation id qualifies and becomes the backends' session id",open,F4,REQ-OBS-102,docs/design/T1_otel_mapping.md#f4
FND-T1-005,T1,minor,"gen_ai.evaluation.result with name, score value, label and explanation is present at the pin as an event parented to the evaluated span; pydantic-evals emits the same names as a LogRecord; no scorer identity or scale attributes exist",open,F5 (satisfies OBS-E1-003),"REQ-OBS-114; E1 REQ-EVAL-107 adopted at the pin",docs/design/T1_otel_mapping.md#f5
FND-T1-006,T1,major,"Usage maps onto the pinned attributes (input inclusive of cache; reasoning in output); there is no cost attribute, and consumers disagree (Langfuse reads gen_ai.usage.cost, pydantic-ai operation.cost, Codex a log event); Heniochos exports heniochos.cost.* with vendor aliases per destination",open,F6 (answers K4 open question 8),"REQ-OBS-104, REQ-OBS-105, REQ-OBS-127",docs/design/T1_otel_mapping.md#f6
FND-T1-007,T1,minor,"Three of four exporters read (vercel/ai, Mastra, pydantic-ai) record prompts and tool data by default; Codex redacts the prompt and exports nothing until configured; Heniochos exports are off until configured and carry no content by default",open,F7,"REQ-OBS-120, REQ-OBS-129; H3 (participant telemetry)",docs/design/T1_otel_mapping.md#f7
FND-T1-008,T1,minor,"Phoenix 20.22.0 converts gen_ai.* to OpenInference at ingestion (invoke_agent AGENT, chat LLM, execute_tool TOOL; workflow, plan and Heniochos spans UNKNOWN) and reads the pre-rename gen_ai.usage.cache_creation.input_tokens",open,F8 (package code in the image; spike §6.1 and §6.4),"REQ-OBS-127 (Phoenix destination record), REQ-OBS-141 (compat alias)",docs/design/T1_otel_mapping.md#f8
FND-T1-009,T1,major,"An R2-shaped run projects to OTel GenAI spans that export unchanged to Phoenix and Jaeger with exact parent ids and no attribute loss, nesting agent -> tool -> model (code-mode subcall) and agent -> tool -> agent -> model (subagent via task tool): unit acceptance met",open,F9 (measured-spike),"REQ-OBS-145, REQ-OBS-150; X3 (thesis T1)",docs/design/T1_artifacts/spike-otel-export.md
FND-T1-010,T1,major,"OBS-R1-002 readout: projection about 0.4 ms per 100 events; visible in Phoenix about 155 ms per run and 110 ms per span; no required GenAI attribute lacks a ledger source; eight recommended inference attributes need K4 fields (request params, first-chunk timing, endpoint host and port) that must be recorded from C0",open,F10 (N = 7 per profile; 105 per-span),"REQ-OBS-118, REQ-OBS-130; U1 and T3 (open question 1); L7 (OBS-T1-003)",docs/design/T1_artifacts/spike-otel-export.md
FND-T1-011,T1,minor,"Re-exporting the same span ids: Phoenix keeps the first write, Jaeger stores duplicates; exported spans are immutable, so corrections are child spans or delete and re-export",open,F11 (measured-spike),"REQ-OBS-107, REQ-OBS-131",docs/design/T1_artifacts/spike-otel-export.md
FND-T1-012,T1,minor,"Phoenix 20.22.0 has no OTLP logs endpoint (405), so gen_ai.evaluation.result as a log event is lost there while the same result as a span event arrives; score export needs both paths by destination capability",open,F12 (measured-spike),"REQ-OBS-114; E3 and E5 (settle window, open question 3)",docs/design/T1_artifacts/spike-otel-export.md
FND-T1-013,T1,major,"Crypto-erasure empties every re-projection (33 erased reads) and every exported reference; exported plaintext is erased only by a fan-out the destination supports (Phoenix delete by trace id: 204, 0 spans left; Jaeger: no delete); content-bearing exports are recorded per scope with residual copies",open,F13 (measured-spike; NIST pre-condition via R2 F13),"REQ-OBS-125, REQ-OBS-126, REQ-OBS-128; L6 (open question 5); X1 (open question 10)",docs/design/T1_artifacts/spike-otel-export.md
FND-T1-014,T1,minor,"Langfuse at 6343bd819089 (code, not run): OTLP/HTTP protobuf or JSON, 512 MiB default body limit, operation-name mapping to GENERATION/AGENT/TOOL, session from gen_ai.conversation.id, agent-span usage skipped, cost from gen_ai.usage.cost, masking enterprise-only, no evaluation mapping, raw OTLP batches outside the deletion log, compose telemetry on by default",open,F14 (inspected-code; nine citations re-read),"REQ-OBS-127 (Langfuse destination record); L7 (OBS-T1-001)",docs/design/T1_otel_mapping.md#f14
FND-T1-015,T1,minor,"Redaction must run in the projector: backend masking is per exporter or enterprise-only; the projector rule kept a planted marker out of every stored attribute in 9 content-bearing exports",open,F15,"REQ-OBS-121, REQ-OBS-122; L7 (OBS-T1-002)",docs/design/T1_otel_mapping.md#f15
FND-T1-016,T1,major,"Deterministic trace and span ids derived from (root run id) and (run id, seq, role) make late score events, idempotent retries, delete-by-trace and pre-dispatch traceparent work without storing OTel ids",open,F16 (derivation; measured parents and deletes),"REQ-OBS-101, REQ-OBS-132; K3 and K4 adapters via U1",docs/design/T1_otel_mapping.md#f16
FND-T1-017,T1,minor,"The pinned MCP conventions propagate traceparent in params._meta (unprefixed) and fold MCP attributes into an existing execute_tool span",open,F17,"REQ-OBS-106, REQ-OBS-132; H2 (MCP server exposure)",docs/design/T1_otel_mapping.md#f17
FND-T1-018,T1,major,"Q-9 verdict: supported; own ledger and local viewer, OTel GenAI export as a first-class, derived, schema-URL-versioned and profile-governed projection with per-destination capability records",open,F18 (derivation over F1-F17),"X3 (records the verdict); O5 (confirms Q-9); OL-089",docs/design/T1_otel_mapping.md#f18
FND-T1-019,T1,info,"OTel JS published 3.0.0 / 0.300.0 on 2026-10-20 (inside the 7-day floor) and deprecated sdk-trace-base for sdk-trace; the export adapter must pin its major deliberately",open,F19 (local-measurement),"U1, L3 (open question 6)",docs/design/T1_otel_mapping.md#f19
FND-A2-004,A2,minor,OTel GenAI semantic conventions have no release and are development-status,accept,"T1 F1: the mapping is a versioned table keyed by the semconv schema URL, stamped on the scope; compat aliases cover renames; re-check at X5 and O1 (OBS-A2-003 re-owned to X5)","docs/design/T1_otel_mapping.md §3.5, REQ-OBS-140, REQ-OBS-141",docs/design/T1_otel_mapping.md#f1
FND-R1-010,R1,info,Langfuse ingestion body limit differs between code (4.5 MB on /api/public/ingestion) and Cloud docs (5 MB per request),accept,"T1 F14: the 4.5 MB limit is the legacy ingestion endpoint; the OTLP endpoint /api/public/otel/v1/traces defaults to 512 MiB (LANGFUSE_OTEL_INGESTION_MAX_BODY_BYTES); Heniochos OTLP batches are about 20-26 KB per conversation","docs/design/T1_otel_mapping.md §5.6 (Langfuse destination record)",docs/design/T1_otel_mapping.md#f14
FND-E1-008,E1,minor,pydantic-evals already emits scores as OTel gen_ai.evaluation.result events parented to the evaluated span; T1 should adopt the mapping after confirming the semconv revision,accept,"T1 F5: the event and its four attributes are present at the pin; adopted with heniochos.evaluation.* for scorer identity and two delivery paths by destination (F12)","REQ-OBS-114; REQ-EVAL-107 adopted at the pin; OBS-E1-003 satisfied",docs/design/T1_otel_mapping.md#f5
FND-K4-018,K4,info,"OTel GenAI at pin 547934afa90a defines input tokens inclusive of cache reads and writes and reasoning as a subset of output, and has no cost attribute",accept,"T1 F6: usage maps from UsageRecord at the pinned semantics; cost exports as heniochos.cost.usd/.basis/.state with vendor aliases per destination; StopReason mapping table (answers K4 open question 8)","REQ-OBS-104, REQ-OBS-105; REQ-KRN-305 confirmed",docs/design/T1_otel_mapping.md#f6
FND-R2-019,R2,info,"Trace-side redaction happens before data leaves the application and per exporter (Langfuse masking); Heniochos exports default to no captured content and carry loss reports",accept,"T1 F15 and §5.1-§5.2: profiles with no content by default, redaction in the projector before any attribute, loss report per batch (measured: marker never reached the backend)","REQ-OBS-115, REQ-OBS-120, REQ-OBS-121, REQ-OBS-122",docs/design/T1_otel_mapping.md#f15
FND-K3-022,K3,info,"The pinned OTel GenAI conventions define tool span attributes (name, call id, description, type, arguments, result, definitions) at development stability; tool definitions carry what T1 needs",accept,"T1 §3.5 row 16: execute_tool uses the surface name, the provider call id iff supplied, ObservabilitySpec.otelType and the capture policy through profiles; arguments and results only under inline","REQ-OBS-106; REQ-KRN-407 confirmed",docs/design/T1_otel_mapping.md#35-the-mapping-table-ledger-kinds--otel-genai-at-the-pin
FND-R1-003,R1,major,"A single ledger needs a declared durability class (durable or ephemeral) and retention class per event kind; journals expire after run close while audit and eval records must persist, and harnesses already drop deltas and approvals as transient",accept,"R2 (registry durability and retention, accepted) and R3 (accepted) closed their parts; T1 §3.5 row 12 never exports ephemeral kinds and §5.5 records exported-data retention as the destination's","R2 REQ-RUN-211; REQ-OBS-128",docs/design/T1_otel_mapping.md#55-export-records-retention-and-erasure-of-exported-content-ol-125-under-q-48
```

**observation-obligations.csv** (three new rows, then superseding rows for the three obligations T1 owned)
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-T1-001,"Does the T1 fixture projection export cleanly into a self-hosted Langfuse at or after the code read at 6343bd819089 (observation types AGENT/TOOL/GENERATION, session from gen_ai.conversation.id, usage, cost through the gen_ai.usage.cost alias), and does DELETE /api/public/traces remove the ClickHouse rows while raw OTLP batch files remain unless the blob-storage file log is enabled?",L7,"L7 conformance kit (C1), once a Langfuse image at or after the read code is past the 7-day floor and the host has at least 8 GiB of headroom","measured-spike sheet: fixture exported N >= 5 times, read back through the Langfuse public API, then deleted, with the S3 bucket listed before and after",REQ-OBS-151; AC-T1-6; the Langfuse destination record (REQ-OBS-127),L7 note,open
OBS-T1-002,"What precision and recall do the credential-pattern redactor and the C1 PII detectors achieve on captured content (prompts, tool outputs, command lines), at capture and at export?",L7,C1 build round with the redactor seam,"local-measurement on a labelled synthetic corpus, per detector, with false-positive and false-negative counts and the rule set's digest",REQ-OBS-121 (PII part); R2 REQ-RUN-226 (C1 part),L7 note,open
OBS-T1-003,"On a live C1 run, what is the P-span hand-off lag from a closing event's commit to destination acknowledgement (p50, p99), including the projector's wake-up through SQLite in-process callbacks and Postgres NOTIFY, and does it meet maxLagMs 1,000?",L7,AC-T1-6 live leg,"measured-spike or CI sheet, N >= 5 runs per store tier, commit-to-ack latency per span",REQ-OBS-130,L7 note,open
OBS-A2-003,"Has semantic-conventions-genai cut a release or changed stability? (superseding row: T1-start readout; re-owned to X5 for the X5 and O1 re-checks)",X5,"X5 (after wave 3), then O1 immediately before drafting","delta-check.mjs --standards output plus a manifest citation at the pin or at a newer release tag",Freezing OTel attribute names in exports (REQ-OBS-140),"T1 readout 2026-10-23T01:31:36Z: AHEAD 2 of 547934afa90a, no tags or releases, manifest stability development (T1 F1); X5 note",open
OBS-R1-002,"What lag and field loss does the ledger to OTel GenAI span projection show, and does any required GenAI attribute lack a ledger source? (superseding row: satisfied by T1 F10)",T1,T1,"projection from a fixture run with a declared drop list; lag measured over N >= 5 runs",X3 thesis T1 verdict; REQ-RUN-109 and REQ-RUN-110,"docs/design/T1_otel_mapping.md F10 and docs/design/T1_artifacts/spike-otel-export.md §6.9, §7: projection 0.38 ms median per 100 events (1.23 ms with content); visible in Phoenix 155 ms median per run (N = 7 per profile) and 110 ms per span (N = 105); declared drop list per kind and field; no required attribute missing; recommended request params, time-to-first-chunk and server address lack K4 sources (REQ-OBS-118)",satisfied
OBS-E1-003,"Is gen_ai.evaluation.result, with gen_ai.evaluation.name, score.value, score.label and explanation, present at the OTel GenAI semconv revision pinned in standards-pins.csv? (superseding row: satisfied by T1 F5)",T1,T1 start,"Semconv registry read at the pinned revision; compare with pydantic_evals/_otel_emit.py#L37-L54",REQ-EVAL-107,"docs/design/T1_otel_mapping.md F5: present at 547934afa90a (events.yaml L16-L41, registry.yaml L1013-L1037); pydantic-evals uses the same four names plus three non-standard extensions",satisfied
```

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
T1,elapsed_minutes,44,,actual,"T1 worker wall clock from brief read 2026-10-23T01:25:30Z to final checks 2026-10-23T02:09:26Z per docs/planning/work/T1/progress.md: semconv and register reads 01:25-01:34Z, two read-only subagents 01:29-01:33Z (Langfuse; four exporters), Phoenix pull and spike 01:26-01:47Z, Jaeger leg 01:47-01:48Z, sheet and note to the end",2026-10-23T02:09:26Z
T1,inference_usd,,USD,not-measured,"T1 worker session and two read-only subagents; host model inference not metered; blank is unknown, never zero; no paid API calls",2026-10-23T02:09:26Z
T1,other_usd,0,USD,actual,"T1 spike otel-export: local Docker only (Phoenix 20.22.0 pulled and removed; pre-existing Jaeger 2.22.0); npm packages; no paid calls or services; cost 0 local",2026-10-23T01:48:34Z
```
