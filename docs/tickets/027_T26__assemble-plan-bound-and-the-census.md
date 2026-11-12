# T26 — Assemble, plan.bound and the census

- **Sequence:** 27 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T17, T23
- **Run:** `implement-spec spec=docs/tickets/027_T26__assemble-plan-bound-and-the-census.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1210 changed lines excl. generated/fixtures

## Goal

Finish the C0 composition path from resolved plan to running assembly and give the build its composition census: all-or-nothing `assemble` with disposers and typed component failures, `compose.plan.bound` recorded before the first model call with the plan stored as an artifact by digest, resume rebuilding from the recorded digest only, the C0 `compose.*` events carrying the producer instance id, the `RunSettings` envelope bound into the resolved plan through an injected resolver, and `checkCensus` with its missing-binder mutant over a synthetic composition, which T94 later applies to the shipped compositions.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-917](../2_canonical_spec.md#req-req-arch-917)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-207](../2_canonical_spec.md#req-req-krn-207), [REQ-KRN-218](../2_canonical_spec.md#req-req-krn-218), [REQ-KRN-219](../2_canonical_spec.md#req-req-krn-219), [REQ-KRN-224](../2_canonical_spec.md#req-req-krn-224), [REQ-KRN-232](../2_canonical_spec.md#req-req-krn-232), [REQ-SEC-335](../2_canonical_spec.md#req-req-sec-335)
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-PLAT-408](../2_canonical_spec.md#req-req-plat-408)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-219](../2_canonical_spec.md#req-req-pos-219)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-140](../2_canonical_spec.md#req-req-dx-140)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-301](../2_canonical_spec.md#req-req-scope-301)
  - Amendment 1 (spec at SHA256 `134431b2…8bfa`) re-placed REQ-KRN-219 from COMPOSED to HOST: read its amended part-table and Appendix A rows there (`docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R23b/R23a, item A-07), [§3.4.2](../2_canonical_spec.md#s3-4-2), and `leg-amendments-r1.csv` condition HOST-09d; and condition INJ-01l as the Amendment 1 erratum of 2026-11-12 re-targets it to the C0 plan path (E1; record entry X01), over T22's `toPlan()` ([REQ-KRN-228](../2_canonical_spec.md#req-req-krn-228)).
- **Spec sections:** [§4.2](../2_canonical_spec.md#s4-2) section text above its table; [§2.4](../2_canonical_spec.md#s2-4) invariants 2, 3 and 8 (no `budget` import from `compose`; public seams; the bound-part census); [§2.9](../2_canonical_spec.md#s2-9) (AdoptionGraph and the census).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:568 (`docs/research/A4_prior_program_lessons.md`)
  - K7:1293, :1294, :1300, :1317, :1324 (`docs/design/K7_composition_definitions.md`)
  - L7:802 (`docs/design/L7_test_strategy_ci.md`)
  - P2:941 (`docs/research/P2_deepseek_harness_cordis.md`)
  - S6:1022 (`docs/design/S6_supply_chain_trust.md`)
  - U1:1389 (`docs/design/U1_sdk_packages.md`)
  - X3:1663 (`docs/design/X3_architecture_and_g2_readout.md`)
  - K7 Part K7-A the composition model, K7:136–361 (failure and producers aspects) (`docs/design/K7_composition_definitions.md`)
  - X3 §5.3 AdoptionGraph and the composition census, X3:428 onward (`docs/design/X3_architecture_and_g2_readout.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (SR-11 conflicts).
- **Earlier tickets:** T1 (SD-003 the scanner the census uses); T6 (SD-157 schema-id versioning); T11 (SD-037); T12 (SD-040 the `plan.bound` payload, SD-134, SD-192 `PlanBinding`); T13 (SD-191 the execution envelope); T16 (SD-015); T17 (evidence vocabulary for census reports); T18 (SD-047 bare loop and fakes); T22 (resolve; SD-050 plan identity); T23 (SD-058 the header group order `compose.plan.bound` takes).

## In scope — deliverables

1. **Assemble.** `assemble` creating components in dependency order, all or nothing, each `create` returning a disposer; teardown running disposers sequentially in reverse creation order, recording one that throws and continuing; a component throwing during a call becomes a typed `compose.component.failed`, a removable slot degrading, a non-removable slot ending the run with a typed outcome, an observer failure never blocking; revertible registration with LIFO undo and typed refusal on dependency cycles. (REQ-KRN-219, REQ-POS-219)
2. **Plan bound and resume (SD-052).** `compose.plan.bound` recorded in the header group before the first model call, with the plan stored as an artifact retrievable by digest; a resumed run rebuilding its assembly from the recorded digest, never from a newer plan; a run keeping its resolved plan for its lifetime, with new plans applying only to new runs (no mid-run swap at C0); learned or agent-written code never imported into a running participant. (REQ-KRN-207, REQ-KRN-218, REQ-SEC-335)
3. **Compose C0 events.** The C0 slice of `compose`'s own namespace with durable audit retention: `compose.plan.resolved`, `.bound`, `compose.component.placed` and `.failed`, each component's events carrying its instance id as `producer`. (REQ-KRN-232)
4. **Envelope binding.** `RunSettings`' envelope as a profile plus overrides, resolved at compile into `ResolvedPlan.bindings.envelope` with every dimension a number or `'not-enforced'`, through an injected resolver (the `budget` part's `resolveEnvelope`, T43, injected; never imported); a top-level run whose recorded `effectiveEnvelope` differs refused `definition_invalid`; a child's effective envelope as the per-dimension minimum of its plan's envelope and its carve. (REQ-DX-140)
5. **Composition census (SD-046).** `CensusRow` and `checkCensus`: over one fixture run of a composition, every bound run seam receives a call, every component instance appends an event with its instance id as `producer` or declares `silent` with a reason, every registered part, tool, hook or surface entry has a production call site, and the decision, checkpoint and budget invariants hold on the same run; a missing-binder mutant that must fail; a CI gate applying it to every published composition registered in T1's LV-11 entry point, exercised here on a synthetic composition. (REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301)
6. **Compose kit cases** for the above, for T27's compose kit.

## Out of scope

- Resolve, slots, ordering, identity and placement: T22. Knobs, data-only plans, `documents-yaml` and the compose and documents kits and docs pages: T27.
- `resolveEnvelope` and envelope profiles: T43 (injected here). The kernel writing the header group: T51.
- Applying the census to the reference agent and the `sdk` compositions, and REQ-KRN-231: T94. The test-only injection packages of the leg harness: T100.
- C1 slices: definition events, blue/green swap and `compose.swap.*`, the hot-swap clauses of REQ-POS-219, the other compositions' census; SEC-335's candidate flow (C2).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-09 (T118, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — `assemble` over fixture components creates in dependency order; an injected `create` failure leaves nothing created (all disposers of earlier creates run); teardown runs disposers in reverse order, and a throwing disposer is recorded while the rest still run. (REQ-KRN-219, REQ-POS-219) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A component throwing during a call yields a typed `compose.component.failed`; a removable slot degrades and the run continues; a non-removable slot ends the run with a typed outcome; an observer that throws never blocks the run. (REQ-KRN-219) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A dependency cycle among registrations is refused with a typed reason; every registration is reverted on undo, in LIFO order. (REQ-POS-219) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — `compose.plan.bound` precedes the first model call in the header group (T23's order); the plan artifact is retrievable by its digest; a resumed run rebuilds from the recorded digest even when a newer plan exists; an attempt to change a running run's plan or import code into a running participant is refused. (REQ-KRN-207, REQ-KRN-218, REQ-SEC-335) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The four C0 `compose.*` kinds are emitted with durable audit retention and the component's instance id as `producer`; an event a component appends without its instance id fails the kit case. (REQ-KRN-232) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — With an injected fake resolver, every envelope dimension resolves to a number or `'not-enforced'`; a top-level run with a different recorded `effectiveEnvelope` is refused `definition_invalid`; the child-envelope computation returns the per-dimension minimum (property test); T8's gate confirms `compose` does not import `budget`. (REQ-DX-140) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — `checkCensus` passes a synthetic composition whose seams and components are all exercised, and fails each injected gap: an unexercised bound seam, a component neither producing nor declaring `silent`, a registered entry with no production call site, and the missing-binder mutant; the decision, checkpoint and budget invariants are asserted on the same fixture run. (REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — REQ-SEC-335 at its C0 slice (no in-run load) closes at fixture-verified in round 1 and goes live in the round that exercises the candidate flow. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-140, REQ-KRN-207, -218, -232 and REQ-PLAT-408 on LV-01 (T101, three cases; T121, all cases), with REQ-PLAT-408's live census on the reference agent once T94 applies it; the HOST row REQ-KRN-219 on LV-09 at GATE-LIVE-1 only (T118, 1b), bound to the composed run's build and stores (SR-03); the CI rows REQ-ARCH-917, REQ-KRN-224, REQ-POS-219 and REQ-SCOPE-301 on LV-11 over the composed build (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the LV-01 cells first written as unscorable: REQ-KRN-218 by INJ-01l (COMPOSED, +0 model runs, GATE-LIVE-0 in the three G0 cases and GATE-LIVE-1; T101, T121), re-targeted by the 2026-11-12 erratum (E1) to the C0 plan path, because C0 has no definition-document loader (§4.3): mid-run, the host composition builds a changed definition in code and compiles it to a new plan through `toPlan()` (REQ-KRN-228), a public input with no hook, observing the run's plan digest, its `compose.plan.bound` record, the `compose.*` events and the changed plan's digest, and expecting the run to keep its resolved plan to terminal, bound by the digest recorded before its first model call (REQ-KRN-207), and the changed plan to apply only to a new run (the blue/green swap stays a later slice); REQ-DX-140's envelope-mismatch branch by HOST-01i (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T101, T121): an admission whose testkit envelope recorder's `effectiveEnvelope` differs from `plan.bindings.envelope`, expecting refusal `definition_invalid`. AC4 and AC6 cover the same branches at fixture layer. The live condition itself is owed to T101 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-218, REQ-DX-140) *(deterministic · layer: fixture-verified)*
- [ ] AC10a — Amendment 1 host condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-219, whose LV-09 cells were unscorable as first written, is re-placed from COMPOSED to HOST and observed only by HOST-09d, from the packed tarballs at GATE-LIVE-1: a create that throws after two others succeed (assembly all or nothing), a throwing disposer (recorded, the others still run in reverse creation order), and in one scripted run a removable-slot, a non-removable-slot and an observer component each throwing during a call (degrade, typed run outcome, never blocking). AC1 and AC2 cover the same branches at fixture layer, and the public assemble API is the seam. The live condition itself is owed to T118 and recorded by this contract's leg-closure record AC. (REQ-KRN-219) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: one per owned shared decision below; which REQ-POS-219 clauses fall in the C1 hot-swap slice. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-917
REQ-DX-140
REQ-KRN-207
REQ-KRN-218
REQ-KRN-219
REQ-KRN-224
REQ-KRN-232
REQ-PLAT-408
REQ-POS-219
REQ-SCOPE-301
REQ-SEC-335

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (no `budget` import from `compose`; public seams; the bound-part census with a missing-binder mutant), **live-first acceptance** (the composition census), **one ledger identity** (durable before visible), **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-046 the census (`CensusRow`, `checkCensus`, missing-binder mutant); SD-052 the compose C0 events and the plan artifact by digest, with the producer instance id.
- **Shared decisions consumed:** SD-001, SD-003, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-157 (T6); SD-037 (T11); SD-040, SD-134, SD-192 (T12); SD-191 (T13); SD-015 (T16); SD-047 (T18); SD-050 (T22); SD-058 (T23).
- **Anchors to re-confirm at build time:** K7:1293–1324; U1:1389; X3:1663; L7:802; P2:941; A4:568; S6:1022; X3 §5.3.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-01l (on the C0 plan path since the 2026-11-12 erratum, E1), HOST-01i and HOST-09d define the cells first written as unscorable (AC10, AC10a); none stays undefined.
  - Gap MAP-F R-6 (settled by §2.4 invariant 2): the envelope is resolved through an injected seam; T43's `resolveEnvelope` arrives later and is injected.
  - Gap MAP-F R-3 (class 2): this ticket owns the census mechanism with a synthetic composition; T94 applies it and owns REQ-KRN-231.
  - Gap MAP-F R-7 (class 2): emission here, payload T12, header order T23, the kernel writing the header group T51.
  - Gap MAP-LEGS item 6 (class 2): T100 injects only through public seams or a test-only package outside the published graph, so the census never counts it.
  - A-AC co-location: REQ-POS-219 rides `assemble` (twin REQ-KRN-219); REQ-SCOPE-301 rides the census (twin REQ-KRN-224). No conflicting clause was found.
