# T66 — Context assembler

- **Sequence:** 67 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T43, T52, T53, T54
- **Run:** `implement-spec spec=docs/tickets/067_T66__context-assembler.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures

## Goal

Build the `context` assembler over T13's `AssemblyRecord` type: the stable, context and volatile tiers, segment metadata on every request chunk, candidate cache boundaries with a lookback-guard position, prefix stability within an epoch, append-only tool-set change rendering, and chunk reuse by reference on resume. Every model-visible input becomes a ledger fact, so each request can be rebuilt from the ledger alone.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-500](../2_canonical_spec.md#req-req-krn-500), [REQ-KRN-501](../2_canonical_spec.md#req-req-krn-501), [REQ-KRN-502](../2_canonical_spec.md#req-req-krn-502), [REQ-KRN-503](../2_canonical_spec.md#req-req-krn-503), [REQ-KRN-504](../2_canonical_spec.md#req-req-krn-504), [REQ-KRN-505](../2_canonical_spec.md#req-req-krn-505), [REQ-KRN-506](../2_canonical_spec.md#req-req-krn-506), [REQ-KRN-507](../2_canonical_spec.md#req-req-krn-507), [REQ-KRN-533](../2_canonical_spec.md#req-req-krn-533)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-204](../2_canonical_spec.md#req-req-pos-204), [REQ-POS-205](../2_canonical_spec.md#req-req-pos-205), [REQ-POS-324](../2_canonical_spec.md#req-req-pos-324)
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1) section text above its table (the `context` part and its C0 slice).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K2:1378, :1379, :1380, :1381, :1382, :1383, :1384, :1385, :1413 (`docs/design/K2_context_compaction.md`)
  - P2:920, :921 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1030 (`docs/research/P3_pi_openclaw.md`)
  - K2-A, the assembler: K2:365–616; the adopted C0 layout and window defaults K2:410 and K2:732 (`docs/design/K2_context_compaction.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-205).
- **Earlier tickets:** T12 (SD-134: the instruction-manifest and skills-index item type); T13 (SD-038, SD-179: the label type and joins, the `AssemblyRecord` and segment types); T43 (envelope profiles and the admission bound); T52 (SD-131, SD-132: context events, epochs and handles); T53 (the instruction manifest); T54 (SD-135: `ToolDefinition` and the surface snapshot).

## In scope — deliverables

1. **The three tiers (SD-133).** The stable tier from plan-rendered structural content only, byte-frozen for the run and identical across runs of one plan; the context tier with the instruction set, the metadata-only skills index and the runtime snapshot, rendered once at run start as request chunks, placed by the adopted C0 layout default (gap MAP-HAR G-PROFILE); instruction files in K5's order, each tagged with path, scope and digest, never summarised or compacted, skills-index changes effective at the next run; volatile notices after the last history chunk, a deterministic function of ledger state and recorded inputs, kept out of history and recorded through the request-body manifest, with no wall-clock time unless a knob enables the step's recorded time. (REQ-KRN-500, REQ-KRN-501, REQ-KRN-502, REQ-KRN-533, REQ-POS-205)
2. **Segments and the `AssemblyRecord`.** Each segment's seven metadata fields as the row lists them; only `plan` and `framework` segments structural; the record carried on `model.call.requested`; candidate cache boundaries where each of the stable, context and history tiers ends, and a lookback-guard position on bounded-lookback dialects, with nothing but volatile notices after the last boundary; every model-visible input a ledger fact. (REQ-KRN-504, REQ-KRN-505, REQ-POS-204)
3. **Prefix stability and tool-set changes.** Within an epoch each request's non-volatile chunk list a prefix of the next; any other change to an earlier provider-visible byte only with a recorded compaction or edit that opens a new epoch; a mid-run tool-set change rendered append-only where the dialect allows, else as a recorded `refresh_prefix` edit; tool-result caps equal before the request and at persistence; the kernel conformance test that asserts all of it. (REQ-KRN-503, REQ-KRN-506, REQ-POS-324)
4. **Reuse on resume.** Recorded stable, context and inherited history chunks reused by reference, never re-rendered into the request; a re-render only as a check, a mismatch recorded. (REQ-KRN-507)
5. **Context kit cases.** The fixtures of deliverables 1–4 registered as `context` kit cases, which T76 assembles into the kit's stages. (REQ-KRN-503, REQ-POS-324)

## Out of scope

- Token budgets, static-prefix admission, `ContextNeed` and the budget notice (REQ-KRN-508 to -511): T67.
- Context events, epochs, handles and edits: T52. The instruction manifest: T53. The tool registry and surface compiler: T54.
- Cache-marker placement under K4's caching rule (the model part reads the boundaries): T44, T45.
- Compaction: T75; the summariser, state manifest and the `context` kit itself: T76.
- Later slices: fork reuse (REQ-KRN-507's C1 slice) and REQ-KRN-506's C1 slices; `profiles`' `prompt-layout` rule (C1) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-06 (T116, 1b), LV-07 (T117, 1b).

## Acceptance criteria

- [ ] AC1 — Two runs of one plan render byte-identical stable tiers, with tool declarations in the plan's canonical order and framework text after author text; no later step of a run changes a stable-tier byte. (REQ-KRN-500) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The context tier is rendered once at run start and recorded as `content` request chunks holding the instruction set, a skills index with metadata only and the runtime snapshot; its placement follows the adopted K2 C0 default and no `profiles` rule is read; instruction files appear in K5's order tagged with path, scope and digest, a compaction fixture leaves them untouched, and a skills-index change mid-run shows only in the next run. (REQ-KRN-501, REQ-KRN-533) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Volatile notices appear only after the last history chunk and never in history; the same ledger state and recorded inputs give the same notice bytes; each is in the request-body manifest; no tier holds wall-clock time unless the knob is on, and then only the step's recorded time. The PR records the SR-11 superseded clause (REQ-POS-205 against REQ-KRN-501/-502: "outside the cacheable prefix") with both ids. (REQ-KRN-502, REQ-POS-205) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Every segment of a fixture request carries the seven metadata fields; a test over each source shows only `plan` and `framework` as structural; the `AssemblyRecord` rides on `model.call.requested`; each request of a recorded run is rebuilt byte for byte from the ledger alone. (REQ-KRN-504, REQ-POS-204) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The record exposes the three tier-end boundaries and, on a bounded-lookback dialect fixture, the lookback-guard position; a test finds nothing but volatile notices after the last boundary. (REQ-KRN-505) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A property test over a run's requests finds each epoch's non-volatile chunk list a prefix of the next; an injected change to an earlier byte with no compaction or edit record fails the conformance test, and the same change with a record opens a new epoch; tool-result caps are equal before the request and at persistence; these cases run as `context` kit cases. (REQ-KRN-503, REQ-POS-324) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — On an append-capable dialect fixture a mid-run tool-set change appends additions and removes by tool choice or an allowed-tools restriction with the declarations kept; on a dialect without it the change is a recorded `refresh_prefix` edit opening a new epoch. (REQ-KRN-506) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A resumed run reuses the recorded chunks by reference and its request carries no re-rendered copy; a forced re-render check that disagrees records the mismatch; no fork path is built. (REQ-KRN-507) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-505 and REQ-POS-204 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-507 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-500, -502, -503, -504, -506, REQ-POS-205 and -324 on LV-06 (T116, 1b); REQ-KRN-501 and -533 on LV-07 (T117, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — ADR: SD-133. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-500
REQ-KRN-501
REQ-KRN-502
REQ-KRN-503
REQ-KRN-504
REQ-KRN-505
REQ-KRN-506
REQ-KRN-507
REQ-KRN-533
REQ-POS-204
REQ-POS-205
REQ-POS-324

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (`context` depends on `contracts` only), **one ledger identity** (every model-visible input a ledger fact; the assembler holds no durable state of its own), **live-first acceptance**, **reserved strings** (`context.*` and `model.call.requested` as registered), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-133 The context assembler implementation over F-6b's AssemblyRecord type.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-134 (T12); SD-038, SD-179 (T13); SD-015 (T16); SD-131, SD-132 (T52); SD-135 (T54).
- **Anchors to re-confirm at build time:** K2:1378–1385, :1413 (the row anchors); K2:365–616; K2:410, :732; P2:920, :921; P3:1030.
- **Kit:** this ticket adds `context` kit cases; the kit and its docs page are T76's.
- **Open questions and gaps:**
  - Gap MAP-HAR G-PROFILE (class 1): the adopted K2 defaults govern the C0 layout; `profiles` is C1, and no value is invented (AC2).
  - Gap MAP-AUTH R8 (class 1): the label type and joins are in `contracts` (SD-038, T13), ahead of this ticket.
  - SR-11 (design governs): REQ-POS-205 against REQ-KRN-501/-502 (AC3).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.

> Amended 2026-11-19: this ticket also depends on T65c, the last of the run-time inserts at chain rows 66a to 66c of `00_MANIFEST.md` (`066a_T65a__lint-and-format-toolchain-and-reformat.md`, `066b_T65b__lint-fixes-contracts-authority-sandbox-egress-model.md` and `066c_T65c__remaining-lint-fixes-and-the-lint-gate.md`; see that manifest's `## Plan extensions` line of 2026-11-19T06:21:13Z). Its final gate also runs `pnpm format:check` and `pnpm lint` over the whole tree, and both exit 0. Its new and changed code follows `docs/contributing/style.md`, and any directive or `prettier-ignore` comment it adds is listed in its PR body under `## Lint and format exceptions`. The tree it starts from is formatted, so its size budget is read at up to 1.75 times its figure, by the operator's answer that the same `## Plan extensions` line quotes.
