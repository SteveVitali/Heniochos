# ADR-251: The compaction chain, its record, window resolution, knobs and the state port

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T75
- **Requirement ids:** REQ-KRN-515, -516, -517, -518, -519, -520, -521, -522, -530, -532, -558, REQ-POS-103, -407, -506, -1301 (C0 slices); SD-144 (owned); D-T52-1 (closed); SD-131, SD-132 (ADR-194 to ADR-196) and SD-133 (ADR-232) consumed
- **Spec:** §9.1, §9.6, §4.2; K2 §4.3–§4.12 (K2:647–887), K2-C §5.2 and §5.3 (K2:903–931), K2:1395–1402, :1410, :1412, :1444; coordinator rulings 1 and 2 (`docs/planning/work/_coordinator/2026-11-20-T75-ruling-1.txt`, `-ruling-2.txt`)

## Context

K2-B designs `context/compact` as a chain of pure planners. Any summary must come from a recorded, host-executed call, and each `compact` directive gets one overlay record, `context.compaction.recorded`.

Four facts shaped the C0 build:
- **The record's size.** T52 left the record's body and kind fields to this ticket (D-T52-1). K2 §4.9 lists the covered items one by one (`covered: ItemRef[]`) and the bindings one by one. A `ContextItemRef` is up to 747 bytes and a `HandleBinding` up to 3,343, against the stores' 65,536-byte record limit, so a list of item refs cannot be bounded.
- **No fallback number.** `profiles` is C1 (gap MAP-HAR G-PROFILE). K2 states no numeric fallback window: K2:316 reports Pydantic's 200,000 as precedent only.
- **No grammar for the precondition.** compose's knob precondition grammar names only slot and component facts, so it cannot express "the run reaches the trigger".
- **The split.** Ruling 1 moved the state manifest fold and the STATE-PRES-1 battery to T75a (SD-143, AC9). It left the body and its `state` member final here, behind an injected state port.

## Decision

**The record** (`heniochos/context/compaction-recorded@1`, `contracts` 0.30.3, additive; `ContextCompactionRecordedBody` from `./harness`).
- It holds the directive, one of the five closed outcomes (`COMPACTION_OUTCOMES`) and the epoch. The epoch is the new one when the outcome is `applied`, and the current one otherwise.
- **`applied`.** The steps, at most 8, each with its component instance, its operation (`COMPACTION_OPS`; only `summarize` and `evict` occur at C0) and its item count.
- **`covered`.** The span form, decided here: one contiguous, pair-closed span, `{ from, through, items, kept }`, with at most 16 pinned items inside it kept verbatim. It is null when nothing applied.
- **`replacement`.** Summary, receipt and state block, at most 3. **`handles`.** The span's one `hist` binding.
- **`state`.** K2-C §5.2 and §5.3's `{ manifestDigest, lines, overflow }`, or null when nothing applied.
  - The digest, the line count, and the handles the overflow moved to, at most 9: one per class S1–S9. §5.2's overflow column moves S1's tail to `in:<n>`, S4's paths to a `hist:<n>` listing, and S8's surplus to `list_handles()`.
  - The shape comes from K2-C §5.2 (K2:903) and §5.3 (K2:920), per ruling 2.
- **The rest.** `stateCarrier`; the summary, when one applies (its call, span digest, optional template, tokens, attempts and an optional `evict` fallback for T76); the plan-bound summariser role, or `none`; the tokens before and after, with their method; the target, and the window with its provenance; the resolved thresholds, at most 16 by name; the rejected request on the reactive path; and the limit that ended the run.
- **The kind's fields.** `tooling/registry/kind-fields.json` states retention `replay`, tier C0 and content slots `ref`, `content` and `labelRef`. `pnpm registry` derives `maxBodyBytes` as 26,768.
- **The fold moves with the body.** T52's P-transcript fold now reads the span form. The replacement items take the span's place, before the first covered item, and T66's history render keeps the view's order, so the summary or receipt heads the epoch instead of following the kept tail.

**The window** (REQ-KRN-518; marked for REC.2 where K2 is silent). `resolveWindow` takes the request's capability window, or else a fallback that the composition declares (`ChainConfig.fallbackWindow`), recorded with provenance `fallback`. With neither, `createCompactionChain` refuses at construction, and `needs` refuses a request, both `window_unresolved`. No fallback number is written into the code.

**Triggers and targets** (`summarizeOldest`, `SUMMARIZE_OLDEST_KNOBS`; K2 §4.4's `default@1`).
- **Trigger.** `trigger` is `fraction` (the default) or `reserve`. Under `fraction` it fires at `triggerFractionOfWindow` (0.8) of the usable window, the window less the output reserve. Under `reserve` it fires when free context falls below `max(share × window, floorTokens)` (0.15 and 16,000).
- **Target and tail.** The target is `targetFractionOfWindow` (0.45) of the window. The verbatim tail is `min(keepRecent.tokens, keepRecent.maxFractionOfWindow × window)` (20,000 tokens and 0.15).
- **Runner knobs** (`COMPACTION_CHAIN_KNOBS`): `maxCompactionsPerTurn` (2), `minSavingsTokens`, `overflowAttempts` (1) and `overflowShrink` (0.7, 0.5, 0.35).
- **`minSavingsTokens`'s default is 1. This ticket chose it; K2 states none (REC.2).** The guard trips only when a compaction saved nothing and the trigger fires again by the next step; a profile rule (C1) can raise it.

**The precondition** (REQ-KRN-530; REC.2). The five threshold knobs (`THRESHOLD_KNOBS`) are declared in `context` with the precondition `reach-trigger`. `dormantKnobs` reports each one a plan sets when the run's largest input stays below the strategy's trigger. Each `KnobSpec` leaves compose's `precondition` unset, because compose's closed grammar cannot express this.

**The chain** (`createCompactionChain`).
- **`needs`.** The first component whose trigger fires, as the driver's implicit directive.
- **`explicit`.** Only `manual` and `phase_boundary`. `threshold`, `overflow`, an implicit flag or an unknown reason is refused `compaction_reason_invalid`, and a C1 reason `feature_unavailable`.
- **`onOverflow`.** A model-free need toward `overflowShrink[attempt] × rejected`, and the run's end once `overflowAttempts` is spent.
- **`plan`.** Pure: it walks the components with a re-measure after each and stops at the firing target. A plan that would leave the tail on a tool result is refused `plan_invalid`, as is one that keeps more than 16 pins. An unreachable target is `insufficient`, and a reactive one ends `failed/context_overflow`. `maxCompactionsPerTurn` counts the current turn's applied compactions and trips only when this compaction would apply. The thrash guard trips when the trigger fires within a step of a compaction that saved less than `minSavingsTokens`. Both end the run `failed/context_overflow`, `errorClass: 'compaction_limit'`.
- **`summaryRequest` and `finish`.** `finish` binds `hist:<n>` and captures the receipt and the state block, giving one record for one directive. A summary is accepted only as a completed `compaction`-purpose call already in the lineage (`summary_unrecorded` otherwise). `pendingSummary` finds the uncited one, so a resume reuses it.

**The state port** (ruling 2). `StatePort.record({ lineage, view })` returns `StateRecord`:
- **The input.** `lineage` is the run's recorded events up to the compaction point, in seq order, as `contracts`' `EventEnvelope`s. It is every event, so T75a's fold reads S2's inputs (`ledger.input.received` and `.steered`), S4's settled effects, S9's open effects and approvals (`effects.effect.intended`, `.settled` and `.resolved`; `authority.approval.requested` and `.resolved`) and §5.2's other kinds, with the view beside them.
- **The result.** The body's bounded `state` member, plus the optional block text that T76's renderer supplies.
- **The stand-in.** T75's tests use a stand-in typed by the port. T75a binds the fold behind it with no change to the chain.

## Consequences

- A real store loads `context.compaction.recorded` with no fixture entry, and all three family 9 kinds are held at `replay` (`packages/context/test/surface.test.ts`). `context` is 0.4.0, breaking-sized because of its refusal-table literal, with no dependents.
- **The landed tests that move with the fold.** T52's P-transcript case ("overlays and edits apply in seq order") now expects the compaction head first and the covered item after it. `test/support.ts`'s `fx.compaction` writes the span form. T66's assembly cases pass unchanged. No landed pin became an invariant, so no BM-TEST-01 commit was needed.
- The kernel's step loop is out of this ticket's scope (T51, T65). The kernel has no `context` edge yet, though its graph row (package-graph.csv:33) allows one. Driving the chain from the kernel's step goes to T94's composed run, a DEFERRALS row: threshold compaction before each `model_step`, the overflow retry, and the limit outcomes. So do the dormant report's place in the plan report and binding T75a's fold to the port. The cases' driver plays the kernel's part.
- **The citation slip (for REC.2).** Ruling 1 cited "K2-D (K2:1032–1157)" for the state manifest. The spec's §9.1 anchor list (spec:2607–2611) names K2-A, K2-B and K2-D but not K2-C (K2:893), which holds the state manifest (§5.2, K2:903) and STATE-PRES-1 (§5.4, K2:933).
- **The superseded clauses (SR-11).** REQ-KRN-518 governs REQ-POS-506's triggers "from the model profile". REQ-KRN-522 governs REQ-POS-407's "provider-native compaction is a selectable strategy": `provider-native` is C1, so the C0 chain offers no provider-native strategy. REQ-KRN-523's plan-bound role governs REQ-POS-103's model "named in the profile", so the record names the plan-bound role or `none`.

## Alternatives considered

- **A list of item refs, as K2 §4.9 sketches.** It is unbounded, and a cap low enough for one record would stop a long history from compacting at all.
- **A hard-coded fallback window** (Pydantic's 200,000). It would be an invented value, which G-PROFILE forbids.
- **Widening compose's precondition grammar.** That changes another part's closed grammar, which is out of scope. The reach-the-trigger reading is the context part's.
- **A state port that takes the view only.** The view has no inputs, settled outcomes or open work (ruling 2), so it cannot carry S2, S4 or S9.

## Revisit trigger

- A C1 strategy (`clear-tool-results`, `restructure`, `provider-native`, background) needs `cleared`, a second span or a provider block: that is a body revision `@2`.
- A profile `context-window` rule (C1) supplies windows and thresholds.
- REC.2 rules on the four decisions marked here: the span form, the declared fallback, the precondition's home and `minSavingsTokens`.
