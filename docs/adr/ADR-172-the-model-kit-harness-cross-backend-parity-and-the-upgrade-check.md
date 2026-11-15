# ADR-172: The model kit harness: cross-backend parity, its home in the satellite, and the upgrade check

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T45
- **Requirement ids:** REQ-KRN-315, REQ-KRN-318, REQ-KRN-329, REQ-KRN-333 (shared decision SD-089; consumer T106); D-T35-1, D-T44-1
- **Spec:** §6.1 (REQ-KRN-315, K4:1013; REQ-KRN-318, K4:1016; REQ-KRN-329, K4:1033); §2.3 (the kit rule); K4 §3.10, §3.17 (AC-K4-2, AC-K4-7); K7 stages through T19's runner (ADR-101); T20's fixture rule (ADR-102); ADR-167, ADR-169, ADR-170

## Context

SD-089 is this ticket's: the model kit harness. REQ-KRN-315 asks for a kit that replays recorded streams for text, tool call, reasoning with replay, cache pair, length stop, abort, 404, 401, 429 and 5xx through every backend and endpoint class, asserts identical normalized records and a single HTTP attempt, and runs on every adopted-package upgrade. T35 and T44 left their cases (`MODEL_CASES`, `PROVIDER_CASES`, `recordedEvidence`) in `packages/model/test/cases.ts` for this kit. The CI side runs one kit per part, `test/kit.ts` in one of the part's packages, from a transpiled copy whose relative imports may not leave the kit's directory (S1). `model` cannot depend on its satellite, so a kit in `packages/model` cannot reach the AI SDK backend.

The adopted provider layer needs two stream events T44's synthetic exchanges omit: it closes a message, and emits its finish part, only at `message_stop`, and it parses every chunk against its schema (a `message_start` without usage is a schema error to it). The installed pin names both events (`@ai-sdk/anthropic@4.0.81` `dist/index.js`:710, :776, :4911, :5162).

## Decision

1. **The kit lives in the satellite.** `packages/model-aisdk/test/kit.ts` is the model part's kit, because only `model-aisdk` reaches both C0 backends. T35's and T44's cases moved there with it (`git mv`), and `packages/model/test/kit.ts` and `cases.test.ts` are gone; the example index names the new path. The deferral rows' done-when named the old path; the substance (the cases listed among the kit's scenarios, each passing by name in S3 through T19's runner) holds at the new one.
2. **Construction and stages.** The kit constructs `createModelClient` from configuration as data (`backend` named, as K4 §3.10 sketches), refused without its endpoint, its backend, its transport or its identity seam. S2 adopts the real client over the AI SDK backend on testkit's bare loop, with the adopter's own credential handle and a test-only price, and fails unless every terminal carries reported usage and a priced cost. S3 runs T35's cases, T44's provider cases, the backend cases and the offline cases. S4 has one effect case per configuration key, built over the construction under test (`knobsFor`), so a construction that ignores a key fails its case as inert. S6, the live leg, runs T44's real-provider case over the leg's recorded exchanges only (`RECORDED`, empty in a build context), so it is not-run here.
3. **Parity.** Each REQ-KRN-315 stream replays through `model/wire` (the oracle) and `model-aisdk` on the one C0 endpoint class (`provider`; gateway and local classes are C1), and the kit compares the normalized records apart from the adapter identity: every event, the terminal's usage and cost records, and T35's terminal record draft built from them. It also requires one HTTP attempt per stream and the expected terminal, so a case cannot pass vacuously. The usage vectors (`ANTHROPIC_USAGE_VECTORS`) run through both backends too.
4. **The kit's fixtures** are a TypeScript bundle beside it (`test/fixtures/kit.fixture.ts`), synthetic and labelled so: T44's shapes plus `content_block_stop` and `message_stop`, cited from the installed pin's code. The wire backend keeps those two as `raw` only (D-T44-2 stays open), so they change nothing it normalizes. T44's own tests keep their fixtures.
5. **A parity finding fixed in the client.** The first run found one difference: the client stored the raw usage as `JSON.stringify` of the merged object, so the bytes followed the key order of the backend's parser, and the provider layer's schema parse reorders keys. The client now stores the raw usage as canonical JSON, which is backend-independent. No committed fixture pinned the old bytes.
6. **The upgrade check.** The adopted packages are the satellite's only third-party dependencies, so an upgrade changes its lock entries and turbo re-runs its suite. `kit.test.ts` first holds the installed versions to `AISDK_ADOPTION`'s exact pins (an upgrade must move them, which changes the backend's implementation digest), then runs the kit; CI-11a runs it again from LV-11.

## Consequences

- REQ-KRN-315, -318 (S2), -329 and -333 (its usage-and-cost clause) close at fixture-verified in this ticket; their LV-11 (CI-11a) and LV-09 legs stay owed (DEFERRALS).
- The model kit's report is not a pass in a build context: STAGE_TABLE requires S6 for `model`, and S6 is the live leg's.
- A future backend joins `BACKENDS` and every parity case holds it to the oracle with no new case.

## Alternatives considered

- **Keep the kit in `packages/model`** with a dev edge to the satellite: a dependency cycle (the satellite depends on its core), which turbo refuses.
- **Duplicate the cases** in the satellite: two sources of truth for T35's and T44's cases. Moving them keeps one.
- **Compare only terminals:** weaker than REQ-KRN-315's "identical normalized records"; the event comparison is what found the raw-usage key-order difference.
- **Read usage from the raw chunks** in the AI SDK backend to keep provider key order: REQ-KRN-313 maps from `usage.raw` and provider metadata, and canonical storage removes the dependence on any parser's order.

## Revisit trigger

A live leg's recordings (T101, T106, T121) differ between backends, or name a stream event or field the kit's fixtures lack; a second C0 backend or endpoint class lands; the CI runner learns to run more than one kit per part.
