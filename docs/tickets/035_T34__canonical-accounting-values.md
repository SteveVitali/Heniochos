# T34 — Canonical accounting values

- **Sequence:** 35 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T33
- **Run:** `implement-spec spec=docs/tickets/035_T34__canonical-accounting-values.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 850 changed lines excl. generated/fixtures

## Goal

Implement the canonical accounting semantics as pure, I/O-free functions in `contracts`, over the types T10 declared: disjoint typed value states that never default to zero, exact decimal and money arithmetic, `UsageRecord` normalization with orthogonal provenance fields, the closed purpose-tag domain, valuations kept apart from enforcement charges, distinct timing intervals, and request-parameter provenance. `model` uses them and `budget` re-exports them. Under Amendment 1 (A-18), REQ-OBS-302's output/reasoning-overlap clause is a later slice; the row stays a GATE-LIVE-0 spine row on its other clauses.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-OBS-300](../2_canonical_spec.md#req-req-obs-300), [REQ-OBS-301](../2_canonical_spec.md#req-req-obs-301), [REQ-OBS-302](../2_canonical_spec.md#req-req-obs-302), [REQ-OBS-303](../2_canonical_spec.md#req-req-obs-303), [REQ-OBS-304](../2_canonical_spec.md#req-req-obs-304), [REQ-OBS-305](../2_canonical_spec.md#req-req-obs-305), [REQ-OBS-328](../2_canonical_spec.md#req-req-obs-328), [REQ-OBS-329](../2_canonical_spec.md#req-req-obs-329), [REQ-POS-1113](../2_canonical_spec.md#req-req-pos-1113)
- **Spec sections:** [§5.3](../2_canonical_spec.md#s5-3) section text above its table (the `budget` part); [§2.4](../2_canonical_spec.md#s2-4) invariant 1, read with `package-graph.csv`'s `contracts` row ("pure contract functions"; no I/O).
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R40b/R40a (REQ-OBS-302), item A-18 (OQ-20).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - T3:578, :579, :580, :581, :582, :583, :606, :607 (`docs/design/T3_accounting_budgets.md`)
  - P9:604 (`docs/research/P9_learning_loop_harnesses.md`)
  - T3 Part T3-A, resource observations, valuation and projection (T3:111–217)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (functions in `contracts`; the SR-11 record for REQ-POS-1113).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T10 (SD-033 `Value<T>`, `Decimal`, `Money`, `UsageRecord` and the PriceRecord family, declared there); T16 (SD-015); T33 (SD-062 the content model, for the captured-content parts of request provenance).

## In scope — deliverables

1. **Typed value states (SD-065).** Functions producing the disjoint measured, reported, derived and estimated known states and the missing and unknown states, each with field-level evidence; no absent or suspect usage defaulted to zero; the unknown-propagating `Value<T>` fold over T10's `Value<T>`, owned here. (REQ-OBS-300)
2. **Exact money and rates (SD-065).** The exact `Decimal`/`Money` arithmetic over T10's types, owned here (T10 declares the types only): bounded exact decimal arithmetic with currency, immutable source precision and explicit rounding; unsupported conversions and malformed values rejected with a typed error. (REQ-OBS-301)
3. **`UsageRecord` normalization and provenance (SD-065).** Inclusive input and cache-TTL classes normalized without double counting, raw mappings preserved and unknown inclusion kept; observation channel, basis, scope, accumulation, coverage, native or hosted source and original charge identity kept orthogonal in one canonical record. The output/reasoning-overlap clause is the later slice (Amendment 1, A-18). (REQ-OBS-302, REQ-OBS-303)
4. **The purpose domain.** The closed purpose-tag set over every model call, including tool, compaction and judge; compaction usage charged without strategy steps; per-tier and per-source estimates with residuals. (REQ-OBS-304, REQ-POS-1113)
5. **Valuations kept apart.** Provider-reported, price-estimated and billed valuations separate from enforcement charges and holds; zero new served spend allowed only with original-charge provenance and a no-new-call proof. (REQ-OBS-305)
6. **Timing intervals.** Distinct monotonic queue, first-protocol-chunk, first-text, terminal-response, approval and active-resource intervals; missing timing never inferred as zero, overlapping clocks never summed. (REQ-OBS-328)
7. **Request-parameter provenance.** The C0 request parameters, endpoint and `firstChunkMs` provenance kept as bounded metadata; content-derived labels and strings and raw receipts handled as captured content through T33's model (Q-48). (REQ-OBS-329)
8. **Placement and kit cases.** All functions in `contracts`, pure and I/O-free, re-exported by `budget`; budget kit cases for T43's kit.

## Out of scope

- The type declarations (`Value<T>`, `Decimal`, `Money`, `UsageRecord`, PriceRecord) and their type-level checks (dimension typing; unknown never serialised as `0`): T10. Anthropic stop, error and usage mapping from raw responses, price and cost records and `priceCall`: T35.
- `BudgetMeter` and `AccountingJournal`: T36. The admission bound, `ExecutionGuard`, and the budget kit and docs page: T43. The model client and backends: T44, T45. The summariser role: T76. Measurement records: T86. Each consumes SD-065.
- Later slices: REQ-OBS-302's output/reasoning-overlap clause (C1, Amendment 1, A-18).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-06 (T116, 1b, at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — Each value state is constructed and distinguished by type; an absent or suspect usage field yields `missing` or `unknown` with its evidence, never `0`, and summing a known with an unknown value yields unknown: a fold over values containing an unknown yields unknown, never a number (property test). (REQ-OBS-300) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Decimal and money vectors, including golden values that binary floating point would round: exact results at the stated precision, a runtime guard refusing arithmetic across different T10 dimensions, rounding only where explicitly requested, a currency mismatch or unsupported conversion rejected, and a malformed decimal rejected with a typed error. The same vectors and guard test [REQ-ARCH-212](../2_canonical_spec.md#req-req-arch-212)'s exact-arithmetic clause, which T10 stamps and records as owed here (T10 AC2a); at close this ticket closes T10's `DEFERRALS.md` row for that clause. (REQ-OBS-301; REQ-ARCH-212's exact-arithmetic clause) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Normalization vectors over inclusive input and cache-TTL classes count each token once, keep the raw mapping, and keep an unknown inclusion unknown; each provenance field varies independently in one record. REQ-OBS-302's output/reasoning-overlap clause is Amendment 1's later slice (A-18) and is not built; the row closes on its other clauses and stays in GATE-LIVE-0's spine count. (REQ-OBS-302, REQ-OBS-303) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The purpose domain is closed: a call without a purpose tag, or with one outside the set, is rejected; compaction usage is charged with no strategy step; estimates carry per-tier and per-source residuals. The PR records the SR-11 superseded clause (REQ-POS-1113 against REQ-OBS-304, the purposes "review" and "curation") with both ids. (REQ-OBS-304, REQ-POS-1113) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Reported, estimated and billed valuations stay separate fields and never feed an enforcement charge or hold; a zero-spend record without original-charge provenance and a no-new-call proof is rejected. (REQ-OBS-305) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Interval vectors: each interval kind is kept distinct; a missing interval stays missing; two overlapping clocks are never summed into a total. (REQ-OBS-328) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Request parameters, endpoint and `firstChunkMs` provenance are retained within the metadata bound; a content-derived label or raw receipt is routed to captured content and never kept inline. (REQ-OBS-329) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Placement: the functions sit in `contracts`, a static check finds no I/O or non-TypeBox runtime import in them, and `budget` re-exports them unchanged. (REQ-OBS-303) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-OBS-300, -301, -302, -303, -305, -328 and -329 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), REQ-OBS-302, -305, -328 and -329 being spine rows; REQ-OBS-304 and REQ-POS-1113 on LV-06 at GATE-LIVE-1 (T116, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — ADRs: SD-065. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-OBS-300
REQ-OBS-301
REQ-OBS-302
REQ-OBS-303
REQ-OBS-304
REQ-OBS-305
REQ-OBS-328
REQ-OBS-329
REQ-POS-1113

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`contracts` holds pure contract functions only, no I/O), **one ledger identity** (an unknown is typed, never reported as zero), **enforced safety by default** (captured content encrypted from the first write), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-065 Canonical accounting semantics as pure functions in contracts (normalization, provenance fields, purpose domain, timing intervals), the exact `Decimal`/`Money` arithmetic and the unknown-propagating `Value<T>` fold; types in F-4b, that is T10, which declares them only and keeps the type-level checks (consumers T35, T36, T43, T44, T45, T76, T86).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-033 (T10); SD-015 (T16); SD-062 (T33).
- **Anchors to re-confirm at build time:** T3:578–583, :606–607 (the row anchors); T3 Part T3-A; P9:604.
- **Open questions and gaps:**
  - Gap MAP-MC R4 (class 3): answered by OQ-20 and written as Amendment 1 item A-18 (R40): REQ-OBS-302's overlap clause is later (AC3), and the row stays in GATE-LIVE-0's 118; nothing is withheld.
  - SR-11 (design governs): REQ-POS-1113 against REQ-OBS-304 (AC4).
  - Placement in `contracts` rests on `package-graph.csv`'s "pure contract functions" (plan, confirmation revision 9); no decision logic enters `contracts`.
