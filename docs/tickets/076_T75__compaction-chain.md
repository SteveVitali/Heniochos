# T75 — Compaction chain

- **Sequence:** 76 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T66
- **Run:** `implement-spec spec=docs/tickets/076_T75__compaction-chain.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1190 changed lines excl. generated/fixtures

## Goal

Build `context`'s compaction chain on the model-free path: pure planners applied as overlays, the `context/compact` chain with `summarize-oldest` and its model-free eviction mode, call and result pairing, trigger and target resolution with provenance, the reactive overflow path, implicit and explicit `compact` directives, the per-turn limit and thrash guard, declared knobs with `dormant` reporting, and one compaction record per directive that opens a numbered epoch. It also defines the state manifest fold and the STATE-PRES-1 scenario battery every compaction component must pass (SD-143).

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-POS-506](../2_canonical_spec.md#req-req-pos-506)
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-515](../2_canonical_spec.md#req-req-krn-515), [REQ-KRN-516](../2_canonical_spec.md#req-req-krn-516), [REQ-KRN-517](../2_canonical_spec.md#req-req-krn-517), [REQ-KRN-518](../2_canonical_spec.md#req-req-krn-518), [REQ-KRN-519](../2_canonical_spec.md#req-req-krn-519), [REQ-KRN-520](../2_canonical_spec.md#req-req-krn-520), [REQ-KRN-521](../2_canonical_spec.md#req-req-krn-521), [REQ-KRN-522](../2_canonical_spec.md#req-req-krn-522), [REQ-KRN-530](../2_canonical_spec.md#req-req-krn-530), [REQ-KRN-532](../2_canonical_spec.md#req-req-krn-532), [REQ-KRN-558](../2_canonical_spec.md#req-req-krn-558), [REQ-POS-1301](../2_canonical_spec.md#req-req-pos-1301)
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-POS-103](../2_canonical_spec.md#req-req-pos-103), [REQ-POS-407](../2_canonical_spec.md#req-req-pos-407)
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1) section text above its table (the `context` part and its C0 slice).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K2:1395, :1396, :1397, :1398, :1399, :1400, :1401, :1402, :1410, :1412, :1444 (`docs/design/K2_context_compaction.md`)
  - P1:640 (`docs/research/P1_mastra_voltagent.md`)
  - P11:689 (`docs/research/P11_eleven_system_study.md`)
  - P4:992 (`docs/research/P4_opencode_kilo_qwen_gemini.md`)
  - P5:709 (`docs/research/P5_batteries_harness_libraries.md`)
  - K2-B, compaction: K2:625–887; K2-D, the state manifest and STATE-PRES-1: K2:1032–1157; the adopted C0 window defaults K2:410 and K2:732 (`docs/design/K2_context_compaction.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 records for REQ-POS-103, REQ-POS-407 and REQ-POS-506).
- **Earlier tickets:** T12 (SD-039: the model seam types and `ModelErrorClass@1`); T13 (SD-179: `AssemblyRecord` and segment types); T52 (SD-131, SD-132: context events, epochs and handles); T66 (SD-133: the assembler).

## In scope — deliverables

1. **Planners, the chain and pairing.** Compaction strategies as pure, deterministic planners that never call a model, applied as overlays that delete no event or content, a summary taken only from a host-executed, recorded `compaction`-purpose call and reused on replay and resume; the `context/compact` chain running its ordered components with re-measurement after each until the firing component's target is met, yielding exactly one compaction event listing every applied step; `summarize-oldest` with its model-free eviction mode as the C0 family; one `context.compaction.recorded` per `compact` directive, with its outcome from the closed set; no strategy separating a tool call from its result and no kept tail starting on a result. (REQ-KRN-515, REQ-KRN-516, REQ-KRN-517, REQ-KRN-522, REQ-KRN-558, REQ-POS-1301)
2. **Resolution and the reactive path (SD-144).** Triggers and targets resolved per request from the capability record's window, or from the adopted K2 C0 default recorded with provenance `fallback` (gap MAP-HAR G-PROFILE); with compaction bound and no resolvable window, a refusal at construction or admission and never a silent disable; the automatic trigger on free context below the configurable share-and-floor maximum; on a context-overflow error or stop, a model-free compaction toward a shrinking fraction of the rejected size, the kernel retrying the step up to `overflowAttempts`, an unreachable target ending `failed/context_overflow`, with no further successful model call needed; pinned content preserved and a receipt event carrying a handle to the evicted history. (REQ-KRN-518, REQ-KRN-519, REQ-POS-407, REQ-POS-506, REQ-POS-1301)
3. **Directives and limits.** Threshold compaction applied by the driver ahead of each `model_step`, its record an implicit `compact` directive; explicit `compact` directives only for non-threshold reasons from the closed `CompactionReason` set; `maxCompactionsPerTurn` and a thrash guard ending the run `failed/context_overflow` with `errorClass: 'compaction_limit'`. (REQ-KRN-520, REQ-KRN-521)
4. **Records, epochs and knobs (SD-144).** Each applied compaction recording its resolved thresholds, the window with its provenance and the tokens before and after with theirs, plus the strategy, trigger, model, input range and output, summaries citing retained messages by id, and opening a numbered epoch the next `AssemblyRecord` carries; every compaction knob a declared knob with an effect test, threshold knobs declaring their reach-the-trigger precondition and reporting `dormant`. (REQ-KRN-532, REQ-KRN-530, REQ-POS-103, REQ-POS-407)
5. **The state manifest fold and STATE-PRES-1 (SD-143).** The fold over K2-D's state items and the STATE-PRES-1 scenario battery, which this ticket's components pass before use and T76 runs as its rows' acceptance. (no requirement id of this ticket; shared decision SD-143, consumed by T76 and T116)
6. **Context kit cases.** The fixtures of deliverables 1–5 registered as `context` kit cases, which T76 assembles. (REQ-KRN-515, REQ-KRN-530)

## Out of scope

- The model-backed summariser, summary caps, summariser charging and the fallback to eviction, the state block, INV-K2-1 and INV-K2-2, and running STATE-PRES-1 as row acceptance: T76. The `context` kit and docs page: T76.
- The assembler: T66. Context events and handles: T52. The kernel's step retry loop around the overflow path: T51, T65.
- Later slices: `clear-tool-results`, `evict-to-handle`, `restructure`, `provider-native` and background mode (REQ-KRN-522's C1 slice, which also holds REQ-POS-407's provider-native clause), the C1 slices of REQ-KRN-516, and `profiles`' `context-window` rule (hand-off §5.1).
- The live closures: LV-06 (T116, 1b) and LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — A planner fixture with a model-client spy shows no model call; after compaction every event and content ref is still readable; a summary appears only from a recorded `compaction`-purpose call that precedes the compaction event, and replay and resume reuse it unchanged. (REQ-KRN-515) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — With two components, the second's trigger firing runs both in order with a re-measure after each, stops at the firing component's target, and yields one compaction event listing both steps; each `compact` directive in a run fixture has exactly one `context.compaction.recorded` with a closed-set outcome; `summarize-oldest` in eviction mode runs with no model. (REQ-KRN-516, REQ-KRN-522, REQ-KRN-558) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A property test over generated histories finds no compaction that splits a tool call from its result and no kept tail opening on a result. (REQ-KRN-517, REQ-POS-1301) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Triggers and targets follow the capability record's window per request; with no window, the K2 default is used and recorded with provenance `fallback`; with compaction bound, no window and no fallback, construction or admission refuses with a typed reason; the automatic trigger fires at the configured share-and-floor bound; pinned content survives and the receipt event names a handle to the evicted history. The PR records the SR-11 superseded clause (REQ-POS-506's triggers "from the model profile", against REQ-KRN-518) with both ids. It also records REQ-POS-407's SR-11 superseded clause with both ids: provider-native compaction "is a selectable strategy", against REQ-KRN-522, which places `provider-native` at C1, so the design governs and the C0 chain offers no provider-native strategy. (REQ-KRN-518, REQ-POS-407, REQ-POS-506) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A fake model returning a context-overflow error, and one returning the window-exceeded stop, each trigger a model-free compaction toward a geometrically shrinking target and a step retry up to `overflowAttempts`; an unreachable target ends `failed/context_overflow`; no further successful model call occurs on the path. (REQ-KRN-519, REQ-POS-407, REQ-POS-1301) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Threshold compaction is recorded as an implicit `compact` directive before the `model_step`; an explicit directive with a reason outside `CompactionReason` is refused; exceeding `maxCompactionsPerTurn`, and a thrash fixture, each end `failed/context_overflow` with `errorClass: 'compaction_limit'`. (REQ-KRN-520, REQ-KRN-521) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Each applied compaction's record carries the resolved thresholds, the window and the token counts with their provenance, the strategy, trigger, model, input range and output, with retained messages cited by id; the next `AssemblyRecord` carries the new epoch number. The PR records the SR-11 superseded clause (REQ-POS-103's model "named in the profile", against REQ-KRN-523's plan-bound role) with both ids. (REQ-KRN-532, REQ-POS-103) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Every compaction knob has a declared effect test that fails when the knob is ignored; a plan that cannot reach a threshold knob's trigger reports `dormant`. (REQ-KRN-530) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The STATE-PRES-1 battery runs over the state manifest fold, and `summarize-oldest` in eviction mode passes it; the battery is exported for T76 and T116. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-515, -516, -517, -518, -519, -520, -521, -522, -532, -558, REQ-POS-103, -407, -506 and -1301 on LV-06 (T116, 1b); the CI row REQ-KRN-530 on LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-518's refusal clause by HOST-06a (an admission with no resolvable window, model-free, in each LV-06 job); AC4 covers it at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — ADRs: SD-143 and SD-144. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-515
REQ-KRN-516
REQ-KRN-517
REQ-KRN-518
REQ-KRN-519
REQ-KRN-520
REQ-KRN-521
REQ-KRN-522
REQ-KRN-530
REQ-KRN-532
REQ-KRN-558
REQ-POS-103
REQ-POS-407
REQ-POS-506
REQ-POS-1301

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (compaction knobs declared with effect tests), **one ledger identity** (compaction is an overlay; nothing is deleted; an unknown is typed), **live-first acceptance**, **reserved strings** (`context.compaction.recorded` and the closed outcome and reason sets), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-143 State manifest fold and STATE-PRES-1 scenarios; SD-144 Compaction knobs, trigger and target resolution with provenance, dormant reporting.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-039 (T12); SD-179 (T13); SD-015 (T16); SD-131, SD-132 (T52); SD-133 (T66).
- **Anchors to re-confirm at build time:** K2:1395–1402, :1410, :1412, :1444 (the row anchors); K2:625–887; K2:1032–1157; K2:410, :732; P1:640; P4:992; P5:709; P11:689.
- **Kit:** this ticket adds `context` kit cases; the kit and its docs page are T76's.
- **Open questions and gaps:**
  - Gap MAP-HAR G-PROFILE (class 1): the adopted K2 defaults govern the C0 fallback; `profiles` is C1, and no value is invented (AC4).
  - SR-11 (design governs): REQ-POS-506 against REQ-KRN-518 (AC4); REQ-POS-407's provider-native clause against REQ-KRN-522, whose C1 slice holds it (AC4); REQ-POS-103 against REQ-KRN-523 (AC7).
  - OQ-02 (answered, Mixed): Amendment 1 defines HOST-06a for REQ-KRN-518 (AC10); nothing here is withheld.

> Amended 2026-11-20: split at the state-manifest seam by the coordinator's ruling of 2026-11-20 on this ticket's plan check, which sized it at about 2,460 changed lines raw, about 3,440 with the build's 40% margin, against its 1,190-line budget read at 1.75 times. Both are gitignored work files, cited by name and SHA256: `2026-11-20-T75-ruling-1.txt` (`bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`) and `T75-plan-check.md` (`77dd49eee6c955ee6bef6e911af6a7f411c803eec8d1b663408160bbc31e92cf`). The run-time insert T75a, at chain row 76a of `00_MANIFEST.md` (`076a_T75a__state-manifest-fold-and-state-pres-1.md`; see that manifest's `## Plan extensions` line of 2026-11-20T18:13:58Z), takes from this contract: deliverable 5, the state manifest fold over K2's state items S1 to S9 and the STATE-PRES-1 scenario battery, exported for T76 and T116; AC9; and AC11's SD-143 ADR, with the SD-143 ownership in Notes and the Goal's last sentence. T75a registers the battery's kit cases, so deliverable 6 covers deliverables 1 to 4. This ticket keeps deliverables 1 to 4 and 6, AC1 to AC8, AC10 for its rows, AC11's SD-144 ADR, D-T52-1 and the universal phase-gate AC, and it stamps the ids whose ACs it meets (ruling 1, rule 1). `context.compaction.recorded`'s body stays this ticket's: D-T52-1's bounded `heniochos/context/compaction-recorded@1`, its `maxBodyBytes` and its `kind-fields.json` entry, with the `state` member in its final, bounded shape, which the SD-144 ADR states. This ticket's chain takes the state manifest through an injected state port and exports the port's type; by ruling 2 (`2026-11-20-T75-ruling-2.txt`, `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`), the port's input is the run's recorded lineage up to the compaction point, typed over `contracts` types only, and its result is the bounded `state` member. The manifest and STATE-PRES-1 are K2-C §5.2 and §5.4 (K2:903, :933), not K2-D. The member's declared shape is §4.9 (K2:795); its tests fill the port with a stand-in. T75a supplies the real fold behind it and changes neither the body, its schema, the kind table nor this chain. The size budget stays 1190.
