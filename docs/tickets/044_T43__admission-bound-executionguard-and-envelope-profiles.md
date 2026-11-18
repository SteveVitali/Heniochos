# T43 — Admission bound, ExecutionGuard and envelope profiles

- **Sequence:** 44 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T35, T36
- **Run:** `implement-spec spec=docs/tickets/044_T43__admission-bound-executionguard-and-envelope-profiles.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1210 changed lines excl. generated/fixtures

## Goal

Build `budget`'s admission and guard layer for C0. It covers estimator labels and the reported-plus-delta rule, the hard admission bound, residual exposure over simultaneous attempts, and the USD ceiling. It also covers broker leases with generation fences and disclosure reservations. The loop-agnostic `ExecutionGuard` reads counters through the `contracts` `LedgerReader` seam and takes `onToolOutcome` over the F-6b outcome types. Envelope profiles and `resolveEnvelope` ship with the `default@1` values, so a loop without the kernel resolves the same envelope the kernel does. A test proves that every limit fires. The ticket also delivers the budget conformance kit and the budget docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-KRN-124](../2_canonical_spec.md#req-req-krn-124), [REQ-OBS-313](../2_canonical_spec.md#req-req-obs-313), [REQ-OBS-314](../2_canonical_spec.md#req-req-obs-314), [REQ-OBS-315](../2_canonical_spec.md#req-req-obs-315), [REQ-OBS-317](../2_canonical_spec.md#req-req-obs-317), [REQ-OBS-319](../2_canonical_spec.md#req-req-obs-319), [REQ-OBS-330](../2_canonical_spec.md#req-req-obs-330), [REQ-POS-600](../2_canonical_spec.md#req-req-pos-600), [REQ-POS-618](../2_canonical_spec.md#req-req-pos-618), [REQ-POS-1003](../2_canonical_spec.md#req-req-pos-1003), [REQ-POS-1014](../2_canonical_spec.md#req-req-pos-1014), [REQ-SEC-716](../2_canonical_spec.md#req-req-sec-716)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-142](../2_canonical_spec.md#req-req-dx-142)
- **Spec sections:** [§5.3](../2_canonical_spec.md#s5-3) section text above its table (admission, estimates, brokered calls, unknown values, the round-1 envelope ceiling); [§12.6](../2_canonical_spec.md#s12-6) (where envelope resolution ships); [§2.4](../2_canonical_spec.md#s2-4) invariant 2 (no standalone part imports the kernel).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K1:1430 (`docs/design/K1_loop_control_envelope.md`)
  - P6:763, :781 (`docs/research/P6_vendor_harness_sdks.md`)
  - P8:974, :985 (`docs/research/P8_meta_harnesses.md`)
  - S5:465 (`docs/design/S5_injection_ifc.md`)
  - T3:591, :592, :593, :595, :597, :608 (`docs/design/T3_accounting_budgets.md`)
  - U1:1391 (`docs/design/U1_sdk_packages.md`)
  - T3 Part T3-C, admission, independent leases and protected closure: T3:353 (`docs/design/T3_accounting_budgets.md`)
  - K1 Part 3, the execution envelope: K1:666–937 (`docs/design/K1_loop_control_envelope.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-1003).
- **Earlier tickets:** T10 (SD-033); T13 (SD-042, SD-178, SD-191: outcomes, `CallOutcome` and guard-counter mapping, `ExecutionEnvelopePolicy` with `RetryPolicy`); T19 (SD-048: the kit runner); T34 (SD-065); T35 (SD-082: `priceCall` and `estimate`); T36 (SD-066: the meter and journal); T8 (SD-080).

## In scope — deliverables

1. **Estimates and the admission bound.** Estimator labels (method, version, domain and bound kind), empirical sample maxima never authorizing hard admission; reported-plus-delta only with a valid unchanged-prefix anchor, invalidated on the events REQ-OBS-314 lists; hard admission bound to the rendered request, the declared output bound and a finite tariff bound, with unsupported required enforcement refused. (REQ-OBS-313, REQ-OBS-314, REQ-OBS-315)
2. **Residual exposure and the USD ceiling.** Finite residual exposure over every unique simultaneous attempt (C0 single run, no descendants); the USD ceiling with conservative pre-call admission counting all in-flight exposure, reconciliation after each response, and the documented maximum overshoot. (REQ-OBS-317, REQ-POS-618)
3. **Broker leases (SD-075).** The public broker-lease API with the fencing, grant, reservation and settlement properties REQ-OBS-319 lists, settlement not waiting on the orchestrator's event loop; disclosure reservations taken before a disclosure is prepared, with current checks ordered against revoke and erase at each handoff barrier. (REQ-OBS-319, REQ-SEC-716)
4. **`ExecutionGuard` (SD-075).** The loop-agnostic guard with the seven methods REQ-KRN-124 names, typed admissions and terminal outcomes, counters read through the `contracts` `LedgerReader` seam, `onToolOutcome` over the F-6b `CallOutcome` set; the turn-boundary adapter that enforces token, cost and wall-clock ceilings for a foreign loop through its typed exit or interrupt; per-call usage carrying provenance, channel and accumulation, with unpriced spend under a budget a typed refusal. (REQ-KRN-124, REQ-POS-600, REQ-POS-1003)
5. **Envelope profiles (SD-076).** Envelope profiles, `resolveEnvelope` and the `default@1` values in `budget`, injected into `compose` (it cannot import `budget`); recording the effective envelope stays with T64. (REQ-DX-142)
6. **Limits fire.** A conformance test for every configured limit showing it fires, and an inert limit reported as inert. (REQ-POS-1014)
7. **Budget kit and docs page.** The `budget` conformance kit at S0–S4 on T19's runner, including the cases T36 adds and a hand-rolled loop of about 100 lines without the kernel; the price, meter, journal and reader contracts, each adoptable on its own with its dependencies injected and an explicit refusal for a missing capability; the docs page. (REQ-OBS-330, REQ-KRN-124)

## Out of scope

- The meter, the journals, account compare-and-set and retention: T36. Pricing and the price table: T35.
- Kernel admission, budget enforcement and effective-envelope recording: T64. The egress broker that calls the lease API: T59. `compose`'s use of the injected resolver: T26.
- The LV-09 bare loop and pack harness: T118 (1b). The guard-rule ownership note: gap MAP-HAR R-GUARD (T64 wires the kernel's use).
- Later slices: child and controller carves, descendants' exposure, SDK-specific guard adapters (C1), and the C1 slices of REQ-OBS-317, -319, -330 and REQ-KRN-124 as their source notes state (hand-off §5.1).
- The live closures: LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-05 (T104; T121), LV-01 (T101; T121), LV-04 (T115, 1b), LV-09 (T118, 1b), LV-13 (T119, 1b).

## Acceptance criteria

- [ ] AC1 — Each estimate carries its four labels; an empirical bound is refused for hard admission; reported-plus-delta is used only with a valid anchor and is invalidated after a compaction, a prefix edit, a model or rendering change and a suspect report (one fixture each). (REQ-OBS-313, REQ-OBS-314) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Admission is refused when the rendered-request bound, the declared output bound or a finite tariff bound is missing, and when a required enforcement is unsupported; with all present a call within the ceiling is admitted. (REQ-OBS-315) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — With two simultaneous attempts, exposure counts both; under a USD ceiling a call whose conservative bound plus in-flight exposure exceeds the remainder is refused before the call, usage reconciles after each response, and the observed overshoot never exceeds the documented maximum. (REQ-OBS-317, REQ-POS-618) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A broker lease with a stale generation is refused; a held settlement completes while the orchestrator's loop is blocked (fixture blocks the loop); a disclosure without a prior reservation is refused, and a revoke or erase at the handoff barrier stops the disclosure. (REQ-OBS-319, REQ-SEC-716) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `ExecutionGuard` exposes the seven methods with typed results; driven by a hand-rolled loop of about 100 lines with no kernel import, it stops at each token, cost and wall-clock ceiling through the loop's typed exit; usage records carry provenance, channel and accumulation; an unpriced model under a budget is refused with a typed reason. The PR records the SR-11 superseded clause (REQ-POS-1003 against REQ-OBS-315 and -303, vocabularies only) with both ids, and notes that the operator-override clause is stated by REQ-KRN-114 (T64). (REQ-KRN-124, REQ-POS-600, REQ-POS-1003) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `resolveEnvelope` gives the same envelope through `budget` alone and through an injected `compose` resolver; `default@1` values match the published table (snapshot). (REQ-DX-142) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — A generated test per configured limit shows it fires; a mutant limit with no effect is reported inert. (REQ-POS-1014) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The `budget` kit passes S0–S4 on memory and on a hand-rolled adopter with no kernel and no composition import; each capability the adopter lacks is refused explicitly; the docs page exists. (REQ-OBS-330, REQ-KRN-124) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-OBS-313, -314, -315, -317, REQ-POS-618 and -1014 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), REQ-OBS-317 with INJ-10d; REQ-OBS-319 on LV-05 (T104; T121); REQ-POS-1003 on LV-01 (T101; T121); REQ-DX-142, REQ-KRN-124 and REQ-POS-600 on LV-09 (T118, 1b); the CI row REQ-OBS-330 on LV-13 (T119, 1b); the HOST row REQ-SEC-716 on LV-04 at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-OBS-314 on LV-10 by INJ-10t (a compaction, a prefix edit and a suspect report after a reported-plus-delta estimate); REQ-OBS-319 on LV-05 by INJ-05m (the event loop stalled while the upstream response completes); REQ-SEC-716, re-placed from COMPOSED to HOST, on LV-04 by HOST-04u (a disclosure prepared while revoked and one while erased); REQ-POS-1003 by an Amendment 1 binding to LV-10's evidence, the unpriced-model seed plus HOST-10r. AC1, AC4 and AC5 cover the same branches at fixture layer. The live condition itself is owed to T104, T105, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-OBS-314, REQ-OBS-319, REQ-SEC-716, REQ-POS-1003) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: SD-075 and SD-076. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-142
REQ-KRN-124
REQ-OBS-313
REQ-OBS-314
REQ-OBS-315
REQ-OBS-317
REQ-OBS-319
REQ-OBS-330
REQ-POS-600
REQ-POS-618
REQ-POS-1003
REQ-POS-1014
REQ-SEC-716

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`budget` is standalone-required; its guard works with no kernel), **live-first acceptance** (the round-1 envelope ceiling is enforced here before each model call), **one ledger identity** (unknown is never zero), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-075 ExecutionGuard API and guard rules (counters through the contracts LedgerReader seam), admission bound, broker-lease API; SD-076 Envelope profiles, resolveEnvelope and the default@1 values (effectiveEnvelope recording stays HAR-2).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150 (T2); SD-024, SD-026 (T3); SD-080 (T8); SD-033 (T10); SD-042, SD-178, SD-191 (T13); SD-015 (T16); SD-048 (T19); SD-065 (T34); SD-082 (T35); SD-066 (T36).
- **Anchors to re-confirm at build time:** T3:591–608 (the row anchors); T3:353; K1:666–937; U1:1391; P6:763; P8:974, :985; S5:465.
- **Open questions and gaps:**
  - Gap MAP-F R-6 (class 1): `compose` cannot import `budget`, so T26 consumes `resolveEnvelope` by injection.
  - Gap MAP-HAR R-GUARD (class 2): this ticket owns the guard rules; T64 wires the kernel's use.
  - SR-11 (design governs): REQ-POS-1003 against REQ-OBS-315 and -303 (vocabularies only); its operator-override clause is not superseded and is stated by REQ-KRN-114 (T64).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-10t, INJ-05m and HOST-04u, and binds REQ-POS-1003 to LV-10 (AC10); nothing in this ticket is withheld.
