# T68 — Tool intake and output pipeline

- **Sequence:** 69 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T54
- **Run:** `implement-spec spec=docs/tickets/069_T68__tool-intake-and-output-pipeline.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1140 changed lines excl. generated/fixtures

## Goal

Build the `tools` call pipeline over T54's registry and T13's types: the fixed-order intake (truncation, name, parse, validate, repair, strict) with named repairs, typed rejections on the same call id, exactly one recorded `CallOutcome` per proposed call with its guard mapping, the final-output pipeline, the per-call concurrency classifier with batch planning, and the approval preview computed before `DecisionPoint`. Every tool-initiated call takes the same path as a model-issued one.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-POS-602](../2_canonical_spec.md#req-req-pos-602)
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-404](../2_canonical_spec.md#req-req-krn-404), [REQ-KRN-410](../2_canonical_spec.md#req-req-krn-410), [REQ-KRN-411](../2_canonical_spec.md#req-req-krn-411), [REQ-KRN-412](../2_canonical_spec.md#req-req-krn-412), [REQ-KRN-413](../2_canonical_spec.md#req-req-krn-413), [REQ-KRN-414](../2_canonical_spec.md#req-req-krn-414), [REQ-KRN-415](../2_canonical_spec.md#req-req-krn-415), [REQ-KRN-416](../2_canonical_spec.md#req-req-krn-416), [REQ-KRN-418](../2_canonical_spec.md#req-req-krn-418), [REQ-POS-507](../2_canonical_spec.md#req-req-pos-507)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-104](../2_canonical_spec.md#req-req-pos-104), [REQ-POS-203](../2_canonical_spec.md#req-req-pos-203), [REQ-POS-210](../2_canonical_spec.md#req-req-pos-210), [REQ-POS-304](../2_canonical_spec.md#req-req-pos-304), [REQ-POS-404](../2_canonical_spec.md#req-req-pos-404)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-306](../2_canonical_spec.md#req-req-scope-306)
- **Spec sections:** [§9.3](../2_canonical_spec.md#s9-3) section text above its table (the `tools` part and its C0 slice); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-01m and INJ-01u (the conditions AC8 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A4:573 (`docs/research/A4_prior_program_lessons.md`)
  - K3:1768, :1776, :1777, :1778, :1779, :1780, :1781, :1782, :1784 (`docs/design/K3_tools_aci.md`)
  - P1:641 (`docs/research/P1_mastra_voltagent.md`)
  - P2:919, :926 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1010 (`docs/research/P3_pi_openclaw.md`)
  - P4:982 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - P5:710 (`docs/research/P5_batteries_harness_libraries.md`)
  - P6:765 (`docs/research/P6_vendor_harness_sdks.md`)
  - K3-B, the call pipeline (stages, guard mapping, concurrency, results): K3:784–1015 (`docs/design/K3_tools_aci.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-602).
- **Earlier tickets:** T13 (SD-178, SD-180: the `CallOutcome` closed set, rejection codes and guard-counter mapping; the final-output, concurrency-classification and stop-kind types); T54 (SD-135: `ToolDefinition`, effect class, capability-requirement derivation and the surface snapshot).

## In scope — deliverables

1. **Intake (SD-136).** The fixed stage order the rows give, a call that validates dispatched with its arguments unchanged; named, versioned, individually removable repairs applied only where the schema admits one reading, an ambiguous repair keeping the original value, each applied repair id recorded on the call with the model id and countable per profile, model-based repair opt-in and recorded as a `validation`-purpose model call; name repair under case-folding, a declared alias or a dialect prefix rule, else `unknown_tool` with the nearest names; the strict stage as REQ-KRN-413 defines it, never relying on a provider-side strict request. (REQ-KRN-410, REQ-KRN-411, REQ-KRN-412, REQ-KRN-413, REQ-POS-104, REQ-POS-507, REQ-SCOPE-306)
2. **Rejections and `CallOutcome` (SD-136).** A call failing intake never reaching `DecisionPoint`, `EffectGate` or an executor, and answered on its provider call id with a typed rejection and bounded JSON-pointer errors; exactly one recorded `CallOutcome` per proposed call from T13's closed set; rejections and executed failures counted by the guards the mapping table names; tool failures surfaced to the model as a typed class with a specific message, and each tool's declared timeout behaviour honoured. (REQ-KRN-414, REQ-KRN-415, REQ-POS-602, REQ-SCOPE-306)
3. **Final outputs (SD-137).** Declared final outputs, native or by `submit`, through the same validate, repair and strict pipeline under K1's repair bound; an output cut by `max_tokens` never accepted or repaired. (REQ-KRN-416, REQ-SCOPE-306)
4. **Concurrency (SD-138).** A per-call classifier, not model-visible, returning `shared` or `exclusive` with resource keys and defaulting to `exclusive`; batches never holding conflicting keys or exceeding the envelope's `maxParallelCalls`; results in source order; model ordering hints only splitting batches; streamed calls started concurrently only when classified safe, unknown or unresolvable tools run in sequence. (REQ-KRN-418, REQ-POS-203, REQ-POS-404)
5. **The approval preview.** Capability requirements, effect class and the preview derived between the strict stage and `DecisionPoint`, from the arguments as repaired; a preview that never truncates what it displays; no tool metadata grants or widens authority; escalation per call, strictly widening, checked at execution and recorded with its typed outcome. (REQ-KRN-404, REQ-POS-210)
6. **Tool-initiated calls.** A call a tool initiates (an MCP bridge, a tool calling a tool) passing the same validation, authority and hook path, carrying its parent call id on the ledger, its nesting depth under a default bound. (REQ-POS-304)
7. **Tools kit cases.** The fixtures of deliverables 1–6 registered as `tools` kit cases, which T69 assembles into the kit's stages. (REQ-KRN-410, REQ-KRN-415)

## Out of scope

- The registry, `ToolDefinition` and the surface compiler: T54. The built-in tools, including exact-unique atomic edits and the output spill to handles, and the tools kit itself: T69.
- The `tools-mcp` client, through which REQ-POS-304's composed path runs: T82. The kernel's truncation guard and consecutive-malformed guard trip: T65.
- `DecisionPoint` and the approval stages: T55, T57, T58.
- Later slices: code-mode scripts (K3-F) and tool search or deferral (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b), LV-07 (T117, 1b).

## Acceptance criteria

- [ ] AC1 — A table-driven test feeds each failure class to intake and asserts the stage that catches it, in the fixed order; a valid call reaches the executor fake byte-identical; each repair is named and versioned, removable one at a time, applies only to a one-reading schema and leaves an ambiguous value unchanged; applied repair ids and the model id are on the call record and countable per profile; model repair runs only when enabled and records a `validation`-purpose call. The PR records which of REQ-POS-507's clauses this ticket verifies (the pipeline order and unchanged dispatch) and that its edit and spill clauses are verified by T69's built-ins. (REQ-KRN-410, REQ-KRN-411, REQ-POS-104, REQ-POS-507) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Name repair resolves a case-folded name, a declared alias and a dialect-prefixed name to their one tool; a name with two matches or none is rejected `unknown_tool` with at most five nearest names; with a provider fixture claiming strict mode, an argument violating the canonical JSON Schema 2020-12 is still rejected. (REQ-KRN-412, REQ-KRN-413) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A call failing intake produces no `DecisionPoint`, `EffectGate` or executor invocation (spies); it is answered on the same provider call id with its typed rejection and at most five JSON-pointer errors naming expected and received kinds, never a generic retry string; every proposed call in a run fixture yields exactly one `CallOutcome`, and each outcome moves the guard counter the mapping table names. (REQ-KRN-414, REQ-KRN-415, REQ-SCOPE-306) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each tool failure kind reaches the model as its typed class with a specific message; a tool declaring each timeout behaviour yields the matching result on a timeout. The PR records the SR-11 superseded clause (REQ-POS-602 against REQ-KRN-415: the error-class names) with both ids. (REQ-POS-602) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A native and a `submit` final output each go through the validate, repair and strict stages within K1's repair bound; a fixture final output truncated at `max_tokens` is neither accepted nor repaired. (REQ-KRN-416, REQ-SCOPE-306) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — With no classifier a call is `exclusive`; a planned batch never holds two calls with conflicting keys or more than `maxParallelCalls`; results report in source order; an ordering hint splits a batch but never merges one; a streamed call starts early only when classified safe, and an unknown or unresolvable tool runs in sequence; the classifier is absent from the model-visible surface. (REQ-KRN-418, REQ-POS-203, REQ-POS-404) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The preview handed to a `DecisionPoint` spy is computed after strict validation from the repaired arguments, shows them in full, and carries the derived requirements and effect class; a tool whose metadata claims a grant gets none; an escalation is checked per call at execution and recorded with its typed outcome; a tool-initiated fake call passes the same path, carries its parent call id and is refused past the default nesting bound. (REQ-KRN-404, REQ-POS-210, REQ-POS-304) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-410, -411, -412, -413, -414, -415, -416, -418, REQ-POS-104, -203, -507 and REQ-SCOPE-306 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-POS-404 (INJ-01g) and REQ-POS-602 (INJ-01f) on LV-01 at GATE-LIVE-1 (T121), and at GATE-LIVE-0 (T101) only if the case or step is among the three gate cases; REQ-KRN-404 and REQ-POS-210 on LV-04 (T115, 1b); REQ-POS-304 on LV-07 (T117, 1b) once T82's MCP bridge lands. Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-412 by INJ-01m (a case-folded built-in name) and REQ-KRN-416 by INJ-01u (a final output cut by `max_tokens`), both in LV-01's runs; AC2 and AC5 cover the same branches at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — ADRs: SD-136, SD-137 and SD-138. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-404
REQ-KRN-410
REQ-KRN-411
REQ-KRN-412
REQ-KRN-413
REQ-KRN-414
REQ-KRN-415
REQ-KRN-416
REQ-KRN-418
REQ-POS-104
REQ-POS-203
REQ-POS-210
REQ-POS-304
REQ-POS-404
REQ-POS-507
REQ-POS-602
REQ-SCOPE-306

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (no failed call reaches an executor; metadata never confers authority; current authority per call), **one ledger identity** (one recorded outcome per call), **live-first acceptance**, **reserved strings** (the registered rejection codes and outcome kinds only), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-136 Intake pipeline implementation of the CallOutcome mapping; SD-137 Final-output pipeline implementation; SD-138 Concurrency classifier implementation.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-178, SD-180 (T13); SD-015 (T16); SD-135 (T54).
- **Anchors to re-confirm at build time:** K3:1768, :1776–1784 (the row anchors); K3:784–1015; P1:641; P2:919, :926; P3:1010; P4:982; P5:710; P6:765; A4:573.
- **Kit:** this ticket adds `tools` kit cases; the kit and its docs page are T69's.
- **REQ-POS-507's clause split** (an assignment record, not a map gap): the row is stamped here; its pipeline clauses are verified here, and its edit and spill clauses by T69's built-ins (AC1), and the row closes on LV-01 with both.
- **Open questions and gaps:**
  - Gap MAP-HAR R-POS304 (class 2): REQ-POS-304 stays here at fixture layer; its composed closure is on T82 and LV-07 (AC8).
  - Gap MAP-RUN G-6 (class 1): REQ-POS-602 is re-homed here by assignment, not amendment.
  - SR-11 (design governs): REQ-POS-602 against REQ-KRN-415 (AC4).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-01m and INJ-01u for this ticket's residual rows (AC8); nothing here is withheld.
