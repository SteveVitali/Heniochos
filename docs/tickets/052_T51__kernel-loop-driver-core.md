# T51 — Kernel loop driver core

- **Sequence:** 52 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T37, T43, T44
- **Run:** `implement-spec spec=docs/tickets/052_T51__kernel-loop-driver-core.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1230 changed lines excl. generated/fixtures

## Goal

Build the core of the `kernel` driver as an optional composition: `createKernel`, a native `Participant` over a `RunSpec` and injected `RunEnv` seams, with no default provider, sandbox or store. It writes the run's header group with `compose.plan.bound` at seq 2 and drives the turn and step loop. An exhaustive handling table maps every fact class to a transition or a typed terminal outcome, so every turn and every run ends with exactly one typed outcome. The C0 host seams turn a throw or a malformed return into `seam_fault`. `kernel.*` events carry their directives in the payload, and every usage record carries its purpose tag.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-104](../2_canonical_spec.md#req-req-arch-104)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-100](../2_canonical_spec.md#req-req-krn-100), [REQ-KRN-101](../2_canonical_spec.md#req-req-krn-101), [REQ-KRN-102](../2_canonical_spec.md#req-req-krn-102), [REQ-KRN-103](../2_canonical_spec.md#req-req-krn-103), [REQ-KRN-104](../2_canonical_spec.md#req-req-krn-104), [REQ-KRN-105](../2_canonical_spec.md#req-req-krn-105), [REQ-KRN-123](../2_canonical_spec.md#req-req-krn-123), [REQ-KRN-130](../2_canonical_spec.md#req-req-krn-130), [REQ-KRN-133](../2_canonical_spec.md#req-req-krn-133), [REQ-POS-109](../2_canonical_spec.md#req-req-pos-109), [REQ-POS-201](../2_canonical_spec.md#req-req-pos-201), [REQ-POS-220](../2_canonical_spec.md#req-req-pos-220), [REQ-POS-300](../2_canonical_spec.md#req-req-pos-300), [REQ-POS-1300](../2_canonical_spec.md#req-req-pos-1300)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-147](../2_canonical_spec.md#req-req-dx-147)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-303](../2_canonical_spec.md#req-req-scope-303)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table (the kernel as an optional composition; its C0 slice); [§2.1](../2_canonical_spec.md#s2-1) (the runtime and harness seam); [§2.4](../2_canonical_spec.md#s2-4) invariants 2–3 (no part imports the kernel; public seams only).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A3:750 (`docs/design/A3_ontology_seed.md`)
  - A4:570 (`docs/research/A4_prior_program_lessons.md`)
  - K1:1406, :1407, :1408, :1409, :1410, :1411, :1429, :1436, :1439 (`docs/design/K1_loop_control_envelope.md`)
  - P1:646 (`docs/research/P1_mastra_voltagent.md`)
  - P11:688 (`docs/research/P11_eleven_system_study.md`)
  - P2:917, :942 (`docs/research/P2_deepseek_harness_cordis.md`)
  - P3:1006 (`docs/research/P3_pi_openclaw.md`)
  - U1:1396 (`docs/design/U1_sdk_packages.md`)
  - K1 Part 1, the kernel loop: K1:282–463 (`docs/design/K1_loop_control_envelope.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-201).
- **Earlier tickets:** T5 (SD-027, SD-028, SD-177); T12 (SD-039, SD-041, SD-192: model seam, `Participant` and engine ports, `PlanBinding`); T13 (SD-042, SD-178, SD-179, SD-191: outcomes, `CallOutcome`, `AssemblyRecord`, the envelope policy); T21 (SD-055); T23 (SD-058: header group order); T25 (SD-061: the run writer and lease); T26 (SD-052: compose events and the plan artifact); T35 (SD-082, SD-083, SD-084); T36 (SD-066); T37 (SD-068: the EffectGate); T43 (SD-075: the `ExecutionGuard`); T44 (SD-085, SD-086: the model client and credential handles).

## In scope — deliverables

1. **`createKernel` as a native `Participant`.** The harness slot filled through `Participant`, other planes reaching the run only through it and the Run-plane sinks; no part depending on the kernel, every mechanism it uses available from a standalone part or `contracts`; every part passing standalone adoption with no composition runtime. (REQ-ARCH-104, REQ-KRN-100, REQ-POS-220)
2. **`RunSpec`, `RunEnv` and `KernelParts`.** A run takes the `RunSpec` fields and injected `RunEnv` seams, links nothing by default, and refuses with a typed `refused` outcome when a required seam is missing; `KernelDefinition` carries the `PlanBinding`, and the kernel writes the header group with `compose.plan.bound` at seq 2. (REQ-KRN-101, REQ-DX-147)
3. **The turn and step loop and the handling table (SD-126).** The exhaustive table over every fact class REQ-KRN-105 lists, an unmapped fact ending `failed/internal`; exactly one terminal outcome per run from the closed set with reason and cause class; exactly one typed turn outcome per turn, with `max_tokens` truncation sticky; limits checked before each model call and the terminal reason recorded; scheduling, admission, gating, acceptance and termination as deterministic code, the model called only inside bounded inner loops. (REQ-KRN-105, REQ-KRN-103, REQ-KRN-104, REQ-POS-201, REQ-POS-1300, REQ-SCOPE-303)
4. **Determinism (property).** The model call answering a `model_step` or `subcall` directive as the only stochastic operation; strategy decisions, admission, retry, termination and acceptance as deterministic functions of the projection and recorded configuration. (REQ-KRN-102)
5. **Host seams.** The four C0 seams with defaults (`prepareRequest`, `finishTurn`, `decideRetry`, `afterOutcome`) returning typed decisions; the model stream function, message projection and hooks injected; a throw or malformed return converted to `failed/seam_fault` with the seam id. (REQ-KRN-123, REQ-POS-300)
6. **Events and usage (SD-127).** `kernel.*` payloads for family 17; loop events in the families REQ-KRN-130 names, each with its registry producer, directives carried in the payload of the event that executes them; one shared envelope for runs, steps, effects and the derived projections; every usage record purpose-tagged, judge spend never charged to the subject's budget. (REQ-KRN-130, REQ-POS-109, REQ-KRN-133)

## Out of scope

- Kernel admission and budget enforcement: T64. Loop control (cancellation, steering, retries, stop conditions): T65. Kernel durability and resume: T78. Kernel composition closure and census: T90.
- Context assembly, compaction and tools: T66–T69, T75. Strategies: T88. Verification: T89.
- The `ExecutionGuard`: T43. The model client: T44. The EffectGate: T37.
- Later slices: the C1 host seams (`admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool`) and the C1 slices of REQ-ARCH-104 and REQ-KRN-123 (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-10 (T105; T121), LV-09 (T118, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The kernel implements `Participant` with class `native`; a graph check finds no part importing `kernel`; with the kernel absent, each part's standalone adoption test passes. (REQ-ARCH-104, REQ-KRN-100, REQ-POS-220) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A run started with each required `RunEnv` seam missing in turn ends `refused` with a typed reason naming it; a static check finds no default provider, sandbox or store import; the header group carries `compose.plan.bound` at seq 2 and the `PlanBinding` digest. (REQ-KRN-101, REQ-DX-147) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A generated test enumerates every fact class and asserts its mapped transition or outcome; an injected unmapped fact ends `failed/internal`; every run fixture ends with exactly one terminal from the closed set, with reason and cause class. (REQ-KRN-105, REQ-KRN-103) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Each turn ends with exactly one typed outcome; a `max_tokens` truncation inside a turn stays the turn's outcome after a later normal step. The PR records the SR-11 superseded clause (REQ-POS-201 against REQ-KRN-104, the `blocked` and `aborted` names) with both ids. (REQ-KRN-104, REQ-POS-201) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Each limit is checked before the next model call and its terminal reason is recorded; a fixture shows no model call outside a bounded inner loop. (REQ-POS-1300, REQ-SCOPE-303) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Property row: replaying a recorded run with the model call served from the record gives identical strategy decisions, admission, retry, termination and acceptance (fixture plus an API report over the composed build, on LV-11 where the check runs, T106). (REQ-KRN-102) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Each C0 host seam, overridden to throw and to return a malformed value, ends the run `failed/seam_fault` with its seam id; overridden with a valid decision, the loop follows it. (REQ-KRN-123, REQ-POS-300) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Every loop event carries the producer the registry names; each directive is in the payload of its executing event; every usage record has a purpose tag from the closed set, and a judge call leaves the subject's budget unchanged. (REQ-KRN-130, REQ-POS-109, REQ-KRN-133) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-104, REQ-DX-147, REQ-KRN-101, -130, -133 and REQ-POS-109 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-103, -104, -105, REQ-POS-201, -1300 and REQ-SCOPE-303 on LV-10 (T105; T121); REQ-KRN-100 and REQ-POS-220 on LV-09 (T118, 1b); the HOST rows REQ-KRN-123 and REQ-POS-300 on LV-09 at GATE-LIVE-1 only (T118, 1b), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-104 and REQ-POS-201 on LV-10 by INJ-10g (a tool-use response rewritten into a length-truncated one, then a normal step); REQ-KRN-123 and REQ-POS-300, re-placed from COMPOSED to HOST, on LV-09 by HOST-09c (seam overrides, a throw and a malformed return in model-free kernel runs from the packed tarballs); REQ-KRN-133 by an Amendment 1 binding to LV-06's compactions at GATE-LIVE-1 and LV-10's INJ-10m at GATE-LIVE-0. AC4, AC7 and AC8 cover the same branches at fixture layer. The live condition itself is owed to T105, T116, T118 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-104, REQ-POS-201, REQ-KRN-123, REQ-POS-300, REQ-KRN-133) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — ADRs: SD-126 and SD-127. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-104
REQ-DX-147
REQ-KRN-100
REQ-KRN-101
REQ-KRN-102
REQ-KRN-103
REQ-KRN-104
REQ-KRN-105
REQ-KRN-123
REQ-KRN-130
REQ-KRN-133
REQ-POS-109
REQ-POS-201
REQ-POS-220
REQ-POS-300
REQ-POS-1300
REQ-SCOPE-303

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kernel is an optional composition; no part imports it; product defaults live in compositions), **one ledger identity** (the runtime/harness seam; harness parts rebuilt from Run-plane facts), **live-first acceptance**, **reserved strings** (the registered `kernel.*` kinds only), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-126 The exhaustive terminal-handling table over F-6b outcomes; SD-127 kernel.* family-17 payloads; directive-in-payload rule; lifecycle via ledger producers.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-150 (T2); SD-024, SD-026 (T3); SD-027, SD-028, SD-177 (T5); SD-033 (T10); SD-039, SD-041, SD-192 (T12); SD-042, SD-178, SD-179, SD-191 (T13); SD-015 (T16); SD-055 (T21); SD-058 (T23); SD-061 (T25); SD-052 (T26); SD-082, SD-083, SD-084 (T35); SD-066 (T36); SD-068 (T37); SD-075 (T43); SD-085, SD-086 (T44).
- **Anchors to re-confirm at build time:** K1:1406–1439 (the row anchors); K1 Part 1; U1:1396; A3:750; P1:646; P2:917, :942; P11:688; A4:570.
- **Kit:** the kernel census is T90's (HAR-21); this ticket adds no kit of its own.
- **Open questions and gaps:**
  - Gap MAP-F R-7 (class 2): the payload is T12's, the emission T26's and the header order T23's; the kernel writes the header group here (REQ-DX-147).
  - Gap MAP-HAR KRN-130 (class 2): re-confirm T23's run-writer API at build time.
  - SR-11 (design governs): REQ-POS-201 against REQ-KRN-104 (AC4).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-10g and HOST-09c, and the REQ-KRN-133 binding (AC10); nothing in this ticket is withheld.
