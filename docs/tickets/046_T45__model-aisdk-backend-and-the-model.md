# T45 — model-aisdk backend and the model kit

- **Sequence:** 46 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T16, T44
- **Run:** `implement-spec spec=docs/tickets/046_T45__model-aisdk-backend-and-the-model.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1130 changed lines excl. generated/fixtures

## Goal

Add the `model-aisdk` satellite: the default Anthropic backend over the AI SDK provider layer, consumed through `LanguageModelV4.doStream()` only and mapped from its raw fields, with exact pins under the release-age floor, one provider-spec major, and exactly one HTTP attempt per `stream()`. Build the model conformance kit (S0–S4), which replays recorded streams through every backend and asserts identical normalized records against T44's wire backend as the oracle; the knob effect tests; the standalone hand-rolled-loop stages; the offline-snapshot binding at its C0 slice; and the `model` docs page. Under Amendment 1 (A-18), REQ-KRN-333's reasoning-plus-tool replay clause is a later slice.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§6.1](../2_canonical_spec.md#s6-1): [REQ-KRN-303](../2_canonical_spec.md#req-req-krn-303), [REQ-KRN-313](../2_canonical_spec.md#req-req-krn-313), [REQ-KRN-315](../2_canonical_spec.md#req-req-krn-315), [REQ-KRN-318](../2_canonical_spec.md#req-req-krn-318), [REQ-KRN-329](../2_canonical_spec.md#req-req-krn-329), [REQ-KRN-333](../2_canonical_spec.md#req-req-krn-333)
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-317](../2_canonical_spec.md#req-req-plat-317), [REQ-PLAT-318](../2_canonical_spec.md#req-req-plat-318)
- **Spec sections:** [§6.1](../2_canonical_spec.md#s6-1) section text above its table (the `model` part and its C0 satellite); [§2.3](../2_canonical_spec.md#s2-3) the kit rule; [§2.4](../2_canonical_spec.md#s2-4) invariant 4 (third-party runtime dependencies only in satellites); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` condition INJ-09b.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R41b/R41a (REQ-KRN-333), item A-18 (OQ-20).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K4:999, :1011, :1013, :1016, :1033, :1037 (`docs/design/K4_model_plane.md`)
  - L5:495, :496 (`docs/design/L5_deployment_topologies.md`)
  - K4 §3.8 adapter backends and dialects (K4:551), §3.10 the standalone-adoption story (K4:567), §3.17 acceptance criteria (K4:646) and §7.1 the adapter ADR (K4:871)
- **Hand-off:** `docs/decomposition-prompt.md` [§8.1](../decomposition-prompt.md#obl-002) (OBS-K4-006 is a release-fact read of each round, not this ticket's work).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004; SD-006 the pack-all and isolated install harness); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T10 (SD-033); T13 (SD-179 `AssemblyRecord`); T14 (the admission and release-age floor for the AI SDK pins); T16 (SD-014 licence decisions for the satellite's dependencies, SD-015); T19 (SD-048 `StandaloneKit` and the stage runner); T34 (SD-065); T35 (SD-081 the dialect tables, SD-082 `priceCall`); T44 (SD-085 `createModelClient` and the backend plug-in, SD-087 the declared-knob registry, SD-088 the recorded-exchange fixtures and injected-fetch replay).

## In scope — deliverables

1. **The `model-aisdk` backend.** A satellite plugged into T44's backend seam, consuming `LanguageModelV4` through `doStream()` only, mapping from the raw finish reason, raw usage and provider metadata through T35's tables, with no dependency on the `ai` core package, exact pins admitted under the floor (T14, T16) and one provider-spec major supported; exactly one HTTP attempt per `stream()`, any internal retry switched off or reported as a recorded attempt, retry decisions left to the retry policy. (REQ-KRN-313, REQ-KRN-303)
2. **The model kit (SD-089).** Stages S0–S4 replaying recorded streams (T44's fixture format) for every case REQ-KRN-315 lists through both backends and the endpoint class, asserting identical normalized records and a single HTTP attempt, wired to run on every adopted-package upgrade; fixtures used before GATE-LIVE-0 are synthetic. (REQ-KRN-315)
3. **Knob effect tests.** One effect test per model-part knob in T44's registry; a setting with no observable effect not exposed as a knob. (REQ-KRN-329)
4. **Standalone adoption.** The model part adopted with only an in-memory sink, no ledger, kernel or composer, passing the K7 kit's S2 stage with a hand-rolled loop here and S6 on LV-09; that loop receiving typed usage and cost with provenance. The reasoning-plus-tool replay clause is the later slice (Amendment 1, A-18). (REQ-KRN-318, REQ-KRN-333)
5. **Offline-snapshot binding, C0 slice (NONE · later).** An offline plan binding immutable admitted capability and price snapshots with adapter, runtime and model identity and provenance, unknowns never becoming verified or zero; offline execution making no catalogue refresh, probe, download or fallback, and inferring only to its authorized endpoint. (REQ-PLAT-317, REQ-PLAT-318)
6. **The `model` docs page,** with its example bound to the kit, in published text using only the neutral phrase (Q-61).

## Out of scope

- `createModelClient`, stream normalization, the `model/wire` backend (the oracle) and the fixture format: T44. The dialect tables, records and pricing: T35.
- Compute conformance and the egress kit: T97. The pack harness: T1. Docs tooling and cross-part docs: T113 (1b).
- Later slices: REQ-KRN-333's reasoning-plus-tool replay (C1, Amendment 1, A-18); the C1 slices of REQ-PLAT-317 and -318 (the packaged offline profile); further providers and provider-spec majors; kit stage S5 (C1).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-09 (T118, 1b, at GATE-LIVE-1), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The backend calls only `doStream()` (a spy shows no other `LanguageModelV4` method), maps finish reason, usage and metadata from their raw fields, and imports no `ai` core module (graph check); the pins are exact and pass T14's floor check; a second provider-spec major is refused. (REQ-KRN-313) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — With an injected fetch, each `stream()` makes exactly one HTTP attempt on 429, 5xx and network-error replays; an internal SDK retry is either disabled or appears as a recorded attempt. (REQ-KRN-303) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The kit replays each recorded case REQ-KRN-315 lists (the success, stop, abort and HTTP-error streams) through `model/wire` and `model-aisdk` and finds identical normalized records and one HTTP attempt each; the kit runs from the upgrade check; S0–S4 pass. (REQ-KRN-315) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Every declared knob has an effect test that fails if the knob is ignored; a fixture setting with no observable effect is absent from the registry. (REQ-KRN-329) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A hand-rolled loop adopts `model` with an in-memory sink, loads no ledger, kernel or composer module (module census), passes kit stage S2, and receives typed usage and cost with provenance over a recorded stream. REQ-KRN-333's reasoning-plus-tool replay clause is Amendment 1's later slice (A-18) and is not built; the row closes on its other clause. (REQ-KRN-318, REQ-KRN-333) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — NONE · later rows: an offline plan binds the admitted snapshots with identity and provenance, and an unknown capability or price stays unknown; an offline run with a network spy shows no catalogue refresh, probe, download or fallback and reaches only its authorized endpoint. Both are listed as not live-verified and go live in the round that ships the offline profile. (REQ-PLAT-317, REQ-PLAT-318) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The docs page exists with its example bound to the kit; the confidentiality sweep (T4) passes over it. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-303 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-KRN-313, -315 and -329 on LV-11 (T106; T121), REQ-KRN-315 in CI-11a; REQ-KRN-318 and -333 on LV-09 at GATE-LIVE-1 only (T118, 1b), with kit stage S6 there; both are spine rows. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-318 on LV-09 by INJ-09b (the model part adopted from the packed tarball with only an in-memory sink, the hand-rolled loop persisting events itself; no ledger, kernel or composer module loaded). AC5 covers it at fixture layer; the kit's S2 and S6 stages stay with CI-11a. The live condition itself is owed to T118 and recorded by this contract's leg-closure record AC. (REQ-KRN-318) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-089 (the model kit harness). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-303
REQ-KRN-313
REQ-KRN-315
REQ-KRN-318
REQ-KRN-329
REQ-KRN-333
REQ-PLAT-317
REQ-PLAT-318

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (third-party dependencies only in the satellite; the kit rule; standalone adoption), **confidentiality** (the neutral phrase in the docs page), **secrets** (no credential in fixtures or recorded exchanges), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-089 Model kit harness (consumer T106).
- **Shared decisions consumed:** SD-001, SD-004, SD-006 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-033 (T10); SD-179 (T13); SD-014, SD-015 (T16); SD-048 (T19); SD-065 (T34); SD-081, SD-082 (T35); SD-085, SD-087, SD-088 (T44).
- **Anchors to re-confirm at build time:** K4:999–1037 (the row anchors); K4 §3.8, §3.10, §3.17 and §7.1; L5:495–496.
- **Open questions and gaps:**
  - Gap MAP-MC R4 (class 3): answered by OQ-20 and written as Amendment 1 item A-18 (R41): REQ-KRN-333's reasoning-plus-tool clause is later (AC5); nothing is withheld.
  - OQ-02 (answered, Mixed): REQ-KRN-318's LV-09 residual cell is now defined by INJ-09b (AC9); it is no longer unscorable.
  - Gap MAP-PLAT K6 (class 2): ordering only; T14–T16 land before this first satellite with a third-party dependency.
  - Release-fact read OBS-K4-006 (hand-off §8.1): the first provider-spec V5 release after its floor re-opens REQ-KRN-313's one-major rule as an ADR refresh at that round's reads.
