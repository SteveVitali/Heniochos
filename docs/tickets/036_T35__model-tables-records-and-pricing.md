# T35 — Model tables, records and pricing

- **Sequence:** 36 of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T34
- **Run:** `implement-spec spec=docs/tickets/036_T35__model-tables-records-and-pricing.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1140 changed lines excl. generated/fixtures

## Goal

Start the `model` part with everything that is pure data and pure functions, before any backend: the Anthropic dialect tables that map raw stop values and errors into the closed versioned sets, usage records computed from raw usage through T34's semantics, cost, price and capability records, `priceCall` and `estimate`, the `model.call.*` payload builders, the purpose tag carried through to usage and cost, and the price-table and capability-snapshot digests a run records before its first call. Under Amendment 1 (A-18), REQ-KRN-305's reasoning clause is a later slice; the row closes on its other clauses.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§6.1](../2_canonical_spec.md#s6-1): [REQ-KRN-301](../2_canonical_spec.md#req-req-krn-301), [REQ-KRN-302](../2_canonical_spec.md#req-req-krn-302), [REQ-KRN-304](../2_canonical_spec.md#req-req-krn-304), [REQ-KRN-305](../2_canonical_spec.md#req-req-krn-305), [REQ-KRN-306](../2_canonical_spec.md#req-req-krn-306), [REQ-KRN-307](../2_canonical_spec.md#req-req-krn-307), [REQ-KRN-308](../2_canonical_spec.md#req-req-krn-308), [REQ-KRN-317](../2_canonical_spec.md#req-req-krn-317), [REQ-KRN-319](../2_canonical_spec.md#req-req-krn-319), [REQ-KRN-320](../2_canonical_spec.md#req-req-krn-320), [REQ-KRN-328](../2_canonical_spec.md#req-req-krn-328), [REQ-KRN-331](../2_canonical_spec.md#req-req-krn-331), [REQ-KRN-332](../2_canonical_spec.md#req-req-krn-332)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-152](../2_canonical_spec.md#req-req-dx-152)
- **Spec sections:** [§6.1](../2_canonical_spec.md#s6-1) section text above its table (the `model` part; the C0 dialect is Anthropic Messages); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` conditions INJ-10g, HOST-10h, HOST-01t, HOST-01i and the REQ-KRN-306 binding.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R42b/R42a (REQ-KRN-305), item A-18 (OQ-20).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K4:997, :998, :1000, :1001, :1002, :1003, :1004, :1015, :1017, :1018, :1030, :1035, :1036 (`docs/design/K4_model_plane.md`)
  - U1:1400 (`docs/design/U1_sdk_packages.md`)
  - K4 Part 1 §3.4–§3.7 (normalized events and vocabularies, usage and cost, price records and the estimate, capability records; K4:403–550) and §3.11 (data model and ledger events, K4:582)
- **Hand-off:** `docs/decomposition-prompt.md` [§4.8](../decomposition-prompt.md#reserved-strings) (the closed sets `heniochos/stop@1` and `heniochos/model-error@1` exactly as reserved).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-025, SD-026); T5 (SD-027 the event envelope, SD-177 the kind table); T10 (SD-033 the usage, cost and PriceRecord types); T12 (SD-039 the model seam with `ModelError` and `ModelErrorClass@1`); T13 (SD-191 the envelope and `RetryPolicy`); T16 (SD-015); T21 (SD-055); T34 (SD-065 the accounting semantics).

## In scope — deliverables

1. **Anthropic dialect tables (SD-081).** The backend-neutral raw-facts input; stop values mapped from the raw value into `heniochos/stop@1`, with the raw value always recorded and an unmapped one becoming `unknown`; errors classified into `heniochos/model-error@1` from status, provider error type and gateway metadata together, each recording the fields REQ-KRN-302 lists. (REQ-KRN-301, REQ-KRN-302)
2. **Usage from raw.** Per-field value or `unknown`, with provenance, channel, accumulation rule and the raw usage, and a contradicted reported zero marked `suspect`; the pinned OTel GenAI semantics for input inclusive of cache reads and writes; the dialect mapping as a conformance fixture, absence meaning zero only where the table says so. The reasoning-subset clause is the later slice (Amendment 1, A-18). (REQ-KRN-304, REQ-KRN-305)
3. **Cost, price and the estimate (SD-082).** `CostRecord` with reported cost effective and the price-table estimate beside it with their divergence, `unpriced` with a reason, `free` only when declared; content-addressed `PriceRecord` data with its keys, tiers, cache-write TTL rates, modifiers, source and validity, an expired record giving `unpriced/price_expired`; `priceCall` and `estimate(req)` as pure functions in `model` over T10's record types. (REQ-KRN-306, REQ-KRN-307, REQ-KRN-308)
4. **Capability records.** Capability data from catalogues, probes or declarations with its source, unknown staying unknown, and a request or profile needing an unsupported capability refused with the capability named; the per-model cache, compaction, system-message, tool-deferral and tool-kind facts, and the requested and applied strict mode recorded per call. (REQ-KRN-328, REQ-DX-152)
5. **Call records (SD-084).** `model.call.*` payload builders recording the model reference, endpoint class, product, dialect, adapter identity and digest, response model and routed upstream; family 4 kinds and family 16 deltas only, an abort recorded `failed` with class `aborted`; cache markers only from a profile's `model/request` directives, none by default, with cache reads, writes and TTL class kept apart in usage and cost; the purpose tag carried to usage and cost, judge spend never charged to the subject. (REQ-KRN-317, REQ-KRN-319, REQ-KRN-320, REQ-KRN-331)
6. **Snapshot digests (SD-083).** The price-table and capability-snapshot digests recorded before a run's first model call and kept for its lifetime. (REQ-KRN-332)
7. **Model kit cases** for the above, for T45's model kit.

## Out of scope

- The accounting semantics: T34. The record type declarations: T10. The model seam types: T12.
- The `ModelClient` and the wire backend: T44. The `model-aisdk` backend, the model kit and its docs page: T45. Budget admission over `priceCall`: T43. The kernel's purpose tagging at the loop: T51. Reconstructing `model.call.failed` on resume through this ticket's builder: T41. Measurement records: T86.
- Later slices: REQ-KRN-305's reasoning clause (C1, Amendment 1, A-18); the C1 slices of REQ-DX-152 and REQ-KRN-320; any dialect beyond Anthropic Messages.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-10 (T105; T121), LV-06 (T116, 1b, at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — The stop table maps every documented Anthropic raw value into `heniochos/stop@1` and records the raw value; an unlisted raw value maps to `unknown`, never `end_turn`. Error fixtures that share a status but differ in provider type or gateway metadata classify differently; each error records every field REQ-KRN-302 lists. (REQ-KRN-301, REQ-KRN-302) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Usage fixtures from raw Anthropic usage: each field carries provenance, channel and accumulation with the raw usage kept; a reported zero contradicted by the call's output or stop is `suspect`; input totals include cache reads and writes; a field absent where the table does not say zero stays `unknown`. REQ-KRN-305's reasoning clause is Amendment 1's later slice (A-18) and is not built; the row closes on its other clauses. (REQ-KRN-304, REQ-KRN-305) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Cost: a call with reported cost keeps it effective with the estimate and divergence beside it; a call with no valid price record is `unpriced` with a reason; `free` appears only when declared; no path yields a default zero. An expired `PriceRecord` gives `unpriced/price_expired`, never the stale rate. `estimate(req)` returns input tokens with method and error bound, the output cap and a cost upper bound at the highest reachable tier, or an explicit unpriced or free state. (REQ-KRN-306, REQ-KRN-307, REQ-KRN-308) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Capability: an unknown capability stays unknown; a request needing an unsupported one is refused naming it, never downgraded; the per-model facts REQ-DX-152 lists are present in the record, and each call records the requested and applied strict mode. (REQ-KRN-328, REQ-DX-152) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The payload builders emit only family 4 kinds and family 16 deltas with every field REQ-KRN-317 lists, an abort as `failed`/`aborted`; a default request carries no cache marker, a profile directive adds one, and usage and cost keep cache reads, writes and TTL class apart; every usage and cost record carries the purpose tag, and a judge-tagged call leaves the subject's charge unchanged. (REQ-KRN-317, REQ-KRN-319, REQ-KRN-320, REQ-KRN-331) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Both snapshot digests are recorded before the first model call of a fixture run and unchanged at its end, even when the tables change mid-run. (REQ-KRN-332) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-152, REQ-KRN-304, -305, -306, -307, -317, -319, -320, -328 and -332 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-KRN-301, -302 and -308 on LV-10 (T105; T121), REQ-KRN-302 under INJ-10e; REQ-KRN-331 on LV-06 at GATE-LIVE-1 (T116, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-301 on LV-10 by INJ-10g (a tool-use response cut into a length-truncated one, raw stop recorded and mapped to `max_tokens`) and by HOST-10h (a raw stop outside the table mapping to `unknown`); REQ-KRN-307 on LV-01 by HOST-01t (recorded usage priced against an expired record); REQ-KRN-328 on LV-01 by HOST-01i (settings needing a capability the recorded snapshot marks unsupported); REQ-KRN-306 by its Amendment 1 binding to LV-10's unpriced-model seed. AC1, AC3 and AC4 cover the same branches at fixture layer, and this ticket's public pricing and capability functions are the seams those conditions call. The live condition itself is owed to T101, T105 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-301, REQ-KRN-306, REQ-KRN-307, REQ-KRN-328) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADRs: SD-081, SD-082, SD-083 and SD-084. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-152
REQ-KRN-301
REQ-KRN-302
REQ-KRN-304
REQ-KRN-305
REQ-KRN-306
REQ-KRN-307
REQ-KRN-308
REQ-KRN-317
REQ-KRN-319
REQ-KRN-320
REQ-KRN-328
REQ-KRN-331
REQ-KRN-332

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`model` standalone; factories without import side effects), **one ledger identity** (an unknown is typed, never zero; no new event kind), **reserved strings** (`heniochos/stop@1`, `heniochos/model-error@1` and the registered `model.call.*` kinds exactly), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-081 Anthropic dialect tables and the backend-neutral raw-facts input (consumers T44, T45); SD-082 `priceCall` and `estimate` (pure functions in model; record types in F-4b) (consumers T43, T44, T45, T51, T64, T86); SD-083 Price-table and capability-snapshot digests (consumers T51, T94); SD-084 `model.call.*` payload builders (consumers T41, T51, T86).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-027, SD-177 (T5); SD-033 (T10); SD-039 (T12); SD-191 (T13); SD-015 (T16); SD-055 (T21); SD-065 (T34).
- **Anchors to re-confirm at build time:** K4:997–1036 (the row anchors); K4 §3.4–§3.7 and §3.11; U1:1400.
- **Open questions and gaps:**
  - Gap MAP-MC R4 (class 3): answered by OQ-20 and written as Amendment 1 item A-18 (R42): REQ-KRN-305's reasoning clause is later (AC2); nothing is withheld.
  - OQ-02 (answered, Mixed): the residual cells of REQ-KRN-301 (LV-10), REQ-KRN-307 and REQ-KRN-328 (LV-01) are now defined by INJ-10g, HOST-10h, HOST-01t and HOST-01i (AC8); none stays unscorable.
  - Gap MAP-MC G9 (class 3): the spellings follow the reserved values; the operator-layer registry question is OQ-07 item 3 (answered: existing admission records, mid-run changes refused), which T31 implements.
  - Gap MAP-RUN G-2 (class 2): T41 admits the reconstructed `model.call.failed` through this ticket's injected builder (SD-084); `model` stays the sole writer.
