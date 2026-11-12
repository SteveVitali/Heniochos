# T37 — EffectGate

- **Sequence:** 38 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T25, T28, T33
- **Run:** `implement-spec spec=docs/tickets/038_T37__effectgate.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Build the `effects` EffectGate for C0, the one path by which an agent's proposed action becomes a durable effect. `begin` commits the intent together with its decision, and a deny settles in the same group. `dispatch` writes the attempt's marker after the lease and cancellation re-checks, with edit pre-images. Each effect gets a single `settle` and a single `resolve`. The gate folds the effect state, carries content by reference, enforces the partial unique indexes, and makes outcomes visible only after settle. It also states the marker-transaction hook through which approval stage C commits in the same transaction (ADR-06).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-103](../2_canonical_spec.md#req-req-arch-103)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-505](../2_canonical_spec.md#req-req-pos-505)
  - [§5.1](../2_canonical_spec.md#s5-1): [REQ-RUN-102](../2_canonical_spec.md#req-req-run-102)
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-806](../2_canonical_spec.md#req-req-pos-806), [REQ-POS-808](../2_canonical_spec.md#req-req-pos-808), [REQ-RUN-300](../2_canonical_spec.md#req-req-run-300), [REQ-RUN-301](../2_canonical_spec.md#req-req-run-301), [REQ-RUN-302](../2_canonical_spec.md#req-req-run-302), [REQ-RUN-303](../2_canonical_spec.md#req-req-run-303), [REQ-RUN-305](../2_canonical_spec.md#req-req-run-305), [REQ-RUN-328](../2_canonical_spec.md#req-req-run-328), [REQ-RUN-332](../2_canonical_spec.md#req-req-run-332), [REQ-RUN-334](../2_canonical_spec.md#req-req-run-334), [REQ-RUN-355](../2_canonical_spec.md#req-req-run-355), [REQ-RUN-356](../2_canonical_spec.md#req-req-run-356)
  - the design row of AC5a's SR-11 record (T39's row, read only): [REQ-RUN-315](../2_canonical_spec.md#req-req-run-315)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table; [§2.5](../2_canonical_spec.md#s2-5) invariants 1–2 (current authority) and [§2.8](../2_canonical_spec.md#s2-8) (complete mediation); [§2.10](../2_canonical_spec.md#s2-10) ADR-06 (lease, fence and the marker transaction).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:749 (`docs/design/A3_ontology_seed.md`)
  - P5:708 (`docs/research/P5_batteries_harness_libraries.md`)
  - P7:679, :681 (`docs/research/P7_ts_durable_runtimes.md`)
  - R1:841 (`docs/research/R1_ledger_prior_art.md`)
  - R3:1083, :1084, :1085, :1086, :1088, :1113, :1119, :1121, :1138, :1139 (`docs/design/R3_effect_transaction_model.md`)
  - R3 Part A, the EffectGate: R3:327, :345, :358, :387, :460, :480, :497, :531 (`docs/design/R3_effect_transaction_model.md`)
  - R3:631, the `surface` unknown policy (AC5a)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-808; AC5a's REQ-POS-505 record).
- **Earlier tickets:** T9 (SD-031, SD-032: run seams and effect lifecycle types, including the effect classes and idempotency modes and the pure idempotency-key derivation); T11 (SD-035: `DecisionPoint` and the approval-continuation schema); T21 (SD-055: the kind registry runtime); T23 (SD-057: commit groups and streams); T25 (SD-061: `RunLease` and the fence); T28 (SD-067: REQ-RUN-320/-321's key input and exclusion rule over T9's derivation, and `RecoveryPlan`); T33 (SD-062: `ArtifactRef` and content payloads).

## In scope — deliverables

1. **`begin`.** Every tool call that passes intake becomes an effect with a run-local ordinal, decided by the one decision point before dispatch; the intent commits with its decision; a deny settles in the same group; the `pure` fast path as REQ-RUN-305 states it; every call that passes intake journaled, with no opt-out path (REQ-POS-808's per-tool opt-out clause is superseded by REQ-RUN-300, SR-11). (REQ-ARCH-103, REQ-RUN-300, REQ-RUN-305, REQ-POS-808)
2. **`dispatch`.** The dispatch marker `effects.effect.dispatched{attempt, fence}` durable before each attempt's external action, as its own commit or folded per REQ-RUN-301; lease and cancellation re-checks before it; a writer with under a third of its lease left renews first or does not dispatch; edit pre-images captured on the marker as content. (REQ-RUN-301, REQ-RUN-328, REQ-RUN-334)
3. **Settle, resolve and the fold.** The six `effects` kinds (C0 writes four; `accepted` and `input_required` are C1); single `settle` and `resolve`; the effect-state fold; an intent without an outcome surfaced as `unknown`, never re-dispatched when an outcome is durable; visibility of an outcome only after its settle commits; on resume, an unresolved effect dispatched again only through T39's recovery procedure, under REQ-RUN-315's `surface` default (AC5a). (REQ-RUN-102, REQ-RUN-302, REQ-RUN-303, REQ-POS-505)
4. **Lease loss.** A writer that loses its lease stops as REQ-RUN-332 states: no new marker, cooperative then hard abort of in-flight attempts, the typed stop, nothing appended after. (REQ-RUN-332)
5. **Payloads and indexes.** Captured content by reference with keyed argument digests; `mediation: 'reconstructed'` on recovery-written settles; the partial unique indexes on `dispatched`, `settled` and `resolved`, with the approval round fixed at 0 at C0. (REQ-RUN-355, REQ-RUN-356)
6. **Re-check at dispatch of an approved call.** Current policy re-evaluated, the input re-validated against the tool schema, and execution refused when the call's canonical digest differs from the approved one; no matching rule denies. The gate calls the decision point; the approval stages are T57, T58 and T63. (REQ-POS-806)
7. **The marker-transaction hook (SD-196).** The typed hook through which approval stage C commits inside the dispatch marker's transaction (ADR-06), for T58 to consume. Effects kit cases for T73's kit.

## Out of scope

- The delivery table, `RecoveryPlan` and REQ-RUN-320/-321's key input and exclusion rule: T28 (SD-067). The pure idempotency-key derivation and the class and mode types: T9 (SD-032). The lease record and takeover: T25.
- Projections, replay modes and `inspect`: T38. In-doubt recovery and run-close settlement: T39, T40. The Resumer: T41.
- `decide` and its record: T55. Approval stages A, B and C: T57, T58; resume-time authority: T63.
- The effects kit and crash matrix: T73. Kernel use of the gate: T51.
- Later slices: the `accepted` and `input_required` kinds and the round-keyed `dispatched` index with its migration (C1), and REQ-RUN-302's and REQ-RUN-328's C1 slices as their source notes state (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — A fake decision point that is never called blocks every dispatch (no external action observed); intent and decision commit in one group; a deny produces intent, decision and settle in that group and no dispatch; a `pure` effect alone commits in one group, and one spanning another effect records its intent first. (REQ-ARCH-103, REQ-RUN-300, REQ-RUN-305) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every tool call that passes intake is journaled as an effect, and no opt-out path exists: a fixture over every registered tool finds each call journaled, and a static check finds no setting, flag or API that runs a tool outside the journal. The PR records the SR-11 superseded clause (REQ-POS-808's per-tool journal opt-out, against REQ-RUN-300, the design governs) with both ids. (REQ-POS-808, REQ-RUN-300) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — For each class and precondition case in REQ-RUN-301, the marker is its own commit or folded as required, written after the lease and cancel re-checks and before the external action (a fake action asserts the marker is durable when it runs); a renewal failure in the last third of the lease prevents the marker for an at-most-once effect. (REQ-RUN-301, REQ-RUN-334) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — An edit's pre-image is stored as content on its marker and is never applied automatically to a settled edit (no code path outside explicit undo, rewind or opt-in cancel compensation reads it). (REQ-RUN-328) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The fold over every C0 kind sequence gives the expected effect state; an intent with no outcome is `unknown`; an effect with a durable outcome is never dispatched again; a subscriber, the next request builder and the strategy see an outcome only after its settle commits. (REQ-RUN-102, REQ-RUN-302, REQ-RUN-303, REQ-POS-505) *(deterministic · layer: fixture-verified)*
- [ ] AC5a — REQ-POS-505's default resume: after a crash between an intent's marker and its outcome, a resume through the gate with the default policy folds the effect to `unknown` and writes no new marker and no external action for it outside T39's recovery procedure. REQ-POS-505's clause that default resume refuses to cross unresolved effects conflicts with REQ-RUN-315's `surface` default, under which the call is answered with a typed `unknown` and the run continues (R3:631); the design row governs, and the PR records the SR-11 superseded clause with both ids. The superseded clause is not stricter on a safety point, so SR-11's exception does not apply: both paths prevent re-dispatch without evidence and authority (REQ-POS-505; REQ-RUN-315 and R3:631). (REQ-POS-505) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — With the lease revoked mid-attempt, the writer writes no further marker, aborts the attempt cooperatively then hard, ends with `superseded` or `ledger_unavailable`, and any later append is refused. (REQ-RUN-332) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Payloads hold `ArtifactRef`s only (a byte scan finds no inline captured content), argument digests are keyed, and recovery-written settles carry `mediation: 'reconstructed'`; a second `dispatched` for the same (run, effect, attempt), or a second `settled` or `resolved`, is refused by the store index on memory and SQLite. (REQ-RUN-355, REQ-RUN-356) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Dispatching an approved call whose canonical digest or schema validation differs from the approval, or whose current policy has no matching rule, is refused with a typed reason. (REQ-POS-806) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The SD-196 hook commits a fake stage-C record in the same transaction as the marker; a forced failure rolls back both. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-103, REQ-POS-808, REQ-RUN-300, -302, -303, -305 and -355 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-505, REQ-RUN-102, -301, -328, -332 and -356 on LV-02 (T103; T121); REQ-RUN-334 on LV-02, T121 only (GATE-LIVE-1, CELL-02d; never claimed at GATE-LIVE-0); REQ-POS-806 on LV-04 (T115, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-RUN-332 is observed on LV-02 by INJ-02k (the holder paused past expiry with an attempt in flight; GATE-LIVE-0 and GATE-LIVE-1), and REQ-RUN-334 by INJ-02h (a failed renewal in the last third of the lease, inside CELL-02d, GATE-LIVE-1 only). AC3 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T103 and T121 and recorded by this contract's leg-closure record AC. (REQ-RUN-332, REQ-RUN-334) *(deterministic · layer: fixture-verified)*
- [ ] AC12 — ADRs: SD-068 and SD-196. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-103
REQ-POS-505
REQ-POS-806
REQ-POS-808
REQ-RUN-102
REQ-RUN-300
REQ-RUN-301
REQ-RUN-302
REQ-RUN-303
REQ-RUN-305
REQ-RUN-328
REQ-RUN-332
REQ-RUN-334
REQ-RUN-355
REQ-RUN-356

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (current authority before each new action; complete mediation), **one ledger identity** (accepted, performed and stopped are separate facts; durable before visible), **reserved strings** (the `effects.*` kinds exactly as registered), **live-first acceptance**, **library of parts**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-068 EffectGate API, CG-1/CG-2 shaping, DispatchPermit, dispatch refusals, effect-state fold, EffectOutcome; SD-196 Marker-transaction hook for stage C (the C-fold hook, ADR-06).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-031, SD-032 (T9); SD-035 (T11); SD-015 (T16); SD-055 (T21); SD-057 (T23); SD-061 (T25); SD-067 (T28); SD-062 (T33).
- **Anchors to re-confirm at build time:** R3:1083–1138 (the row anchors); R3 Part A (the EffectGate interfaces); A3:749; P5:708; P7:679, :681; ADR-06.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-02k and INJ-02h for REQ-RUN-332 and REQ-RUN-334 (AC11); nothing in this ticket is withheld.
  - SR-11 (design governs): REQ-POS-808's per-tool opt-out clause against REQ-RUN-300; record both ids (AC2). REQ-POS-505's default-resume clause against REQ-RUN-315's `surface` default; record both ids (AC5a). The manifest's SR-11 list does not yet carry the second record.
