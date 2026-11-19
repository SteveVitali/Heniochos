# ADR-232: SD-133, the context assembler over the `AssemblyRecord`

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T66
- **Requirement ids:** REQ-KRN-500 to REQ-KRN-507, REQ-KRN-533, REQ-POS-204, REQ-POS-205, REQ-POS-324 (SD-133; consumers T67, T75, T76, T94)
- **Spec:** §9.1 and §9.6; K2 §3.1–§3.12 (K2-A; T1–T7, B1–B4, the prefix rule, the C0 layout default K2:410); the SR-11 record for REQ-POS-205 (manifest § Decomposition decisions)

## Context

T13 typed the `AssemblyRecord` and `AssemblySegment` (ADR-074), and T52 built the context part's events, epochs, handles and P-transcript (ADR-194 to ADR-196). T66 builds the assembler K2-A describes: four tiers, provenance on every segment, candidate cache boundaries, a prefix-stability rule with recorded epochs, append-only tool-set changes, and reuse of recorded chunks on resume. Every model-visible input has to be a ledger fact, so a request rebuilds from the ledger alone.

Four forces shaped it:
- `context` imports `contracts` only, so it cannot call `model`, `tools`, `instructions` or the ledger part. Their records arrive as data.
- `model.call.requested` is `model`'s kind (ADR-103), and revision 1 has no member for the record.
- The `AssemblyRecord` has no segment list, and a request's segments can number in the thousands (`MANIFEST_CHUNK_LIMIT` 4,096), far past one 65,536-byte store record.
- No `profiles` rule exists at C0 (gap MAP-HAR G-PROFILE), and no dialect value may be invented.

## Decision

- **Tiers** (`assemble`, packages/context/src/assemble.ts). There is one chunk per segment, in provider order.
  - **Stable** (T1): the recorded surface's tool declarations in the surface's order, the plan's system prompt, then framework text. Each chunk is the canonical JSON of its value with a plain `sha256` digest, so two runs of one plan render the same bytes.
  - **Context** (T2, REQ-KRN-533): each instruction file K5 delivered, in the set's order, in a block naming its path, scope, actions, digest, origin and trust. Then the skills index, metadata only (valid skills' name, location and description), and the host snapshot, which is K2's "runtime snapshot" renamed for the glossary. Each is captured content with a keyed digest. The placement is K2's adopted default: a second system block where the dialect caches system blocks hierarchically, and a leading user message otherwise, `unknown` included. The caller supplies that fact as `DialectLayout`, and no profile rule is read.
  - **History** (T4): each live P-transcript item's recorded bytes, with the item's own blob as the chunk. A tool result is never re-truncated at render, so its cap is the one applied before persistence. A pending placeholder edit refuses `edits_pending`: the caller commits `prepareHistory`'s edits first. `RenderedItem` gains `bytes` and `ref` for this.
  - **Volatile** (T6, T7): notices from injected pure `NoticeProvider`s, after the last history chunk, as one trailing user message. They are recorded only as request-body chunks, never as history events. No tier holds a time unless the `stepTime` knob (`CONTEXT_KNOBS`, default off) is on, and then only the step event's recorded `at`.
- **The record rides by reference.** `model.call.requested` revision 2 (`heniochos/model/call-requested@2`, in contracts 0.29.2) is revision 1 plus `assembly: StructuralRef`. It points to a stored structural artifact, `heniochos/context/assembly@1`, holding the `AssemblyRecord`, every segment in chunk order and any allowed-tools restriction. Usage and cost ride on `model.call.completed` the same way. The kind is X1r1's, owned by `model`: no kind is new, `kind-fields.json` states `versions: [1, 2]`, and the derived `maxBodyBytes` moves from 14,123 to 14,279. The type is exported from `./model`, where everything it reaches is already reachable, so the change is additive.
- **The request-body chunks are the assembler's chunks.** The composition records them through the content store's request-body manifest. `readRequest` reads them back with the stored assembly and checks each against its segment: the keyed digest for content, and the digest of the parsed value for a structural chunk. `requestParts` then rebuilds the provider-neutral request (`system`, `messages`, `tools`, `allowedTools`) byte for byte. The model part renders the dialect form from those parts.
- **Boundaries** (B1–B4). Each boundary is an exclusive chunk index at the end of the stable, context and history tiers. On a dialect with a bounded lookback of n positions, the lookback guard sits at the prior request's history end when more than n − 1 chunks were appended since, within one epoch. Only volatile chunks follow the history end.
- **Prefix stability and reuse.** `assemble` takes the lineage's last recorded request (`lastRequest`) as `prior`.
  - It keeps the prior's stable and context chunks by reference, unless that tier was refreshed (`refresh_prefix`) since. It re-renders them only to compare, and records `prefixReuse { from, chunks, renderMismatch }`.
  - Within one epoch, a request whose non-volatile chunks do not extend the prior's is refused `prefix_unstable`.
  - So the context tier is rendered once at run start. A skills-index change mid-run shows as a recorded mismatch and reaches the next run.
  - `checkPrefixStability` is the conformance check over a recorded run. It finds a changed prefix within an epoch, a new epoch with no compaction or edit opening it in between, a non-volatile chunk after the last boundary, and a tool chunk that is not its persisted blob.
- **Tool-set changes** (T5). Every recorded surface is an input. Where `DialectLayout.toolAppend` holds, each later surface's additions are history-tier structural chunks at that surface's position, and its removals become `allowedTools`, with every declaration kept. Otherwise, a surface after the bound one refuses `tool_change_unrecorded` until `toolSetChange` drafts the `refresh_prefix` edit (stable tier, reason `tool_set_change`, bound to the surface by its digest). The stable tier then re-renders that surface in the new epoch.
- **Refusal codes** (snake_case, `CONTEXT_REFUSALS`): `edits_pending`, `prefix_unstable`, `surface_unbound`, `tool_change_unrecorded` and `request_unreadable`. `feature_unavailable` also covers the views other than `full` (T67's) and a fork's reuse (C1).
- **SR-11 (design governs).** REQ-POS-205 asks for volatile runtime context as a logged message outside the cacheable prefix. Its clause "outside the cacheable prefix" is superseded by REQ-KRN-501 and REQ-KRN-502. Run-start facts (paths, the sandbox and network summary, the platform, secret names) render once in the context tier, inside the cached prefix and before B2. Per-request notices render after B3 and are logged through the request-body chunks.

## Consequences

- `contracts` 0.29.2 is additive, so every peer range stays `^0.29.0`. `context` 0.2.0 is breaking-sized (`RenderedItem`, `CONTEXT_REFUSALS`) and has no dependents.
- The composition (T94) binds the assembler: it passes the run's surfaces, plan text, instruction set, skills and host facts, records each request through the request-body manifest and `model.call.requested` revision 2 through `model`'s builder, and supplies `DialectLayout` from the model's recorded capabilities. Until then, `model`'s builder emits revision 1 (the wiring deferral).
- The assembler reads `TranscriptView.prefix`, which T52 keeps as the last refresh only. If two refreshes of different tiers are recorded between two requests, the stable tier's earlier refresh is seen only through the prior request's surface. That case refuses `tool_change_unrecorded` rather than render a wrong tier (for REC.2 and T75).
- Token counts come from an injected `ChunkCounter`. The record's estimate is their sum with the counter's method and error bound. Budgets and their refusals are T67's.
- History renders as one text message per item. Pairing tool calls with their results and replaying reasoning blocks follow the model part's dialect rendering of the recorded response bytes (for REC.2 with K4).

## Alternatives considered

- **The record inline on revision 2.** Rejected. An inline `AssemblyRecord` makes `AssemblyRecord`, `TokenCount` and `TierRange` newly reachable from `./model`, which semver sizes as breaking and which would move all 16 peer ranges. The segments cannot fit one record in any case.
- **A `model` builder change in this ticket.** Rejected. Changing `RequestedInput` resizes `model` as breaking and moves `model-aisdk`'s peer range. The composition owns the call recorder's binding.
- **Re-rendering the stable and context tiers every step.** Rejected. K2 renders them once and reuses recorded chunks, and a re-render can drift with code or plan changes (the reason for `renderMismatch`).
- **A `prompt-layout` rule or invented dialect constants.** Rejected under G-PROFILE. The layout is a caller-supplied fact, and the fixtures' 20-position lookback is K2's stated B4 rule, labelled test-only.

## Revisit trigger

Any of these reopens it: `profiles` landing a `prompt-layout` or caching rule (C1); a dialect whose cache rule needs a boundary these do not name; T75's compaction re-rendering the context tier at an epoch boundary (`refreshContextOnEpoch`); or the composition finding that `model`'s recorded request body must be the dialect bytes rather than the assembler's chunks.
