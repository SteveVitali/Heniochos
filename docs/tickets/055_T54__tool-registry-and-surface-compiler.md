# T54 — Tool registry and surface compiler

- **Sequence:** 55 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T28, T29, T35
- **Run:** `implement-spec spec=docs/tickets/055_T54__tool-registry-and-surface-compiler.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 990 changed lines excl. generated/fixtures

## Goal

Start the `tools` part with its registry and surface compiler: `ToolDefinition` in one registry snapshot, exactly one declared effect class per tool with a classifier that can only lower it, capability requirements derived by a pure total function of the validated arguments, the pure surface compiler with a byte-stable digest recorded before any request whose surface changed, the three C0 `tools.*` kinds, MCP namespacing by configured server id, declared knobs with effect tests, strict-mode echo recording, and the `oneOf` schema lint. Its effect-class derivation is the mechanism Amendment 1's minimal C0 read-only and plan mode uses (A-11; REQ-POS-1306, implemented in T64).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, Amendment 1 with its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-ARCH-1400](../2_canonical_spec.md#req-req-arch-1400), [REQ-KRN-400](../2_canonical_spec.md#req-req-krn-400), [REQ-KRN-401](../2_canonical_spec.md#req-req-krn-401), [REQ-KRN-402](../2_canonical_spec.md#req-req-krn-402), [REQ-KRN-403](../2_canonical_spec.md#req-req-krn-403), [REQ-KRN-406](../2_canonical_spec.md#req-req-krn-406), [REQ-KRN-408](../2_canonical_spec.md#req-req-krn-408), [REQ-KRN-409](../2_canonical_spec.md#req-req-krn-409), [REQ-KRN-417](../2_canonical_spec.md#req-req-krn-417), [REQ-KRN-423](../2_canonical_spec.md#req-req-krn-423)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-301](../2_canonical_spec.md#req-req-pos-301)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-322](../2_canonical_spec.md#req-req-scope-322)
- **Spec sections:** [§9.3](../2_canonical_spec.md#s9-3) section text above its table (the `tools` part; its Tiers paragraph with the Amendment 1 HTTP MCP sentence); REQ-POS-1306's row in [§9.6](../2_canonical_spec.md#s9-6) as amended (A-11), read only for the effect-class hand-off to T64; [§3.4.2](../2_canonical_spec.md#s3-4-2) and `leg-amendments-r1.csv` conditions HOST-01j, INJ-01m, INJ-01k and HOST-07h.
- **Amendment 1:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R30b/R30a (REQ-POS-1306), item A-11 (OQ-04), whose ADR T64 owns.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K3:1764, :1765, :1766, :1767, :1770, :1772, :1773, :1783, :1791 (`docs/design/K3_tools_aci.md`)
  - P3:1007 (`docs/research/P3_pi_openclaw.md`)
  - A4:589 (`docs/research/A4_prior_program_lessons.md`)
  - O1 synthesis, Appendix B.4 (REQ-ARCH-1400's source; the spec's [Appendix B.4](../2_canonical_spec.md#appx-b4))
- **Hand-off:** `docs/decomposition-prompt.md` [§4.8](../decomposition-prompt.md#reserved-strings) and [§4.9](../decomposition-prompt.md#precedence) (`capability@2` governs where REQ-KRN-403 names `capability@1`; the registered effect-class spelling).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-301).
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148; SD-154 adopter-schema normalisation and untrusted-schema validation); T3 (SD-024, SD-026); T9 (SD-032 the effect lifecycle types: the effect classes and idempotency modes and the pure idempotency-key derivation); T12 (SD-040 component model types); T16 (SD-015); T21 (SD-055); T27 (SD-053 the knob declaration and validator); T28 (SD-067 REQ-RUN-320/-321's key input and exclusion rule over T9's derivation, and `RecoveryPlan`); T29 (SD-104 `contains` over the closed scope forms); T35 (the model capability record and the per-call strict echo).

## In scope — deliverables

1. **The registry (SD-135).** Every callable tool as a `ToolDefinition` in one registry snapshot with the metadata REQ-KRN-400 lists and its provenance; a duplicate tool id refused with a typed reason. (REQ-KRN-400)
2. **Effect classes.** Exactly one declared class per tool from the registered effect-class vocabulary, recorded with its vocabulary version on every effect intent, an unknown class treated as `irreversible` by consumers; a per-call classifier that may only lower the class in caution order, a throwing classifier yielding the declared class; a first-party definition without an effect spec refused, and a foreign tool without an admitted mapping `irreversible`. This derivation is what T64's minimal read-only and plan mode filters on (A-11). (REQ-KRN-401, REQ-KRN-402, REQ-SCOPE-322)
3. **Capability requirements.** Requirements from the reserved capability vocabulary (`capability@2` under the precedence rule) as kind plus structured scope, derived by a pure total function of the validated arguments, empty only for `pure` tools, with scope semantics agreeing with T29's `contains`. (REQ-KRN-403)
4. **The surface compiler.** A pure compiler over the inputs REQ-KRN-423 lists (registry snapshot, toolset, profile rules, capability record, exposure and hydration state), producing a byte-stable surface with a digest; surface names unique after dialect mangling; MCP tools namespaced by configured server id, a collision being a compile refusal; the requested strict mode recorded per tool and the provider's echo per call (through T35's record), a mismatch a recorded warning, an unrepresentable schema recorded and sent non-strict. (REQ-KRN-423, REQ-KRN-408, REQ-KRN-417)
5. **Tool events.** `tools.surface.recorded` at the point REQ-KRN-406 fixes for a changed surface, with the declarations replay needs to reproduce the declared set; `tools.call.rejected` for every intake failure; `tools.mcp.connected` and `tools.mcp.refused`; other tool facts on `effects.*` and `sandbox.*` with captured content by reference. (REQ-KRN-406, REQ-POS-301)
6. **Knobs and the schema lint.** Every configurable tool or provider field a declared knob (T27) with an observable effect and an effect test; the lint warning on type constraints inside `oneOf` branches and recommending root-level `properties`. (REQ-KRN-409, REQ-ARCH-1400)
7. **Tools kit cases** for the above, for T69's tools kit.

## Out of scope

- Tool intake and the output pipeline: T68. The built-in coding tools and the tools kit: T69. The `tools-mcp` stdio client and the HTTP refusal: T82. `decide` and the authorization brand: T55. Labels and flow facts: T70. Each consumes SD-135.
- REQ-POS-1306's minimal mode itself (removing write tools, the read-only-workspace shell profile): T64 (A-11's ADR), with the sandbox profile in T61.
- Later slices: `tools.task.status` (REQ-KRN-406, C1); profile tool-surface rules (REQ-KRN-423, C1); REQ-KRN-424's fuller tool-surface rules (C1).
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases), LV-07 (T117, 1b, at GATE-LIVE-1), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — A registry snapshot holds built-in, package, MCP-imported and host-authored fixture tools as `ToolDefinition`s with every listed field and provenance; a duplicate id is refused with a typed reason. (REQ-KRN-400) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every effect intent records the class with its vocabulary version; a consumer given an unknown class treats it as `irreversible`; a classifier returning a higher class is clamped to the declared class, and a throwing one yields the declared class; a first-party tool without an effect spec is refused, and a foreign tool without a mapping is `irreversible` in both the authority and effect layers. (REQ-KRN-401, REQ-KRN-402, REQ-SCOPE-322) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A property test over generated valid arguments shows the requirement function is total and deterministic, returns an empty list only for `pure` tools, and uses the `capability@2` spellings; its scopes agree with T29's `contains` on a shared vector set. (REQ-KRN-403) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The compiler gives byte-identical surfaces and digests for identical inputs and a new digest when any one input changes; two configured MCP servers whose tool names collide after mangling fail compilation, never renamed; a server's self-reported name never appears in a surface name. A filter by effect class yields a surface with no tool above `observe`, which T64 consumes for REQ-POS-1306 (A-11). (REQ-KRN-423, REQ-KRN-408) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The surface records the requested strict mode per tool; a call whose echoed strict state differs records a warning; an unrepresentable schema is recorded as such and sent non-strict. (REQ-KRN-417) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `tools.surface.recorded` precedes any request whose surface differs from the last recorded, and replaying the recorded events reproduces the declared tool set; an intake failure emits `tools.call.rejected`; no other `tools.*` kind is emitted at C0, and arguments and results are content references. The PR records the SR-11 superseded clause (REQ-POS-301 against REQ-KRN-423, the added and removed deltas) with both ids. (REQ-KRN-406, REQ-POS-301) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Every configurable field appears in the knob registry with an effect test that fails when the knob is ignored; the lint flags a fixture schema with types inside `oneOf` branches and passes one with root-level `properties`. (REQ-KRN-409, REQ-ARCH-1400) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-401, -402, -403, -406, -417 and -423, REQ-POS-301 and REQ-SCOPE-322 on LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1, all cases); REQ-KRN-400 and -408 on LV-07 at GATE-LIVE-1 (T117, 1b); REQ-ARCH-1400 and REQ-KRN-409 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-402 on LV-01 by HOST-01j (a testkit tool whose classifier throws, yielding the declared class) and INJ-01m (a read-only allowlisted shell call lowered to `observe`, never above the declared class); REQ-SCOPE-322 by INJ-01k (an MCP tool with no admitted per-tool mapping treated as `irreversible`); REQ-KRN-408 on LV-07 by HOST-07h (two configured server ids colliding after mangling, a compile refusal). AC2 and AC4 cover the same branches at fixture layer, and the public compose API and the classifier are the seams. The live condition itself is owed to T101, T117 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-402, REQ-SCOPE-322, REQ-KRN-408) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADRs: SD-135; the PR records the precedence reading of gap MAP-HAR G-CAP (`capability@2` and the registered effect-class spelling). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-1400
REQ-KRN-400
REQ-KRN-401
REQ-KRN-402
REQ-KRN-403
REQ-KRN-406
REQ-KRN-408
REQ-KRN-409
REQ-KRN-417
REQ-KRN-423
REQ-POS-301
REQ-SCOPE-322

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (unknown is `irreversible`; a classifier only lowers within the declared class), **reserved strings** (`capability@2`, the effect-class vocabulary and the C0 `tools.*` kinds exactly; only exact registered entries admit writes), **one ledger identity** (the surface recorded before the request), **library of parts**, **live-first acceptance**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-135 `ToolDefinition`, effect-class and capability-requirement derivation, surface snapshot type, `tools.*` events (consumers T55, T66, T68, T69, T70, T82).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-026 (T3); SD-032 (T9); SD-040 (T12); SD-015 (T16); SD-055 (T21); SD-053 (T27); SD-067 (T28); SD-104 (T29).
- **Anchors to re-confirm at build time:** K3:1764–1791 (the row anchors); P3:1007; A4:589.
- **Open questions and gaps:**
  - OQ-04 (answered, Minimal mode): written as Amendment 1 item A-11 (R30) on REQ-POS-1306, owned by T64; this ticket's effect-class derivation is its mechanism (AC4). Nothing is withheld.
  - OQ-02 (answered, Mixed): the residual cells of REQ-KRN-402 and REQ-SCOPE-322 (LV-01) and REQ-KRN-408 (LV-07) are now defined by HOST-01j, INJ-01m, INJ-01k and HOST-07h (AC9); none stays unscorable.
  - Gap MAP-HAR G-CAP (class 1): precedence and the reserved values settle the spellings (AC10).
  - SR-11 (design governs): REQ-POS-301 against REQ-KRN-423 (AC6).
