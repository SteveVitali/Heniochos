# T13 — contracts harness-control and flow types

- **Sequence:** 14 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T12
- **Run:** `implement-spec spec=docs/tickets/014_T13__contracts-harness-control-and-flow-types.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Declare in `contracts` the harness-control and flow types that the kernel, strategies, context, tools, budget and authority share, so that no Run or Harness part has to import another to agree on them: directives, `ControlStrategy` and `StrategyBinding`, terminal and turn outcomes with their reason and cause enumerations, `ExecutionEnvelopePolicy`/`BudgetVector` with its `RetryPolicy` and the `decideRetry` contract in one declaration site, the `CallOutcome` closed set with rejection codes and the guard-counter mapping, `AssemblyRecord` and segment metadata, final-output, concurrency-classification and stop-kind types, lineage-qualified handles and reveal types, the label type with its pure joins, and the revalidate and start-up/resume-gate seam types. Types and pure joins only; C0 slices only.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-215](../2_canonical_spec.md#req-req-arch-215), [REQ-ARCH-216](../2_canonical_spec.md#req-req-arch-216)
- **Spec sections:** [§2.7](../2_canonical_spec.md#s2-7) (control, effect and data flows); [§9.6](../2_canonical_spec.md#s9-6) and [§9.1](../2_canonical_spec.md#s9-1) section text above their tables (what the kernel and context implement over these types); [Appendix D.2](../2_canonical_spec.md#appx-d) (the `run.*` and `turn.outcome@1` reserved domains).
- **Registry artifact:** `docs/design/X1_artifacts/reserved-values.csv`, the `run.terminal@1`, `run.cause@1`, `run.driver-stop@1`, `run.completed-reason@1`, `run.failed-reason@1`, `run.refusal-reason@1`, `turn.outcome@1` and `model.error@1` rows only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - X1:889, :890 (`docs/design/X1_ontology_convergence.md`)
  - K1 `ExecutionEnvelopePolicy` and `RetryPolicy`, K1:706–721 (`docs/design/K1_loop_control_envelope.md`); U1:593 (`docs/design/U1_sdk_packages.md`)
  - X1 §8 context, tools, verification and model contracts, X1:479–554 (`docs/design/X1_ontology_convergence.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T5 (SD-028 the REQ-ARCH-122 run-outcome set, which `run.terminal@1` is typed over); T10 (SD-033 accounting types the envelope carries); T12 (SD-039 `ModelErrorClass@1`, which `RetryPolicy.retryable` ranges over; the `ContextControl` C0 subset).

## In scope — deliverables

1. **Loop control types (SD-042).** `Directive`, `ControlStrategy`, `StrategyBinding`, `run.terminal@1` typed over T5's REQ-ARCH-122 run-outcome set (consumed, not redeclared), turn outcomes, and the terminal reason and cause enumerations, each equal to its registered domain.
2. **Envelope and retry (SD-191).** `ExecutionEnvelopePolicy` and `BudgetVector` with `RetryPolicy` and the `decideRetry` contract in one `contracts` declaration site, `RetryPolicy.retryable` typed over `ModelErrorClass@1`.
3. **Call and assembly types (SD-178, SD-179, SD-180).** The `CallOutcome` closed set with its rejection codes and the guard-counter mapping; `AssemblyRecord` and segment metadata; the final-output, concurrency-classification and stop-kind types.
4. **Handles, reveal and labels (SD-038).** Lineage-qualified handles with exact item plus epoch or head, encrypted labels, the label type with its pure joins and `untrustedSinceTrustedInput`; the reveal types (prebound bytes only), with new behaviour requiring recompilation and revocation only narrowing; the rewind types that admit only a complete effect receipt and principal-input removal; the C0 typing of memory copy and CAS as atomic and of a selected import as inert, with complete loss and no secret copy. Each to its C0 slice. (REQ-ARCH-215, REQ-ARCH-216)
5. **Authority-flow seams (SD-194, SD-195).** The revalidate seam type (re-dispatch, resume, compensation) and the injected start-up and resume-gate seam type.

## Out of scope

- The model seam, `ModelError` and `ModelErrorClass@1`, `ContextControl`, `TaskContract` and the component model: T12 (consumed).
- The REQ-ARCH-122 run-outcome set: T5 (SD-028; consumed by `run.terminal@1`, never redeclared here).
- Accounting and pricing types: T10. Authority decision and approval schemas: T11.
- Implementations: the kernel loop and its retry decisions (T51, T64, T65), context assembly and compaction (T66, T67, T75), labels and flow facts at runtime (T70), revalidation and resume-time authority (T63), the start-up sweep (T42).
- The later slices (C1, C2) of REQ-ARCH-215 (the `ContextControl` C1 extension) and REQ-ARCH-216 (memory and import behaviour beyond C0).
- The live closures: LV-06 (T116, 1b) and LV-07 (T117, 1b).

## Acceptance criteria

- [ ] AC1 — Each enumeration declared here equals its registered domain in `reserved-values.csv` (a generated-versus-registry test fails on any extra or missing member); `run.terminal@1` is typed over T5's run-outcome set, imported from T5's declaration site, and declares no member of its own (a test fails if the set is redeclared here); `Directive`, `ControlStrategy` and `StrategyBinding` have one TypeBox source each. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `ExecutionEnvelopePolicy`, `BudgetVector` and `RetryPolicy` have exactly one declaration site (T6 census); `RetryPolicy.retryable` rejects a value outside `ModelErrorClass@1` (type and schema test); `decideRetry`'s contract type is exported. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `CallOutcome` is a closed set: an unknown member fails `Check`; each rejection code maps to exactly one guard counter (table test over the mapping). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — `AssemblyRecord`, segment metadata and the final-output, concurrency-classification and stop-kind types validate their fixtures and reject an unknown kind. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A handle without lineage, or without its exact item and epoch or head, fails validation; a label fixture is encrypted at rest in its record shape; the label joins are pure and monotone (property test: joining with an untrusted input never yields a more trusted label). (REQ-ARCH-215) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A rewind fixture without a complete effect receipt, or removing anything but principal input, fails validation. (REQ-ARCH-215) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A reveal value carries only prebound bytes; a behaviour change type requires a recompilation marker; a revocation value can only narrow a prior grant (type test); a selected-import value is inert, records complete loss and has no field that can carry a secret. (REQ-ARCH-216) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The revalidate and start-up/resume-gate seam types are exported and injected (no default implementation in `contracts`); all these types join the `contracts` S0 cases. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-216 on LV-07 at GATE-LIVE-1 (T117, 1b). REQ-ARCH-215 owes no LV-06 closure: it is decided at round-1 exit and recorded unscorable on LV-06 (AC10). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Recall residual (OQ-02, Mixed; [§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-ARCH-215 is one of the ten rows §3.4.2 leaves undefined on their legs and decides at round-1 exit, beside REQ-SEC-435's OQ-10 cell (Amendment 1 with its 2026-11-12 erratum; class d, not definable at C0). Its LV-06 conditions (rewind and omit edits; refusal when no window resolves; an off-template summary; a redaction a summary covers) stay unscorable on LV-06 and are never reported passed; round-1 exit decides the row by a per-leg REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)), and it is no funded cell. The PR and `BUILD_INDEX.md` row say so. *(deterministic · layer: engineered)*
- [ ] AC11 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-215
REQ-ARCH-216

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (the runtime/harness seam; harness parts rebuilt from Run-plane facts), **enforced safety by default** (current authority; history and imports never confer it), **reserved strings**, **secrets**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-038 the label type and joins with `untrustedSinceTrustedInput`; SD-042 directives, strategies, turn outcomes, the terminal reason and cause enumerations, and `run.terminal@1` over T5's run-outcome set, which it does not redeclare; SD-178 the `CallOutcome` closed set, rejection codes and guard-counter mapping; SD-179 `AssemblyRecord` and segment metadata; SD-180 final-output, concurrency-classification and stop-kind types; SD-191 `ExecutionEnvelopePolicy`/`BudgetVector` with `RetryPolicy` and `decideRetry`; SD-194 the revalidate seam type; SD-195 the start-up and resume-gate seam type.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-028 (T5: the REQ-ARCH-122 run-outcome set); SD-033 (T10); SD-039 (T12).
- **Anchors to re-confirm at build time:** X1:889–890 and X1 §8; K1:706–721; U1:593; the reserved-value domains listed in Load.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): REQ-ARCH-215 stays undefined on LV-06 (not definable at C0) and is decided at round-1 exit (AC10); the fixture ACs proceed.
  - The label type and joins were re-owned here from the authority plane to break an ordering loop (gap MAP-AUTH R8 records the earlier placement).
