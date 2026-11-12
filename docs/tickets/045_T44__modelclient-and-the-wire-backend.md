# T44 — ModelClient and the wire backend

- **Sequence:** 45 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T35
- **Run:** `implement-spec spec=docs/tickets/045_T44__modelclient-and-the-wire-backend.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Build `model`'s client and its test-grade wire backend for C0. `createModelClient` normalizes every stream to the closed `ModelEvent` union with exactly one terminal event. It keeps partial usage on abort, timeout or cut, and emits a tool call only when it is complete. Each call records the digest of the request body actually sent, with the declared list of content the adapter added and only declared knobs. Credentials enter only as an injected `CredentialHandle`. The own Anthropic Messages wire backend and recorder serve as the oracle, with a recorded-exchange fixture format and injected-fetch replay. The public ModelClient-wrapper seam lets the leg harness script tool calls, malformed calls and in-process provider responses.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-412](../2_canonical_spec.md#req-req-plat-412)
  - [§6.1](../2_canonical_spec.md#s6-1): [REQ-KRN-300](../2_canonical_spec.md#req-req-krn-300), [REQ-KRN-309](../2_canonical_spec.md#req-req-krn-309), [REQ-KRN-310](../2_canonical_spec.md#req-req-krn-310), [REQ-KRN-311](../2_canonical_spec.md#req-req-krn-311), [REQ-KRN-312](../2_canonical_spec.md#req-req-krn-312), [REQ-KRN-314](../2_canonical_spec.md#req-req-krn-314), [REQ-KRN-316](../2_canonical_spec.md#req-req-krn-316)
- **Spec sections:** [§6.1](../2_canonical_spec.md#s6-1) section text above its table (the `model` part, its C0 dialect and the AI SDK provider layer); [§4.4](../2_canonical_spec.md#s4-4) section text (`testkit`, where REQ-PLAT-412's provider-kit row sits); [§3.4.1](../2_canonical_spec.md#s3-4-1) (G0-01t and the scripted malformed call the wrapper serves).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K4:996, :1005, :1006, :1007, :1008, :1012, :1014 (`docs/design/K4_model_plane.md`)
  - L7:806 (`docs/design/L7_test_strategy_ci.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T2 (SD-150, SD-151: the abort option and one-terminal streams); T10 (SD-033); T12 (SD-039: model seam types, `ModelError`, `ModelErrorClass@1`); T13 (SD-179, SD-191); T33 (SD-062, SD-063: content refs and `request-manifest@1`); T34 (SD-065); T35 (SD-081, SD-082: dialect tables, raw facts, `priceCall` and `estimate`).

## In scope — deliverables

1. **`createModelClient` and stream normalization (SD-085).** `ModelClient` with `capabilities`, `estimate` and `stream`; the closed 13-kind `ModelEvent` union; exactly one terminal (`finish`, `error` or `aborted`) carrying a `UsageRecord` and a `CostRecord`; `AdapterIdentity` and the backend plug-in point. (REQ-KRN-300)
2. **Interrupted streams.** An aborted, timed-out or cut stream ends with a terminal that keeps every usage field received, and the budget is told to charge the reservation estimate for unknown or suspect fields. (REQ-KRN-309)
3. **Tool-call completeness.** A tool call emitted only when complete, with the exact JSON argument string and a parse result that is an object or a typed `malformed` value; a call from a length-truncated response identifiable from the stop reason. (REQ-KRN-311)
4. **Request digest and knobs (SD-087).** A canonical digest of the body sent (and, by policy, a content reference through `request-manifest@1`), the declared list of adapter-added content, and the declared-knob registry for `providerOptions`; anything else refused. (REQ-KRN-312)
5. **Credentials (SD-086).** The `CredentialHandle` union and the credential-mode field; credentials only as an injected handle at dispatch, never in requests, events, records, artifacts or error bodies; no OAuth or subscription login flow and no foreign client-identity headers. (REQ-KRN-316)
6. **Wire backend, recorder and replay (SD-088).** The own Anthropic Messages wire backend and recorder as a test instrument and the oracle that cross-checks backend mapping tables; the recorded-exchange fixture format and injected-fetch replay; provider kit cases that separate transport replay from real runtime-by-dialect evidence and keep unknown stop, usage and cost and single-attempt semantics. (REQ-KRN-314, REQ-PLAT-412)
7. **Reasoning blocks, C0 slice.** The reasoning block shape stored by artifact reference, with continuation data replayed byte-identical from a recorded fixture; no round-1 run enables reasoning output. (REQ-KRN-310)
8. **The ModelClient-wrapper seam (SD-188).** A public wrapper that injects scripted tool calls, malformed calls and in-process scripted provider responses (G0-01t; INJ-10f's in-process responses) for T100, T101 and T105, entered through the public API only; no 529 with retry-after, which is SD-190's upstream fault hop (T59). Model kit cases for T45's kit.

## Out of scope

- The `model-aisdk` backend, the provider layer and the model kit and docs page: T45. Pricing tables and records: T35.
- The secret broker that mints brokered handles: T60. The egress broker route: T59, which also owns the upstream fault hop, including INJ-10f's 529 with retry-after (SD-190).
- Kernel use of the client and retries: T51, T65. The budget meter's charge: T36, T43.
- Later slices: the OpenAI Responses and OpenAI-compatible Chat recorders (C1); reasoning output (C1, Amendment 1 for the related rows); REQ-PLAT-412's C1 slice (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-10 (T105; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Over recorded exchanges for every C0 event kind, the client yields only `ModelEvent` kinds and exactly one terminal carrying usage and cost; a backend that emits two terminals or none fails the normalizer's test. (REQ-KRN-300) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Abort, timeout and a cut connection each end with one terminal that keeps every usage field received; unknown or suspect fields are flagged so the budget charges the reservation estimate. (REQ-KRN-309) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A partial tool call is never emitted; a complete one carries the exact argument string and an object or a typed `malformed` result; a length-truncated call is identifiable from the stop reason. (REQ-KRN-311) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The recorded request digest equals the digest of the bytes the fake fetch received; the added-content list is complete (a mutant adapter that adds an undeclared header fails); an undeclared `providerOptions` key is refused. (REQ-KRN-312) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A seeded fake credential never appears in requests, events, records, artifacts or error bodies (byte scan over a run's outputs, using the T3 fake-credential convention); no code path loads a login flow or sends a foreign client-identity header (static check). (REQ-KRN-316) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The wire recorder records an Anthropic Messages exchange whose replay through injected fetch reproduces the same events and records; the provider kit runs transport-replay cases separately from real-evidence cases and keeps unknown stop, usage and cost unknown. (REQ-KRN-314, REQ-PLAT-412) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A recorded reasoning block is stored by reference and its continuation is sent byte-identical on replay. This NONE (later) row closes at fixture-verified in round 1 and is listed as not live-verified. (REQ-KRN-310) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Through the SD-188 wrapper a test scripts a protected-file edit tool call, a malformed tool call and an in-process provider error response on a recorded exchange; each reaches the consumer as the typed event the real path would produce. The wrapper offers no 529 with retry-after (SD-190's fault hop, T59). *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-300, -311, -312 and -314 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-316 on LV-05 (T104; T121); REQ-KRN-309 on LV-10 (T105; T121); the CI row REQ-PLAT-412 on LV-11 with CI-11a (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — ADRs: SD-085, SD-086, SD-087, SD-088 and SD-188. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-300
REQ-KRN-309
REQ-KRN-310
REQ-KRN-311
REQ-KRN-312
REQ-KRN-314
REQ-KRN-316
REQ-PLAT-412

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **secrets** (credentials only through a handle; records hold `provided: yes/no`), **library of parts** (`model` is standalone-required; the wrapper is a public seam, never a private hook), **one ledger identity** (unknown usage typed, never zero), **live-first acceptance**, **reserved strings**, **confidentiality** (recorded fixtures are synthetic, never withheld content), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-085 createModelClient, terminal-event invariant, AdapterIdentity, backend plug-in; SD-086 CredentialHandle union and the credential-mode field; SD-087 Declared-knob registry for providerOptions; SD-088 Recorded-exchange fixture format and injected-fetch replay; SD-188 Public ModelClient-wrapper seam for scripted tool calls, malformed calls and in-process scripted provider responses (G0-01t, INJ-10f; no 529: that is T59's upstream fault hop).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150, SD-151 (T2); SD-024, SD-026 (T3); SD-033 (T10); SD-039 (T12); SD-179, SD-191 (T13); SD-015 (T16); SD-062, SD-063 (T33); SD-065 (T34); SD-081, SD-082 (T35).
- **Anchors to re-confirm at build time:** K4:996–1014 (the row anchors); L7:806.
- **Open questions and gaps:** gap MAP-MC R4 (class 3, OQ-20 answered: reasoning clauses moved to later slices by Amendment 1): REQ-KRN-310 stays NONE (later) and closes at fixture-verified (AC7). No other open question touches this ticket.
