# T39 — In-doubt recovery procedure

- **Sequence:** 40 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T36, T37
- **Run:** `implement-spec spec=docs/tickets/040_T39__in-doubt-recovery-procedure.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1040 changed lines excl. generated/fixtures

## Goal

Implement `EffectGate.recover`, the one procedure that resolves in-doubt effects after a crash or takeover. Its order is fixed: acquire the run, fence compute, fold, act on each effect's state per its recorded plan, then report. It re-dispatches an at-most-once effect only on evidence that the attempt did not apply, taken after an observed stop. It applies the per-boundary `unknown` policy with `repeatOf`. It keeps the idempotency keys and the unknown-delivery reservations across waking, and never infers an outcome from an absent event.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-801](../2_canonical_spec.md#req-req-arch-801), [REQ-ARCH-919](../2_canonical_spec.md#req-req-arch-919)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-POS-901](../2_canonical_spec.md#req-req-pos-901)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-802](../2_canonical_spec.md#req-req-pos-802), [REQ-RUN-313](../2_canonical_spec.md#req-req-run-313), [REQ-RUN-314](../2_canonical_spec.md#req-req-run-314), [REQ-RUN-315](../2_canonical_spec.md#req-req-run-315), [REQ-RUN-333](../2_canonical_spec.md#req-req-run-333), [REQ-RUN-340](../2_canonical_spec.md#req-req-run-340), [REQ-RUN-607](../2_canonical_spec.md#req-req-run-607), [REQ-RUN-608](../2_canonical_spec.md#req-req-run-608), [REQ-SEC-717](../2_canonical_spec.md#req-req-sec-717)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table (recovery and resume); [§2.10](../2_canonical_spec.md#s2-10) ADR-06 and ADR-08 (fencing and the elapsed-deadline rule).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P1r1:206 (`docs/research/P1r1_mastra_evented_persistence.md`)
  - P7:675 (`docs/research/P7_ts_durable_runtimes.md`)
  - R3:1098, :1099, :1100, :1120, :1127 (`docs/design/R3_effect_transaction_model.md`)
  - R5:774, :775 (`docs/design/R5_scheduling_triggers.md`)
  - S5:466 (`docs/design/S5_injection_ifc.md`)
  - X2:893 (`docs/design/X2_scenario_walks.md`)
  - X3:1665 (`docs/design/X3_architecture_and_g2_readout.md`)
  - R3 Part A, the recovery procedure and the (class × state) action table: R3:548, :554, :563, :569 (`docs/design/R3_effect_transaction_model.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T9 (SD-032: the effect classes and idempotency modes, the pure idempotency-key derivation, `StopEvidence`, `OperationReceipt`, `ComputeFence`); T13 (SD-194: the revalidate seam type); T25 (SD-061: lease and takeover); T28 (SD-067: REQ-RUN-320/-321's key input and exclusion rule over T9's derivation, and `RecoveryPlan`); T36 (SD-066: the meter whose reservations recovery keeps); T37 (SD-068: the EffectGate and its fold).

## In scope — deliverables

1. **One resume procedure.** The ordered steps of REQ-RUN-340; `unknown` appended by recovery only when the recorded plan offers no definite action, never inferred from absence; outcomes committed before any downstream notification and a committed step never re-executed; the interrupted effect (name, attempt) exposed on resume with its stable key. (REQ-RUN-340, REQ-POS-901, REQ-POS-802)
2. **Per-class recovery order.** The recorded plan's order across the effect classes as REQ-RUN-313 lists it, C0 slice only. (REQ-RUN-313)
3. **Stop before recovery.** REQ-RUN-333's same-host stop of the previous holder's executions, taken after a takeover through the `ComputeFence` seam (T9's type, with fakes here) and recorded as stop evidence before any in-doubt effect is recovered; REQ-ARCH-919's rule that cooperative cancellation is not fencing, with its quarantine; REQ-RUN-607's retained uncertainty. (REQ-RUN-333, REQ-ARCH-919, REQ-RUN-607)
4. **At-most-once re-dispatch.** A `compensable` or `irreversible` effect re-dispatched only on determinate not-applied evidence from a read-your-writes probe taken after fencing; a lost irreversible outcome settles `unknown` or held, never re-dispatched and never released on absence, cooperative cancel or deadline expiry; re-dispatch goes through the injected revalidate seam (implemented by T63). (REQ-RUN-314, REQ-ARCH-801)
5. **`unknown` policy and `repeatOf`.** Per-boundary `surface` (default) and `fail`; `ask` is C1 and refused at C0 with a typed reason; a later proposal matching an unresolved `unknown` effect's tool and argument digest carries `repeatOf` to the decision point. (REQ-RUN-315)
6. **Waking and reservations.** Waking preserves each effect's ledger idempotency key and class-specific recovery and never treats a delivery receipt as proof of exactly-once; unknown-delivery reservations are kept, and blind irreversible resend or refund, or a protected success closure after an ambiguous handoff, is refused. (REQ-RUN-608, REQ-SEC-717)
7. **`RecoveryReport` (SD-072).** The report shape, the (class × state) action table and the stop-evidence requirement, for T40, T41, T73 and T78. Effects kit cases for T73's kit.

## Out of scope

- The recorded-argument digest on re-dispatch, unacknowledged stops, the attempt cap and `crash_loop`, never-dispatched settlement, cancel re-reads, run-close settlement and the recovery stream: T40.
- The Resumer's API, refusals and code-identity pinning: T41. The revalidate implementation: T63. The local process-group `ComputeFence` implementation: T61 (SD-097); this ticket uses only T9's seam with fakes, and T46 keeps only the seam or fake.
- Later slices: remote fenced sessions (C1), the `ask` policy (C1), engine recovery (C2), automatic waking (C2), and REQ-ARCH-919's and REQ-RUN-313's later slices as their source notes state (hand-off §5.1).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A recovery trace over a fixture store shows the five REQ-RUN-340 steps in order (a test fails on any reordering); no `unknown` is written while the plan still offers a definite action; deleting an event never yields an inferred `unknown`. (REQ-RUN-340) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A step whose outcome is committed is never re-executed on recovery; a downstream notifier sees nothing before the outcome commits; a resumed run exposes the interrupted effect's name and attempt with an idempotency key identical across attempts and replays. (REQ-POS-901, REQ-POS-802) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — For one in-doubt effect of each class, recovery takes the action the plan records, in the REQ-RUN-313 order (table-driven test over the action table). (REQ-RUN-313) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — After a takeover recovery begins only after the fence's stop evidence is recorded; a fence that offers only cooperative cancel quarantines irreversible and compensable recovery and records why; an elapsed cooperative deadline leaves the effect uncertain. (REQ-RUN-333, REQ-ARCH-919, REQ-RUN-607) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An irreversible effect with a lost outcome settles `unknown` or held and is never re-dispatched, and its reservation is not released, under absence, cooperative cancel or deadline expiry; a compensable effect is re-dispatched only after a determinate not-applied probe taken after fencing, and through the revalidate seam (a fake seam that refuses blocks it). (REQ-RUN-314, REQ-ARCH-801) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `surface` and `fail` behave per REQ-RUN-315, with `fail` ending `failed/unresolved_effects`; `ask` is refused with a typed reason at C0; a matching later proposal reaches the decision point carrying `repeatOf`. (REQ-RUN-315) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Across a wake, each effect keeps its key and its class-specific recovery; a delivery receipt does not settle an effect as applied; after an ambiguous handoff the unknown-delivery reservation stays and an irreversible resend, refund or protected success closure is refused. (REQ-RUN-608, REQ-SEC-717) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-801, -919, REQ-POS-802, -901, REQ-RUN-313, -314, -315, -333, -340, -607, -608 and REQ-SEC-717 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-RUN-333 with its INJ-02e condition. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADR: SD-072. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-801
REQ-ARCH-919
REQ-POS-802
REQ-POS-901
REQ-RUN-313
REQ-RUN-314
REQ-RUN-315
REQ-RUN-333
REQ-RUN-340
REQ-RUN-607
REQ-RUN-608
REQ-SEC-717

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority: re-dispatch goes through revalidation), **one ledger identity** (unknown is typed and never fabricated; accepted, performed and stopped are separate facts), **live-first acceptance**, **library of parts** (the fence is a seam that `effects` consumes), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-072 RecoveryReport, (class x state) action table, stop-evidence requirement.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-032 (T9); SD-194 (T13); SD-015 (T16); SD-061 (T25); SD-067 (T28); SD-066 (T36); SD-068 (T37).
- **Anchors to re-confirm at build time:** R3:1097–1127 (the row anchors); R3 Part A's action table; R5:774–775; X2:893; X3:1665; S5:466; P1r1:206; P7:675; ADR-08.
- **Open questions and gaps:** none of the plan's open questions withholds a row here; every row has its condition on LV-02 as written.
