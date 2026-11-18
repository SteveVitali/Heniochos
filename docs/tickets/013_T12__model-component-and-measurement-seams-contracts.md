# T12 — Model, component and measurement seams; contracts docs

- **Sequence:** 13 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T10, T11
- **Run:** `implement-spec spec=docs/tickets/013_T12__model-component-and-measurement-seams-contracts.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures

## Goal

Declare in `contracts` the model, component and measurement seams the harness, compose, model and evals parts meet through: `ModelClient` with its call options and per-model facts, `ModelError` and `ModelErrorClass@1` in `contracts/model`, the C0 subset of `ContextControl`, the verification `TaskContract`, the component model (slots, package-scoped slot keys and the slot-key catalogue, manifest ordering, `KnobSpec`, `plan@1`, `RunSettings`, `Assembly` and the `plan.bound` payload), `PlanBinding` in `contracts/run`, the instruction-manifest and skills-index item types, and the `Participant`, `Scorer`, `Spawner` and engine ports; and write the `contracts` docs page. Types only; C0 slices only.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-100](../2_canonical_spec.md#req-req-arch-100), [REQ-ARCH-118](../2_canonical_spec.md#req-req-arch-118), [REQ-ARCH-213](../2_canonical_spec.md#req-req-arch-213), [REQ-ARCH-214](../2_canonical_spec.md#req-req-arch-214), [REQ-ARCH-217](../2_canonical_spec.md#req-req-arch-217)
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-204](../2_canonical_spec.md#req-req-krn-204)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-143](../2_canonical_spec.md#req-req-dx-143)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) responsibility paragraph and subpath list; [§4.2](../2_canonical_spec.md#s4-2) section text above its table (what `compose` consumes); [§6.1](../2_canonical_spec.md#s6-1) section text above its table (what `model` implements); [§2.1](../2_canonical_spec.md#s2-1) and [§2.2](../2_canonical_spec.md#s2-2) (planes, layers and the part map, for the review rows and the docs page).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:746, :764 (`docs/design/A3_ontology_seed.md`)
  - K7:1292 (`docs/design/K7_composition_definitions.md`)
  - U1:1392 (`docs/design/U1_sdk_packages.md`)
  - X1:887, :888, :891 (`docs/design/X1_ontology_convergence.md`)
  - K4 `ModelError` and `ModelErrorClass@1`, K4:445–449 (`docs/design/K4_model_plane.md`); U1:347 (`docs/design/U1_sdk_packages.md`)
  - K7 Part K7-A the composition model, K7:136–361, and Part K7-B component identity, K7:373–533 (`docs/design/K7_composition_definitions.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` (including the confidentiality wording rule for published docs), `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T6 (SD-158 census); T10 (`UsageRecord`, `ModelCapabilities`, `CallEstimate`, which the model seam references); T11 (`DecisionPoint`, which `Participant` and the decision slots reference).

## In scope — deliverables

1. **Model seam (SD-039).** `ModelClient`; `CommonCallOptions` kept separate from `ModelCallOptions`; explicit per-model facts including native compaction, mid-conversation system support and typed unknowns, with no capability guessed from vendor or dialect; `ModelError` and the closed `ModelErrorClass@1` declared once in `contracts/model`; the C0 subset of `ContextControl`. (REQ-ARCH-214)
2. **Component model (SD-040).** Slots and the five slot kinds' types, package-scoped slot keys `<part>/<name>@<major>` with their constants in `contracts/compose`, a slot catalogue that includes the kernel's decision and outcome-observer slots and `context/notice@1`; manifest ordering; `KnobSpec`; `plan@1`; `RunSettings`; `Assembly`; the `plan.bound` payload; resolved defaults and an exact behaviour projection, with profile domain and capability behaviour following I3; `contracts/compose` owning the slots with no dependency on `compose`'s implementation; component-only parts (C0: `context`, `tools`, `instructions`, `verify`) not depending on `compose`. (REQ-ARCH-213, REQ-DX-143, REQ-KRN-204)
3. **Run binding (SD-192).** The `PlanBinding` type in `contracts/run`.
4. **Measurement and participation ports (SD-041, SD-134).** The verification `TaskContract` kept distinct from the coordination `DelegationTaskContract`, its exact required binder set, `maxRounds` counted as initial plus repairs, and a policy not-scorable outcome that is neither an error nor a policy failure; `Participant`, `Scorer`, `Spawner` and the engine ports; the instruction-manifest and skills-index item types. (REQ-ARCH-217)
5. **`contracts` docs page and review records.** The `contracts` docs page, with its example, covering the subpaths and these seams; the review evidence that every part sits in exactly one plane or layer and that the pillar → plane → part traceability table maps every pillar to a part. Published text uses only the neutral confidentiality phrase. (REQ-ARCH-100, REQ-ARCH-118)

## Out of scope

- The harness control and flow types (directives, strategy binding, terminal and turn outcomes, `ExecutionEnvelopePolicy` and its `RetryPolicy`, `CallOutcome`, `AssemblyRecord`, labels, revalidate and resume-gate seams): T13.
- `compose`'s implementation: resolve (T22), assemble and `compose.plan.bound` emission (T26), knobs and data-only plans (T27). The header group order: T23; the kernel writing it: T51.
- `ModelClient` implementations: T44, T45. The model tables and pricing: T35.
- The docs tooling, census join and page template the docs page will later plug into: T113 (1b).
- The later slices (C1, C2) of REQ-ARCH-213, -214, -217 and REQ-DX-143.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — `CommonCallOptions` and `ModelCallOptions` are separate types; a model-facts fixture records native compaction and mid-system support explicitly and an unknown fact as a typed unknown; a type or schema test fails when a capability is derived from a vendor or dialect string. (REQ-ARCH-214) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `ModelError` and `ModelErrorClass@1` are declared once in `contracts/model` (T6 census) and the class set equals the registered `model.error@1` domain (generated-versus-registry test). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Slot-key constants match `<part>/<name>@<major>` (T2's validator) and live in `contracts/compose`; the catalogue holds the kernel decision and outcome-observer slots and `context/notice@1`. (REQ-DX-143) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The component manifest, slot, ordering and knob types are types only; a graph check fails if `contracts/compose` imports `compose`, or if a C0 component-only part (`context`, `tools`, `instructions`, `verify`) declares a dependency on `compose`. (REQ-KRN-204, REQ-ARCH-213) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `plan@1`, `RunSettings`, `Assembly`, `PlanBinding` and the `plan.bound` payload have one TypeBox source each and generated schemas; a resolved-defaults fixture shows the exact behaviour projection a plan yields. (REQ-ARCH-213) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `TaskContract` and `DelegationTaskContract` are distinct types; a `TaskContract` missing one required binder fails validation; `maxRounds` fixtures count the initial round plus repairs; a policy not-scorable outcome does not validate as an error or a policy failure. (REQ-ARCH-217) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — `Participant`, `Scorer`, `Spawner`, the engine ports and the instruction-manifest and skills-index item types pass T6's census and join the `contracts` S0 cases. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The `contracts` docs page exists with a compiled example that imports only public `contracts` exports, and contains no reference to any prior project. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Review AC: the PR records each C0 part's single plane or layer (seven planes plus Foundation and Surfaces) and a pillar → plane → part table in which every pillar maps to a part. REQ-ARCH-100 and -118 close at engineered review and are listed as not live-verified. *(agentic · layer: engineered)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-213 and -214 on LV-01 (T101, three cases; T121, all cases); the CI rows REQ-ARCH-217, REQ-DX-143 and REQ-KRN-204 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-100
REQ-ARCH-118
REQ-ARCH-213
REQ-ARCH-214
REQ-ARCH-217
REQ-DX-143
REQ-KRN-204

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule's docs page; `contracts` inert; components without `compose`), **confidentiality** (the neutral phrase on published docs), **reserved strings**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-039 model seam types with `ModelError` and `ModelErrorClass@1` in `contracts/model`; SD-040 component model types; SD-041 `Participant`, `Scorer`, `Spawner` and engine ports; SD-134 the instruction-manifest and skills-index item types; SD-192 the `PlanBinding` type.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-158 (T6).
- **Anchors to re-confirm at build time:** X1:887–891; U1:1392 and U1:347; K7:1292 and Parts K7-A and K7-B; K4:445–449; A3:746 and :764.
- **Open questions and gaps:**
  - Gap MAP-F R-7 (class 2): one shared decision per part; the `plan.bound` payload is this ticket's, its emission T26's, the header order T23's, and the kernel writes the header group in T51.
  - No open question touches this ticket.
