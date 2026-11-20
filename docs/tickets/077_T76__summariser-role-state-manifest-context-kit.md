# T76 — Summariser role, state manifest; context kit

- **Sequence:** 77 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T44, T75
- **Run:** `implement-spec spec=docs/tickets/077_T76__summariser-role-state-manifest-context-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1030 changed lines excl. generated/fixtures

## Goal

Complete `context`'s compaction with the model-backed summariser role bound in the plan, its template, output cap, repair nudge and recorded fallback to eviction; summary caps and replacement; `compaction`-purpose usage and its charging; the state manifest fold over the ledger with the code-rendered state block, its token budget and the INV-K2-1 and INV-K2-2 invariants. Run STATE-PRES-1 (T75's battery) as the kit's S3 stage, and assemble the `context` conformance kit (S0–S4) and its docs page.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-523](../2_canonical_spec.md#req-req-krn-523), [REQ-KRN-524](../2_canonical_spec.md#req-req-krn-524), [REQ-KRN-529](../2_canonical_spec.md#req-req-krn-529), [REQ-KRN-535](../2_canonical_spec.md#req-req-krn-535), [REQ-KRN-536](../2_canonical_spec.md#req-req-krn-536), [REQ-KRN-537](../2_canonical_spec.md#req-req-krn-537), [REQ-KRN-538](../2_canonical_spec.md#req-req-krn-538), [REQ-KRN-539](../2_canonical_spec.md#req-req-krn-539), [REQ-KRN-549](../2_canonical_spec.md#req-req-krn-549), [REQ-KRN-557](../2_canonical_spec.md#req-req-krn-557)
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1) section text above its table (the `context` part, its kit and its C0 slice); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-06b, HOST-06d and INJ-10m (the conditions AC9 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K2:1403, :1404, :1409, :1417, :1418, :1419, :1420, :1421, :1433, :1443 (`docs/design/K2_context_compaction.md`)
  - K2-B §summariser and K2-D, the state manifest, block and STATE-PRES-1: K2:625–887 and K2:1032–1157 (`docs/design/K2_context_compaction.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T19 (SD-048: `StandaloneKit` and the stage runner); T34 (SD-065: the canonical accounting semantics and purpose domain); T44 (SD-085: `createModelClient`); T52 (SD-131, SD-132: context events, epochs and handles); T75 (SD-143, SD-144: the state manifest fold, STATE-PRES-1, and compaction knobs and resolution).

## In scope — deliverables

1. **The summariser role.** A model role bound in the plan; its request built from the stable tier with tools disabled and the covered span, without instruction files or the previous state block, under a template knob and an output cap; an off-template summary given one repair nudge and then the recorded fallback to eviction; summaries capped by `summaryMaxTokens`, replaced on update rather than appended, with each update's size recorded. (REQ-KRN-523, REQ-KRN-524)
2. **Usage and charging.** Compaction usage tagged with purpose `compaction`, provider compaction iterations summed from the usage record, reported as its own cost line; a summariser call charged to `model_calls`, tokens and cost but not to `steps`; a refused reservation for it switching the compaction to eviction mode. (REQ-KRN-529, REQ-KRN-557)
3. **The state manifest and block.** T75's fold run over ledger facts in classes S1–S9 for C0, an absent fact kind recorded as an empty class and never inferred from model text; a code-rendered state block at the head of the history tier after every applied native compaction, superseding the last, which no strategy can omit; `stateCarrier: 'off'` refused by production compositions; the block's token budget with overflowing items moved to handles behind a count line, never dropped; INV-K2-1 (recorded manifest digest equal to the recomputed one and the block present before the next main request, else `failed/invariant_violated`) and INV-K2-2 (no handle unbound; each covered span and cleared body bound in the same event; live handles listed in the block). (REQ-KRN-535, REQ-KRN-536, REQ-KRN-537, REQ-KRN-538, REQ-KRN-549)
4. **STATE-PRES-1 and the `context` kit.** STATE-PRES-1 as the kit's S3 stage, each compaction component passing every check REQ-KRN-539 names, per summariser stub and per trigger, with the repetition count it sets, before it is published or used as a factor level; the kit's S0–S4 stages on T19's runner, with T66's and T75's cases; the part's docs page. (REQ-KRN-539)

## Out of scope

- The compaction chain, planners, resolution, the reactive path, limits, knobs and the battery's definition: T75. The assembler: T66. Context events and handles: T52.
- The model client and its usage records: T44, T45. Budget reservations: T36. The kernel's handling of `failed/invariant_violated`: T51.
- Later slices: the C1 classes and slices of REQ-KRN-535, provider-native compaction (hand-off §5.1).
- The live closures: LV-06 (T116, 1b), LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The summariser's request holds the stable tier with tools disabled and the covered span, and no instruction file or prior state block; its output is capped; an off-template reply gets one repair nudge, and a second off-template reply falls back to eviction with the fallback recorded. (REQ-KRN-523) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A summary over `summaryMaxTokens` is capped; an update replaces the earlier summary in the assembled request and records its size. (REQ-KRN-524) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Compaction usage carries purpose `compaction` with provider iterations summed and shows as its own cost line; a summariser call moves `model_calls`, tokens and cost and leaves `steps` unchanged; with the reservation refused, the compaction runs in eviction mode. (REQ-KRN-529, REQ-KRN-557) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The fold over a fixture lineage yields each C0 class from ledger facts alone, records an absent class as empty, and ignores model text claiming state; after each applied native compaction one code-rendered block heads the history tier and supersedes the previous; a strategy that omits it is refused; a production composition with `stateCarrier: 'off'` refuses at construction. (REQ-KRN-535, REQ-KRN-536) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — A block over its token budget moves the overflow to handles with a count line and loses no item; a tampered manifest digest, or a request missing the block, ends `failed/invariant_violated`; no compaction or edit leaves a handle unbound, each covered span and cleared body is bound in the same event, and the block lists the live handles. (REQ-KRN-537, REQ-KRN-538, REQ-KRN-549) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — STATE-PRES-1 runs as the kit's S3 stage over every C0 compaction component, each summariser stub and each trigger, 5 repetitions, with identical results each time; a component with a seeded state loss fails it. (REQ-KRN-539) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The `context` kit passes S0–S4 with no kernel import; the docs page exists and its snippets run against the kit's fixtures. (REQ-KRN-539) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-523, -524, -529, -535, -536, -537, -538 and -549 on LV-06 (T116, 1b); REQ-KRN-557 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); the CI row REQ-KRN-539 on LV-11's CI-11a (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC9 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-523 on LV-06 by INJ-06b (an off-template summary twice in a row); REQ-KRN-536's refusal branch by HOST-06d (the reference-agent composition built with `stateCarrier: 'off'`, model-free); REQ-KRN-557 on LV-10 by INJ-10m (a summariser call near the step ceiling and one whose reservation is refused). AC1, AC3 and AC4 cover the same branches at fixture layer. The live condition itself is owed to T105, T116 and T121 and recorded by this contract's leg-closure record AC. (REQ-KRN-523, -536, -557) *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-523
REQ-KRN-524
REQ-KRN-529
REQ-KRN-535
REQ-KRN-536
REQ-KRN-537
REQ-KRN-538
REQ-KRN-539
REQ-KRN-549
REQ-KRN-557

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; research knobs refused by product compositions), **one ledger identity** (the manifest is a fold over ledger facts; harness state rebuilt from Run-plane facts), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19); SD-065 (T34); SD-085 (T44); SD-131, SD-132 (T52); SD-143, SD-144 (T75).
- **Anchors to re-confirm at build time:** K2:1403, :1404, :1409, :1417–1421, :1433, :1443 (the row anchors); K2:625–887; K2:1032–1157.
- **Kit:** the `context` kit (S0–S4, STATE-PRES-1 at S3) and docs page are this ticket's.
- **Size:** MAP-HAR R-SIZE names this candidate near the ceiling because of the STATE-PRES-1 battery; T75 now defines the battery (SD-143), so this ticket runs it.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-06b, HOST-06d and INJ-10m for this ticket's residual rows (AC9); nothing here is withheld.

> Amended 2026-11-20: this ticket also depends on T75a, the run-time insert at chain row 76a of `00_MANIFEST.md` (`076a_T75a__state-manifest-fold-and-state-pres-1.md`; see that manifest's `## Plan extensions` line of 2026-11-20T18:13:58Z). By the coordinator's ruling of 2026-11-20 on T75's plan check, a gitignored work file cited by name and SHA256, `2026-11-20-T75-ruling-1.txt` (`bcee9499768f6887f0545308bec634a52bf8fcd161b30bc4f1a2acec60229d38`), T75's deliverable 5 (the state manifest fold and the STATE-PRES-1 battery), its AC9 and its SD-143 ADR moved to T75a. Where this contract names T75 as the source of the fold, of STATE-PRES-1 or of SD-143 (its Goal, Load, deliverables 3 and 4, Out of scope, Notes and Size), read T75a. SD-144 stays T75's. T75a exports, for this ticket: the fold and its digest, from `@heniochos/context`'s entry, which deliverable 3 renders as the block and INV-K2-1 recomputes; the recorded-run oracle; and, from a cases module in `packages/context/test/`, the battery's runner, its fixture and variants, the four summariser stubs, the seeded state-loss component that AC6 names, and the battery's kit cases, which this ticket's kit runs at S3 (deliverable 4). The battery takes the request renderer as an input. This ticket passes its assembler with the code-rendered block, which replaces T75a's test-only stand-in carrier, and runs the stubs and X's summary-reuse clause, which T75a's model-free run could not. D-T75a-1 lists the state classes whose fact kinds were unstated at T75a, and D-T75a-2 records S4's paths and exit codes, empty at C0 for REC.2 by the operator's answer of 2026-11-20T17:55:17Z, "Empty at C0, for REC.2 (Recommended)". This contract's K2 lines for the manifest, the block, INV-K2-1, INV-K2-2 and STATE-PRES-1 are K2-C §5.2–§5.4 and §5.6 (K2:903–1029), not K2-D, by the coordinator's ruling 2 of 2026-11-20 on T75 (`2026-11-20-T75-ruling-2.txt`, SHA256 `8b66a6ed4d85fbe026a1fd744e1679690f297999601ff67b9cacd36f1302f31b`); read them with the Load's K2 lines.

> Amended 2026-11-20: split at the summariser seam by the coordinator's ruling of 2026-11-20 on this ticket's plan check, which sized it at about 2,305 changed lines raw, about 3,230 with the build's 40% margin, against its 1,030-line budget read at 1.75 times. Both are gitignored work files, cited by name and SHA256: `2026-11-20-T76-ruling-1.txt` (`97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`) and `T76-plan-check.md` (`acb7fd4a30ec5f40dbba87118d12d857807802cfe93b3f9fbb3fa61c4c2b955d`). The run-time insert T76a, at chain row 77a of `00_MANIFEST.md` (`077a_T76a__summariser-role-and-compaction-charging.md`; see that manifest's `## Plan extensions` line of 2026-11-20T22:02:25Z), takes from this contract: deliverable 1, the summariser role (REQ-KRN-523, REQ-KRN-524); deliverable 2, usage and charging (REQ-KRN-529, REQ-KRN-557); AC1 to AC3; AC9's INJ-06b and INJ-10m; AC8's legs for REQ-KRN-523, -524, -529 and -557; and AC6's four summariser-stub cells, which run with the summariser on this ticket's kit S3 grid, with X's summary-reuse clause. Where the Goal, Load, Out of scope or Notes, or the 2026-11-20 note above, name this ticket as the source of the summariser, its charging, the stubs' runs or X's summary-reuse clause, read T76a. The four ids go with those ACs: T76a stamps them, and the generated index keeps them at this ticket. This ticket keeps deliverables 3 and 4 over `summarize-oldest`'s eviction mode, AC4 to AC7 (AC6 without the stub cells), AC8 for REQ-KRN-535 to -539 and -549, AC9's HOST-06d and the universal phase-gate AC, and it stamps REQ-KRN-535, REQ-KRN-536, REQ-KRN-537, REQ-KRN-538, REQ-KRN-539 and REQ-KRN-549 (ruling 1, rule 1); REQ-KRN-539's per-stub clause is met at T76a. By the ruling's seam, this ticket builds the kit's S3 grid with a component list and a stub list as inputs, leaves `summarize-oldest`'s summariser mode unbuilt beyond its eviction mode, and makes the state block excludable from a request by an option its ADR names; T76a passes that option and the stubs, and changes no landed body, schema or kind table. By the same ruling, `handles` in `heniochos/context/compaction-recorded@1` widens from 1 to 10 here (contracts 0.30.4, additive; recorded in this ticket's ADR as an amendment of ADR-251's bound, for REC.2); the refused summariser reservation's record is T76a's; and the production refusal of `stateCarrier: 'off'` is proven by a tooling test against the built packages. The size budget stays 1030.
