# ADR-416: model-aisdk declares the `anthropic-beta` header

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e (worker ruling 1 for T101e moved the fix into the ticket)
- **Requirement ids:** none stamped. The fix lets LV-01's Haiku 5.5 runs reach the provider; the rows they evidence are stamped by their owning tickets.
- **Spec:** none changed. No `contracts`, schema, `model` source, gate, version or lockfile change.
- **Supersedes:** ADR-173 decision 7's header list, by reference (ADR-173 itself is unchanged).
- **Builds on:** ADR-167 (the dispatch gate), ADR-169 (no knobs), ADR-173 (the backend and its pins), ADR-356 (the strict echo), ADR-412 (Haiku 5.5's binding).
- **Consumers:** T101e's paid runs and every later leg that binds a model the provider layer marks structured-output; REC.2 (D-T101e-1).
- **Evidence:** `packages/model-aisdk/test/beta-header.test.ts` (3 cases); the mutant that drops the declaration fails case (a) on its own assertion (run confined, source restored SHA256-equal); `docs/build/runs/T101e.md`, Evidence log E2 to E4.

## Context

T101e's fixture mode bound LV-01's paid model (`claude-haiku-5-5`, T101c's table, snapshot and tariff) over T44's replay. Every subject run then failed at its first call, before anything was sent:
- `@ai-sdk/anthropic` 4.0.81 marks `claude-haiku-5-5` structured-output (its dist `index.js:5272`). For a request with function tools it adds the beta `structured-outputs-2025-11-13` (`:1540`) and sends it as the `anthropic-beta` header (`:3989`).
- `model-aisdk`'s backend declared only `anthropic-version`, `content-type` and `user-agent` (ADR-173 decision 7; `src/index.ts:239` before this change).
- `model`'s dispatch gate refuses any header a backend has not declared (`model/src/client.ts:228–230`, `undeclared_header`). So the call ended with error class `unknown`, its usage and cost unknown, and the run `budget_unpriced`. The scripted client prepares the real request too, so its calls were refused as well.

T101 to T101f's fixtures bound `fixture-model`, which the provider layer does not mark, so none of them reached this path. A confined diagnosis, with the built `dist` patched once and restored SHA256-equal, showed that this one declaration lets the whole fixture path complete (the run ledger's E4).

## Decision

1. **The declaration.** `createAiSdkBackend`'s `headers` are `anthropic-beta`, `anthropic-version`, `content-type` and `user-agent`, with the credential slot as before. The comment cites the provider layer's lines, as the existing comment does. Nothing else in `model-aisdk`'s source or in `model` changes, and the gate is untouched.
2. **Not the alternative.** Turning off the provider's native structured output (its `supportsNativeStructuredOutput`, `:3636`) would change how strict tools are applied, a behaviour change. It is not taken (worker ruling 1 for T101e, point 2.2).
3. **The value is pinned by a case.** The gate declares header names only, so a declared header's value is unconstrained. `beta-header.test.ts` (b) holds that a Haiku 5.5 request with one tool sends exactly `anthropic-beta: structured-outputs-2025-11-13`, and that a model the layer does not mark sends no beta. A provider upgrade that adds or changes a beta then fails the case and is reviewed, never passed silently. D-T101e-1 (kind D, owner REC.2) records the name-only gate, with this case as its compensating control.
4. **The cases.** (a) A Haiku 5.5 request with one tool passes the gate and is sent, over a replay on the brokered route. (b) Its value is pinned, as above. (c) A header outside the four is still refused `undeclared_header`, with nothing sent. Every landed case is unchanged.
5. **No version moves.** The change touches no exported declaration, so `pnpm api` shows no drift and ADR-040's bump rule (`dx-160.semver-gate`) sizes no change. A move would also have to move `AISDK_BACKEND_VERSION`, which a landed case holds equal to the package version (`test/backend.test.ts:154`). That constant is in the backend's identity, and so in its implementation digest's input (`src/index.ts:224`, :233), and its text is in the API report, where a changed text sizes major: 0.3.0, then `sdk`'s `^0.2.0` range and the lockfile. The implementation digest does not change here: its input (the identity, the adoption pins, the wire record) does not include the header list. This reading is put to the coordinator at `PAID-READY`.

## Consequences

- LV-01's Haiku 5.5 calls pass the dispatch gate with the beta header the provider layer sends. A model the layer does not mark sends none, as before.
- The backend's identity and implementation digest are unchanged, so the same identity covers both header lists. The digest's input never included the header list (REC.2, D-T101e-1).
- Any later provider pin that changes the beta for this request fails case (b) until it is reviewed.

## Alternatives considered

- **Turn off native structured output:** a behaviour change to strict tools (decision 2).
- **Declare the header in `model`'s gate for every backend:** a gate change, wider than this backend.
- **Bump the version:** it moves the identity, its digest, `sdk`'s range and the lockfile for a change no API report shows (decision 5).

## Revisit trigger

- A provider pin change, or a model the layer marks, that sends another beta value (case (b) fails).
- REC.2's START, for D-T101e-1: whether the gate should constrain a declared header's values, and whether the implementation digest should cover the header list.
