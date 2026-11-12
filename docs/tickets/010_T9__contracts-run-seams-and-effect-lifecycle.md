# T9 — contracts/run seams and effect lifecycle

- **Sequence:** 10 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T5, T6
- **Run:** `implement-spec spec=docs/tickets/010_T9__contracts-run-seams-and-effect-lifecycle.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 820 changed lines excl. generated/fixtures

## Goal

Declare in `contracts/run` the Run-plane seams and the effect lifecycle that the ledger, effects and kernel later implement: `EventSink`, `LedgerReader`, `RunWriter`, `RunLease`, `StoreCapabilities`/`StoreProfile`/`JournalLimits`, `ClosureProfile` with its pure admission evaluator, operation receipts, the effect classes and modes with K3's `EffectSpec` extended by probes, compensation and `absenceSafe`, the pure idempotency-key derivation, `StopEvidence` and `ComputeFence`. Types and pure functions only; every C0 slice, no later one.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-202](../2_canonical_spec.md#req-req-arch-202), [REQ-ARCH-209](../2_canonical_spec.md#req-req-arch-209), [REQ-ARCH-800](../2_canonical_spec.md#req-req-arch-800), [REQ-ARCH-905](../2_canonical_spec.md#req-req-arch-905)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-153](../2_canonical_spec.md#req-req-dx-153)
- **Spec sections:** [§2.9](../2_canonical_spec.md#s2-9) (StoreProfile and ClosureProfile admission); [§2.5](../2_canonical_spec.md#s2-5) and [§2.6](../2_canonical_spec.md#s2-6) (separate durable facts; streams and transaction domains); [§2.7](../2_canonical_spec.md#s2-7) (control, effect and data flows); [§4.1](../2_canonical_spec.md#s4-1) responsibility paragraph (the seam list and the `run` subpath).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - U1:1401 (`docs/design/U1_sdk_packages.md`)
  - X1:876, :883 (`docs/design/X1_ontology_convergence.md`)
  - X2:892 (`docs/design/X2_scenario_walks.md`)
  - X3:1651 (`docs/design/X3_architecture_and_g2_readout.md`)
  - X1 §3 operations and receipts, X1:123–170; X1 §5 effects, stop evidence and recovery, X1:252–338; X1 §6 accounting and bounded closure, X1:339–423 (`docs/design/X1_ontology_convergence.md`)
  - X3 §5.1 StoreProfile, X3:309–378; X3 §5.2 ClosureProfile admission, X3:379–427 (`docs/design/X3_architecture_and_g2_readout.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024 schema pipeline, SD-026 identity and ref types); T5 (the envelope and outcomes these seams carry); T6 (SD-158 declaration census, which every type here must pass).

## In scope — deliverables

1. **Run seam types (SD-031).** `EventSink` (a borrowed append capability), `LedgerReader`, `RunWriter` (the fenced lifecycle), `RunLease`, and `StoreCapabilities`/`StoreProfile`/`JournalLimits`, with the typed refusal shape for an incapable store; operation receipts that keep request acceptance, effect performance and observed stop as separate durable facts, never inferring one from another. (REQ-ARCH-800, REQ-ARCH-202)
2. **Operation lookup rule (C0 slice).** The receipt and lookup types under which a durable operation is looked up before mutable terminal state, an accepted request stays accepted, a request-digest conflict refuses, current disclosure is separate and an absent record is never definitive. (REQ-ARCH-202)
3. **ClosureProfile and its evaluator.** The `ClosureProfile` type and a pure evaluator that admits a parallel or durable feature only when its computed worst-case closure fits the selected store's protected reserve and journal limits, and otherwise returns a typed refusal; serialized maxima are taken from the generated schemas, not fixed by hand. (REQ-ARCH-905, C0 slice)
4. **Effect lifecycle (SD-032).** The five effect classes; natural, key and precondition modes; `awaiting_input`; `EffectSpec` extended by probes, compensation from key or snapshot and `absenceSafe`; the holder-generation and release-proof fields; the rule that a deadline is never a stop; `StopEvidence` and `ComputeFence`; and the idempotency-key derivation exported as a pure function. (REQ-ARCH-209, REQ-DX-153)

## Out of scope

- Any implementation of these seams: the ledger store and commit groups (T23, T24, T25), delivery primitives and recovery plans (T28), the EffectGate (T37), the kernel's admission call site (T64).
- Accounting, pricing, budget and compute types: T10. Authority seam types: T11. Model and component seams: T12. Harness control types, including the execution envelope: T13.
- The later slices (C1, C2) of REQ-ARCH-202, -209 and -905: children, controllers and waves.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-04 HOST-04d (T115, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Each seam type has one TypeBox source and a committed generated schema, passes T6's declaration census and sits in the `run` subpath; `RunWriter` and `EventSink` are distinct types, so a borrowed append capability cannot be used as the fenced writer (type test). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Receipt fixtures show acceptance, performance and stop as three separate records, and a type test fails if a receipt type derives one of them from another. (REQ-ARCH-800) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Table tests of the lookup rule: a durable operation is found before mutable terminal state; an accepted request stays accepted; a second request with a different digest under one key refuses; disclosure is read separately; an absent record yields an explicit not-definitive value. (REQ-ARCH-202) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The evaluator admits a closure that fits the reserve and journal limits and refuses one that does not, with a typed reason, over a property-test grid of closures and store profiles; it is pure (same input, same output, no I/O). (REQ-ARCH-905) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Effect lifecycle fixtures cover the five classes, the three modes, `awaiting_input`, compensation from key and from snapshot, and `absenceSafe`; a type or schema check rejects a stop derived from a deadline; the idempotency-key derivation is pure and stable under golden vectors. (REQ-ARCH-209, REQ-DX-153) *(deterministic · layer: fixture-verified)*
- [ ] AC5a — Deliverable 4's holder-generation and release-proof fields: an effect-lifecycle fixture carrying the observed holder generation and a key release proof validates, and one that omits either field, or carries a release without its proof, fails the schema check with a typed reason (the C0 slice only). (REQ-ARCH-209) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — These types join the `contracts` S0 cases (T7's stage). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-209 and -800 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-905 on LV-01 (T101, three cases; T121, all cases); REQ-ARCH-202 on LV-04 HOST-04d at GATE-LIVE-1 (T115), bound to that composed run's build and stores; REQ-DX-153 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-202
REQ-ARCH-209
REQ-ARCH-800
REQ-ARCH-905
REQ-DX-153

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (separate facts; state durable before visible; unknown typed), **library of parts** (the `contracts` rule; `RunWriter` never handed to an untrusted renderer), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-031 run seam types including `StoreProfile`/`JournalLimits` and `ClosureProfile` with its evaluator; SD-032 effect lifecycle types (classes, `EffectSpec`, idempotency key, `StopEvidence`, `OperationReceipt`, `ComputeFence`).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-158 (T6).
- **Anchors to re-confirm at build time:** X1:876, :883; X2:892; X3:1651; U1:1401; X3 §5.1–§5.2; K3's `EffectSpec` as the U1 row cites it.
- **Open questions and gaps:**
  - Gap MAP-F G-1 (class 2): the evaluator is the contract; its C0 caller is the kernel's run admission (C0 spawns zero), and T64 records the call site as an ADR.
  - §2.9 notes that exact serialized maxima wait for generated schemas (OBS-T3-002, a round-1 obligation): the evaluator reads them from T3's generated schemas; if a maximum has no generated source when this ticket runs, open a `DEFERRALS.md` row naming OBS-T3-002 rather than fixing a value.
  - No open question touches this ticket.
