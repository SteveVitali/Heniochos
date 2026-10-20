# P1 — Licence-boundary map: Mastra and VoltAgent

Deliverable of unit P1 (dispatch agent id 4fa53d46). Written 2026-10-20T21:52:02Z. Pins: mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f, VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70. Citations use the CONVENTIONS §8.2 form. The note's F1 and F20 carry the finding records. This file is the map. Recovery worker re-verification, 2026-10-20T22:04:57Z–22:05:09Z: the citations in §1, §2 rows for `_internals/auth`, `core/auth`, `playground-ui` and the core manifest, and §3 `packages/connect` were re-read at the pin. The `editor/src/ee/index.ts` exports were re-read. The `agent-builder/ee` and `playground/src/ee` rows were re-checked by directory listing. §4 was corrected by measurements M10.

This is a reading of the licence texts at the pin, not legal advice. L3 owns the program's licence allowlist and any legal interpretation.

## 1. Mastra: the rule

- **Rule (docs at pin).** Everything under *any directory named `ee/`* is under the Mastra Enterprise Edition License. Third-party components keep their own licences. Everything else is Apache-2.0 (mastra-ai/mastra@bb9afad45846:LICENSE.md#L1-L16). The website licence page repeats this (https://mastra.ai/docs/license, fetched 2026-10-20T21:46:49Z).
- **EE terms.** Version 2.0, effective 2026-09-22. Source-available, "not open source". Reading, building, modifying and testing are allowed. Production Use and redistribution are not (mastra-ai/mastra@bb9afad45846:ee/LICENSE#L1-L7).
- **Runtime gate.** EE features switch on in any process whose `NODE_ENV` is not `production`/`prod`, or with `MASTRA_DEV`. A licence key is needed only in production (mastra-ai/mastra@bb9afad45846:packages/_internals/auth/src/ee/license.ts#L498-L508). The gate is technical. The licence's own "Production Use" definition (not read beyond L1-L13) governs.

## 2. Mastra: where the boundary falls (7 `ee/` directories, 171 files; measurements M1)

| Path | Shipped as | What it holds (as read) | Heniochos relevance |
|---|---|---|---|
| `ee/` (root) | not shipped | `LICENSE` only | licence text |
| `packages/_internals/auth/src/ee/` | bundled into `@mastra/core/auth/ee` | licence validation, capabilities, FGA checks (`checkFGA`, `requireFGA`, FGA resource ids for agents, workflows, tools and MCP tools) (mastra-ai/mastra@bb9afad45846:packages/_internals/auth/src/ee/index.ts#L11-L45) | Authority plane: fine-grained authorization is EE in Mastra |
| `packages/core/src/auth/ee/` | `@mastra/core/auth/ee` subpath export | re-export of the internal auth EE plus telemetry (mastra-ai/mastra@bb9afad45846:packages/core/src/auth/ee/index.ts#L1-L3) | same |
| `packages/core/src/agent-builder/ee/` | `@mastra/core/agent-builder/ee` subpath export | allowlist, picker, policy and candidate normalisation for the agent builder (file listing) | visual builder (Q-13: later) |
| `packages/editor/src/ee/` | `@mastra/editor` `./ee` export | `EditorAgentBuilder`, `createBuilderAgent`, `EditorWorkflowBuilder`, `createWorkflowBuilderAgent` (mastra-ai/mastra@bb9afad45846:packages/editor/src/ee/index.ts#L1-L3) | builder UX |
| `packages/playground-ui/src/ee/` | `@mastra/playground-ui` (Studio) | "signals" and "topics": a trace-intelligence UI calling `/api/learning/entities…` (mastra-ai/mastra@bb9afad45846:packages/playground-ui/src/ee/index.ts#L1-L2; mastra-ai/mastra@bb9afad45846:packages/playground-ui/src/ee/signals/entity-learning-api.ts#L18-L28) | Measurement plane: Mastra's trace→learning UI is EE |
| `packages/playground/src/ee/` | Studio app (`@internal/playground`) | `signals` | same |

**Cross-package effect.** `@mastra/core` declares `"license": "Apache-2.0"` (mastra-ai/mastra@bb9afad45846:packages/core/package.json#L4), yet exports the EE subpaths `./auth/ee` and `./agent-builder/ee` (mastra-ai/mastra@bb9afad45846:packages/core/package.json#L104-L118). One npm tarball therefore carries both licences. The package manifest alone does not reveal the boundary; path inspection does.

## 3. Mastra: other non-Apache material inside Apache-declared packages

| Path | Licence | Evidence | Note |
|---|---|---|---|
| `packages/connect/src/providers/` (generated provider actions) | Elastic License 2.0 (adapted from NangoHQ/integration-templates) | mastra-ai/mastra@bb9afad45846:packages/connect/NOTICE.md#L1-L7; `LICENSE-ELv2.txt` ships in the tarball's `files` list | `@mastra/connect` declares Apache-2.0 (mastra-ai/mastra@bb9afad45846:packages/connect/package.json#L49). ELv2 is not OSI-approved, so the spec copies nothing from here |
| `packages/fastembed/LICENSE-fastembed` | not read | file present (find listing) | third-party licence file; L3 |
| `templates/*/LICENSE` (5 templates) | not read | file present (find listing) | templates are out of scope |

## 4. Mastra: Apache-2.0 surfaces Heniochos may read and learn from (copying still needs L3's rules)

Everything audited in the note sits outside `ee/` and outside `packages/connect/src/providers/`: `packages/core/src/{loop,agent,workflows,storage,evals,datasets,processors,tools,workspace,observability}`, `packages/memory`, `packages/mcp`, `observability/*`, `workflows/inngest`, `agent-sdks/*` and `mastracode/*`. Most of their manifests declare Apache-2.0 (measurements M2). Correction by the recovery worker (2026-10-20T22:08Z, measurements M10): 12 publishable packages have no `license` field at all. They are `packages/editor` (which contains `ee/`), `workflows/inngest`, three `pubsub/*` packages and seven `stores/*` packages. Outside `ee/` they fall under the root `LICENSE.md` Apache-2.0 rule, but the manifest does not say so.

## 5. VoltAgent

- **Root licence.** MIT, "Copyright (c) 2025 VoltAgent Inc." (VoltAgent/voltagent@72a46c76b450:LICENCE#L1-L3). 29 of 30 package manifests declare MIT. The 30th, `packages/e2e`, is private (measurements M7). No `ee/` or source-available directory was found.
- **VoltOps.** VoltOps Console is the "platform side", described as `Cloud` and `Self-Hosted` (VoltAgent/voltagent@72a46c76b450:README.md#L38-L42, docs at pin). No public repository for it was found. Its licence and self-hosting terms are **INACCESSIBLE** at this pin and must be treated as proprietary. The MIT framework talks to it over OTLP/HTTP and a client API (note F27, F28).

## 6. Dependency licence notes for L3 (not audited in depth)

- `@mastra/inngest` depends on `inngest` ^4.5.0 (mastra-ai/mastra@bb9afad45846:workflows/inngest/package.json#L49). npm declares `inngest` Apache-2.0; the forge reports GPL-3.0 for inngest/inngest-js (measurements M9).
- `@voltagent/resumable-streams` depends on `resumable-stream` ^2.2.10 and `redis` ^4.7.0 (VoltAgent/voltagent@72a46c76b450:packages/resumable-streams/package.json#L6-L11). npm declares `resumable-stream` ISC; the forge reports MIT (M9).

## 7. Consequences for Heniochos (proposed; see the note's REQ-POS-100 and REQ-POS-101)

1. No Heniochos artefact copies or derives from Mastra `ee/` paths or `packages/connect/src/providers/`. Interop is limited to Apache-2.0 surfaces and documented wire formats.
2. Heniochos (Q-11: Apache-2.0) should not adopt a directory-scoped dual licence inside shared npm packages. If any non-OSI component ever exists, it ships as a separately named package whose manifest states the licence.
