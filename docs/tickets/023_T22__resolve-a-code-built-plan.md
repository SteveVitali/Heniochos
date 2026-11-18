# T22 — Resolve a code-built plan

- **Sequence:** 23 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T13, T18
- **Run:** `implement-spec spec=docs/tickets/023_T22__resolve-a-code-built-plan.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1240 changed lines excl. generated/fixtures

## Goal

Start the `compose` part with the resolver that turns a code-built plan into a canonical resolved plan: the five slot kinds with package-scoped keys, the components' ordering constraints sorted topologically with typed issues, run seams bound rather than slotted, component instance ids and the plan digest with its exact coverage, `identified: false`, `toPlan()`, and the placement rules with the trust refusal codes. Assembly, `compose.plan.bound` emission and the census follow in T26; knobs, data-only plans and documents in T27.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-202](../2_canonical_spec.md#req-req-krn-202), [REQ-KRN-203](../2_canonical_spec.md#req-req-krn-203), [REQ-KRN-205](../2_canonical_spec.md#req-req-krn-205), [REQ-KRN-206](../2_canonical_spec.md#req-req-krn-206), [REQ-KRN-216](../2_canonical_spec.md#req-req-krn-216), [REQ-KRN-217](../2_canonical_spec.md#req-req-krn-217), [REQ-KRN-220](../2_canonical_spec.md#req-req-krn-220), [REQ-KRN-228](../2_canonical_spec.md#req-req-krn-228), [REQ-POS-500](../2_canonical_spec.md#req-req-pos-500), [REQ-POS-512](../2_canonical_spec.md#req-req-pos-512), [REQ-SEC-301](../2_canonical_spec.md#req-req-sec-301), [REQ-SEC-329](../2_canonical_spec.md#req-req-sec-329)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-141](../2_canonical_spec.md#req-req-dx-141)
  - Amendment 1 (spec at SHA256 `134431b2…8bfa`) re-placed REQ-DX-141 and REQ-KRN-206 from COMPOSED to HOST: read their amended part-table and Appendix A rows there (`docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R10b/R10a and R13b/R13a, item A-07), [§3.4.2](../2_canonical_spec.md#s3-4-2), and `leg-amendments-r1.csv` conditions HOST-01h and HOST-01j.
- **Spec sections:** [§4.2](../2_canonical_spec.md#s4-2) section text above its table (responsibility, standalone adoption, tiers, normative anchors); [§2.4](../2_canonical_spec.md#s2-4) invariants 2, 3 and 5.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K7:1290, :1291, :1295, :1298, :1299, :1301, :1302, :1314 (`docs/design/K7_composition_definitions.md`)
  - P5:703, :715 (`docs/research/P5_batteries_harness_libraries.md`)
  - S6:971, :1012 (`docs/design/S6_supply_chain_trust.md`)
  - U1:1390 (`docs/design/U1_sdk_packages.md`)
  - K7 Part K7-A the composition model, K7:136–361, and Part K7-B component identity, versioning and placement, K7:373–533 (`docs/design/K7_composition_definitions.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1, T2 (SD-153 slot-key grammar), T3 (SD-025 `canonicalize` and `digest`); T10 (SD-033 accounting types in the envelope); T11 (SD-037 admission subjects); T12 (SD-040 component model types, SD-134 instruction-manifest items); T13 (SD-191 the execution envelope, which the digest covers); T16 (SD-015); T18 (SD-047 bare loop and fakes for the compose kit cases).

## In scope — deliverables

1. **Slots and ordering.** The `compose` package (from T1's template); components fill typed slots of the five kinds, keyed by package-scoped slot keys with their contract major (never bare strings); observers cannot alter control flow or block the run; each component's ordering constraints sorted topologically for chains and creation order, with document order only as tiebreaker and typed issues with paths for cycles, missing `requires` targets and duplicate instance ids; user components replacing built-ins by name before exclusions apply, subject to AC11's SR-11 finding. (REQ-KRN-202, REQ-KRN-203, REQ-POS-500, REQ-POS-512)
2. **Run seams bound.** The run seams (event sink, decision point, budget meter and execution envelope, effect gate with checkpoint-before-side-effect, exec handle, model client) are bound, not slots; the validator rejects any definition, overlay or component that names one as a slot filler or would remove, wrap or reorder one. (REQ-KRN-220)
3. **Identity and digest (SD-050).** Component instance ids derived from kind, implementation digest, slot key with major, canonical configuration digest with every default applied, and slot ordinal; the plan digest over the canonical resolved plan, changing for every input REQ-KRN-205 lists and not for annotations, descriptions or task input, covering what REQ-DX-141 includes and recording beside it what it excludes; `identified: false` on a plan with a component lacking an implementation digest, which still runs and is recorded; `toPlan()`, which succeeds for every expressible plan and marks unidentified plans, with the one exception REQ-KRN-228 states as amended (A-21): a credential-pattern value is refused under REQ-SEC-401. That exception is SD-201, which T27 builds and tests with REQ-KRN-213's branches after this ticket lands; this ticket does not test the refusal. (REQ-KRN-205, REQ-DX-141, REQ-KRN-206, REQ-KRN-228)
4. **Placement and trust refusals (SD-051).** `in-process` placement only for first-party components and for components with an active admission at an exact implementation digest carrying the `tcb` statement; every placement of a third-party or promoted package checked at resolve time against an active admission whose digest equals the installed digest and whose scope covers the run, revalidated on resume; the four typed `trust/*` compile refusals REQ-SEC-301 names, with no silent move; no compartment or language-level placement class, with `vm` realms, proxies and compartments never counting as a sandbox; model-authored components never placed in process and never effective in the run that authored them; a placement that needs a `component-host` refused at C0. (REQ-KRN-216, REQ-SEC-301, REQ-SEC-329, REQ-KRN-217)
5. **Compose kit cases** for the above, for T27's compose kit.

## Out of scope

- All-or-nothing assemble, `compose.plan.bound` emission, the plan artifact by digest, resume binding and the composition census: T26.
- The knob registry and validator, data-only and `secretRef`-only plans, `documents-yaml`, and the compose and documents kits and docs pages: T27.
- The `component-host` and its host protocol (REQ-KRN-217's C1 slice); `toDefinition()` and document round-trips (REQ-KRN-228's C1 slice); cross-machine digest stability (REQ-KRN-205's C1 slice); `experiments` refusing an unidentified plan as a factor level (REQ-KRN-206's C1 slice); the hardened in-process flag (REQ-SEC-329's C2 option).
- The trust part and its admission authority: round 2; at C0 admissions arrive through the `admission@1` seam.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases; REQ-SEC-301 at GATE-LIVE-1 under INJ-01e unless its case is a gate case), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A plan with components in all five slot kinds resolves; a bare-string slot key is refused; an observer fixture that tries to change control flow or block is rejected. (REQ-KRN-202) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Ordering: a fixture set with `position`, `wraps`, `wrappedBy` and `requires` sorts to the expected order, with document order breaking ties only; a cycle, a missing `requires` target and a duplicate instance id each produce a typed issue with its path; unless AC11's SR-11 finding confirms that REQ-POS-512's "replace built-ins by name" clause conflicts with REQ-KRN-202, a user component replaces a built-in of the same name before exclusions apply; if the conflict is confirmed, REQ-KRN-202 governs, the clause is recorded superseded with both ids, and no test asserts it. (REQ-KRN-203, REQ-POS-500, REQ-POS-512) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — REQ-POS-512's property evidence: a fixture and an API report over the composed build show the named, ordered stack and that no recursion count is the only loop bound in the resolved plan; listed as not live-verified, re-read on LV-11 where one exists. (REQ-POS-512) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The validator rejects a definition naming each run seam as a slot filler, and an overlay that removes, wraps or reorders one. (REQ-KRN-220) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Instance ids are stable for identical inputs and change with each input REQ-KRN-205 lists (one mutation test per input); the plan digest changes for each listed change and is unchanged for an annotation, description or task-input change; price tables, capability snapshots and a hosted participant's reported version are recorded beside the digest and do not move it. (REQ-KRN-205, REQ-DX-141) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A plan with a component lacking an implementation digest resolves with `identified: false` and runs over the bare loop; `toPlan()` succeeds on every expressible code-built fixture and marks the unidentified ones; no test asserts success for a credential-pattern value, the one exception A-21 states (refused under REQ-SEC-401). That exception is SD-201, built by T27, and this ticket does not test the refusal. (REQ-KRN-206, REQ-KRN-228) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Placement: an unadmitted in-process third-party component, a digest mismatch, a revoked admission and an out-of-scope admission each fail with its `trust/*` refusal and are never moved; resume revalidates the admission; a `vm`/proxy/compartment placement class does not exist in the schema; a model-authored component cannot be placed in process and has no effect in its authoring run; a placement needing a `component-host` is refused. (REQ-KRN-216, REQ-SEC-301, REQ-SEC-329, REQ-KRN-217) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — REQ-KRN-217 at its C0 slice (the model-authored rule and the refusal) closes at fixture-verified in round 1 and goes live in the round that exercises the host. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-202, -203, -205, -216, -220, -228 and REQ-POS-500 on LV-01 (T101, three cases; T121, all cases), with REQ-POS-500's published-component-list clause observed there once the reference agent (T95) exists; REQ-SEC-301 on LV-01 at GATE-LIVE-1 under INJ-01e (T121), or at GATE-LIVE-0 if its case is a gate case (T101); REQ-SEC-329 on LV-11 (T106; T121); the HOST rows REQ-DX-141 and REQ-KRN-206 on LV-01 at both gates (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 leg condition ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the cells first written as unscorable: REQ-KRN-203's refusal branches by HOST-01h on LV-01 (HOST, +0 model runs, GATE-LIVE-0 and GATE-LIVE-1; T101, T121): model-free compiles of definitions with a wraps cycle, a missing `requires` target and a duplicate instance id, expecting each refused with typed issues and paths. AC2 covers the same branches at fixture layer, and the public compose API is the seam. The live condition itself is owed to T101 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-203) *(deterministic · layer: fixture-verified)*
- [ ] AC10a — Amendment 1 host conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-DX-141 and REQ-KRN-206, whose LV-01 cells were unscorable as first written, are re-placed from COMPOSED to HOST and observed only by host steps. REQ-DX-141 by HOST-01h (model-free compiles varying one covered input at a time, then only the price table and the capability snapshot, then the strategy alone: the digest moves with each covered input and not with the two recorded-beside inputs, and the two strategy plans differ only in the strategy binding digest); REQ-KRN-206 by HOST-01h (the plan with an undigested component marked `identified: false`) and HOST-01j (that plan runs and is recorded). AC5 and AC6 cover the same branches at fixture layer, and the public compose API is the seam; REQ-KRN-206's experiments-refusal clause stays its later slice. The live condition itself is owed to T101 and T121 and recorded by this contract's leg-closure record AC. (REQ-DX-141, REQ-KRN-206) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: one per owned shared decision below; the SR-11 record for REQ-POS-512 (the design row REQ-KRN-202 governs "replace built-ins by name" if this ticket confirms a conflict). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-141
REQ-KRN-202
REQ-KRN-203
REQ-KRN-205
REQ-KRN-206
REQ-KRN-216
REQ-KRN-217
REQ-KRN-220
REQ-KRN-228
REQ-POS-500
REQ-POS-512
REQ-SEC-301
REQ-SEC-329

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (compositions use public exports; factories without import side effects; product defaults live in compositions), **enforced safety by default** (language-level isolation is never a sandbox; current authority at resolve and resume), **reserved strings** (the `trust/*` refusal spellings exactly), **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-050 plan identity (instance ids, plan-digest coverage, `identified: false`); SD-051 placement and trust refusal codes.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-153 (T2); SD-024, SD-025, SD-026 (T3); SD-033 (T10); SD-037 (T11); SD-040, SD-134 (T12); SD-191 (T13); SD-015 (T16); SD-047 (T18).
- **Anchors to re-confirm at build time:** K7:1290–1314; U1:1390; P5:703 and :715; S6:971 and :1012; K7 Parts K7-A and K7-B.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): HOST-01h and HOST-01j define the LV-01 cells first written as unscorable (AC10, AC10a); none stays undefined.
  - SR-11 (design governs): REQ-POS-512's "replace built-ins by name" is governed by REQ-KRN-202 if a conflict is confirmed; record the superseded clause with both ids.
  - Gap MAP-F R-3 (class 2): T26 owns the census mechanism and T94 applies it; REQ-POS-500's published-list clause is observed with the reference agent.
  - A-AC co-location: REQ-POS-500 rides REQ-KRN-203; REQ-POS-512 rides REQ-KRN-202.
