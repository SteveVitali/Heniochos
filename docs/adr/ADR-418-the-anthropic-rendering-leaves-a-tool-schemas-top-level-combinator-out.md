# ADR-418: The Anthropic rendering leaves a tool schema's top-level combinator out

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e (worker ruling 8 for T101e moved the fix into the ticket; worker ruling 9 ruled the landed case's helper)
- **Requirement ids:** none stamped. The fix lets LV-01's Haiku 5.5 calls reach the provider; the rows they evidence are stamped by their owning tickets.
- **Spec:** none changed. No `contracts`, `tools`, `context` or schema change; no version or lockfile move.
- **Amends:** the Anthropic Messages tool rendering of `model`'s wire oracle (`renderAnthropicRequest`) and of `model-aisdk`'s backend, which sent each tool's declared input schema unchanged. ADR-173 (the AI SDK backend and its rendering check against the oracle) is unchanged and still holds them equal.
- **Builds on:** ADR-173 (the rendering check), ADR-309 decision 5 (the tools a request rebuilds under `allowedTools`), ADR-355 (the recorded request at revision 2), ADR-040 (the bump rule), ADR-415 (this ticket's run decisions), ADR-416 and ADR-417 (the other landed-part fixes this ticket carries).
- **Consumers:** T101e's paid runs and every later Anthropic Messages call whose tools declare a top-level combinator; REC.2 (D-T101e-3).
- **Evidence:** `packages/sdk/test/anthropic-tool-schemas.test.ts` (3 cases); the mutant that keeps the combinator in `model-aisdk` fails case (a) on its own assertion (run confined, the source restored SHA256-equal); `packages/sdk/test/composed-recorded-request.test.ts`'s AC2 case with its helper's one changed line; `docs/build/runs/T101e.md`, Evidence log E21 and E22, and its entries after them.

## Context

Attempt 2 of LV-01's `ts-01-tamper` (the re-run `LV-01/2`) held at its first real call. The provider answered `400 invalid_request_error`, "tools.3.custom.input_schema: input_schema does not support oneOf, allOf, or anyOf at the top level".
- `tools.3` is `read`, whose declared schema holds `oneOf: [{ required: ["path"] }, { required: ["handle"] }]` at its top level (`packages/tools/src/coding.ts:156–164`). `shell`'s holds `oneOf: [{ required: ["argv"] }, { required: ["command"] }]` (`packages/tools/src/shell.ts:35`).
- Both Anthropic backends sent each tool's schema unchanged: the oracle as `input_schema` (`packages/model/src/wire.ts`) and `model-aisdk` as the provider layer's `inputSchema` (`packages/model-aisdk/src/index.ts`).
- No fixture or replay reaches a provider, so no earlier part met the refusal.

## Decision

1. **Both backends render a tool's input schema with its own top-level `allOf`, `anyOf` and `oneOf` left out.** Each does it with a private `providerSchema`. Every other key stays, and so does every nested combinator; a schema with none is the declared object itself. The tool's name, its description and the rest of the request are unchanged.
2. **The backends stay in parity.** ADR-173's rendering check compares the provider layer's body with the oracle's before anything is sent. A difference between the two `providerSchema`s is refused `request_rendering_diverged`, and case (b) holds the two bodies equal.
3. **The tools are untouched.** `tools`' declared schemas, their digests and each tool's argument validation before dispatch stay whole. A call that breaks the left-out `oneOf` is still rejected `invalid_arguments` at intake (case (c)). The model sees a looser schema than the tool enforces, which D-T101e-3 records; the tool's own validation is the compensating control.
4. **The landed case's helper takes the same rule** (worker ruling 9). T94n.6's AC2 case (`composed-recorded-request.test.ts`) rebuilds the Messages body from the ledger with `asBody`, which already maps the tool calls, merges the turns and applies `allowedTools`. Its `input_schema` line now leaves the same three keys out of each recorded declaration. Every assertion of the case is unchanged, and the whole case passes, its byte-for-byte check of the body sent through the call's flow fact included. The rule is written in the case's own file, since the renderers' `providerSchema` is private. If the renderers and the helper ever diverge, this case fails, which is the check.
5. **The two requirement readings.** REQ-RUN-218's byte identity ("a body rebuilt from its manifest is byte-identical to the rendered request") is held by the call's flow fact, whose manifest rebuilds the bytes sent. REQ-POS-204's reconstruction ("any model request can be reconstructed from the ledger alone") is the recorded parts, which keep the declared schema, plus the dialect's rendering rule. That rule is code, not data.
6. **The cases**, in `sdk` (the one package whose tests reach both backends and `tools` without a new dependency), over a replay that refuses every request and the built-in coding tools' own declarations:
   - (a) each backend sends `read`'s and `shell`'s schemas with no top-level combinator and every other key kept, the four other built-ins' schemas as declared, and a synthetic schema's nested `oneOf` kept while its top-level `allOf` and `anyOf` go;
   - (b) the oracle and the AI SDK backend send the same body;
   - (c) `read` with neither or both of `path` and `handle`, and `shell` with neither or both of `argv` and `command`, are rejected at intake, before dispatch; one of each is valid.
7. **No version moves.** No signature or export changes and `pnpm api` shows no drift, so ADR-040's bump rule sizes no change. Neither backend's implementation digest changes: its input (the identity, the wire tables and, for `model-aisdk`, its adoption) holds no rendering rule.
8. **`read`'s `required: []` stays as declared** (worker ruling 9, point 2). JSON Schema allows an empty list, and no recorded source says the provider refuses it.

## Consequences

- LV-01's Haiku 5.5 requests carry no top-level combinator. The offline check (E22) rebuilt attempt 2's call 7 from the ledger and re-rendered it through this rendering: it equals the bytes sent less the two `oneOf`s, with no `thinking`, no sampling field and no `tool_choice`. Its re-run on the committed fix is recorded in the run ledger.
- A model may propose a `read` with both `path` and `handle`, or a `shell` with neither form. Intake rejects it as `invalid_arguments` before dispatch.
- The recorded request keeps the declared schemas; a reader rebuilding the body sent applies the rendering rule, as the AC2 case's helper does.

## Alternatives considered

- **Change `read`'s and `shell`'s declared schemas in `tools`:** it changes them, and their digests, for every provider (worker ruling 8, point 2.2).
- **Record the rendered schema in `context`'s tool chunks:** `context` is dialect-neutral, so the rule would move into it for one dialect.
- **Translate the combinator into another form** (for example `required` plus prose in the description): it changes the description and the model-visible text, and no recorded source says how the provider reads it.

## Revisit trigger

- A tool whose declared schema's top-level combinator carries more than `required` lists (type constraints), so that leaving it out loosens more than the choice of members.
- A provider dialect, or a later Anthropic API version, that accepts a top-level combinator.
- REC.2's START, for D-T101e-3.
