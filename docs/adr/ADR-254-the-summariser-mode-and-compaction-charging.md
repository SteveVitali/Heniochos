# ADR-254: The summariser mode and compaction charging

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T76a
- **Requirement ids:** REQ-KRN-523, REQ-KRN-524, REQ-KRN-529, REQ-KRN-557; REQ-KRN-539's per-stub clause at fixture layer (T76 stamps the row). These items were in T76's contract (deliverables 1 and 2, AC1 to AC3, AC9's INJ-06b and INJ-10m, those rows' AC8 legs and AC6's four stub cells). They land here by the coordinator's ruling 1 of 2026-11-20 (`2026-11-20-T76-ruling-1.txt`, SHA256 `97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`). SD-065, SD-143, SD-144 and SD-133 are consumed.
- **Spec:** §9.1 (rows 2639–2641, 2659); K2 §4.3 (K2:647–712), §4.4 (K2:717), §4.6 (K2:748, :759–761), §4.9 (K2:783–809), §4.10–§4.14 (K2:811–875), §5.4 (K2:949, :968); F5, F6.

## Context

T75 left `summarize-oldest`'s summarising path as a seam: `ChainConfig.summariser`, `summaryRequest` and `finish` with a recorded summary, always `attempts: 1`. T76 added the state block and `AssemblyInput.excludeStateBlock` (ADR-253) for this ticket. `context` imports `contracts` only and makes no model call (K2:635), so the reservation, the call and the charge are the composition's (D-T75-3). The body, its schema, `contextNeed` and the kind table cannot change.

## Decision

1. **The request.** `summaryRequest(plan)` returns `SummaryRequest`: T75's `need`, `purpose` and `spanDigest`, plus `attempt`, `maxOutputTokens` (`summaryMaxTokens`, the call's output cap) and `assembly`. The composition spreads `assembly` into its `assemble` input. `assembly` is `{ need, excludeStateBlock: true, summary }`, so instruction files stay out (the `summarize` view renders no context tier) and the previous state block stays out through T76's option, by its ADR-253 name. Tools are disabled by the view's empty allowed-tools restriction.
2. **Two assembler changes** (design findings, coordinator ruling 1 for T76a, condition 5).
   - **The span by position.** The `summarize` view selected its span by seq. A later compaction's span starts at the earlier head, whose items carry the earlier record's seq, which is after the kept tail's. So a seq range dropped the tail or refused `span_unknown`. The view now takes the drafts from the first one `from` names through the last one `through` names, in view order. `summarise.the-request-holds-the-stable-tier-and-the-span` fails on the old filter: its span-count check sees fewer chunks, or the battery's second request refuses.
   - **The template and the nudge as segments.** `AssemblyInput.summary` (`SummaryInstruction`) renders, after the span, the template as a structural `framework` segment whose `ref` is the template's `ImmutableRef`. A repair nudge adds the reply it repairs, a `model` segment naming that reply's `model.call.completed`, then the nudge as a second `framework` segment. `contextNeed`'s `summarize` member is unchanged; the segments are recorded in the stored assembly. No stop-rule case fired.
3. **The template.** `summarize-oldest`'s `template` knob (`SUMMARY_TEMPLATE_SCHEMA`) holds its headings. The default is K2:709's sections: Goal, Constraints and Preferences, Progress (done, in progress and blocked, in the instruction), Key Decisions, Next Steps, Relevant Files, Critical Context. A reply is on template when each heading is a `## <heading>` line of its own (`missingHeadings`); order is not checked. `summary.template` cites `templateRef(template)`: its schema ref is context's own `heniochos/context/summary-template@1` with the digest of the knob's schema, as `CONTEXT_REASONS` names its domain, and its digest is the template's.
4. **The cap.** A reply over `summaryMaxTokens` is cut to its longest prefix within the cap at a character boundary (`capReply`), and the cut text is captured as the summary item. The template is checked on the capped text, so what is checked is what is applied. `summary.tokens` is the applied summary's count.
5. **The nudge and the fallback.** `maxSummaryAttempts` (K2:717, default 1) counts repair nudges after the first reply, and a record's `attempts` is the calls made: at most `1 + maxSummaryAttempts`. `nudge(plan, { lineage })` returns the next `SummaryRequest` (`attempt + 1`) when the lineage's last compaction reply is off-template and a nudge is left, else null. `pendingSummary` now counts each reply's `attempt` since the last record, so a resume continues the count. `finish` applies an on-template reply. Once the nudges are spent, an off-template reply falls back to eviction: the summarising step's op becomes `evict`, no summary item is placed, and `summary` carries `{ call: the last reply's completion, spanDigest, template, tokens: the last reply's capped count, attempts, fallback: 'evict' }`. An off-template reply with a nudge left is refused `summary_off_template`.
6. **The update rule.** A later compaction's span starts at the earlier head, so the earlier summary is covered: it is replaced in the next request, never appended, and kept in the new record's `hist` handle, which its receipt names. Each update records its size in `summary.tokens`.
7. **A refused reservation** (coordinator ruling 1 for T76, point 2). `finish(plan, { lineage, refused: true })` evicts and records `model: { role }`, the summarising step as `evict` and no `summary` member, with no contracts change. A reader tells the three eviction records apart:
   - a model-free plan records `model: 'none'`;
   - a refused reservation records `model: { role }` and no `summary` member;
   - a nudge's fallback records `model: { role }` and `summary.fallback: 'evict'`.

   K2 §4.6 and §4.12 record this case as `summary.fallback: 'evict'` with the refusal (K2:761, :850). That needs a `summary.call` that no call supplies, so the reading is marked for REC.2. A summariser error, refusal or timeout (K2:848) takes the refused-reservation form once T94 binds it: `finish` with `refused`, because no completed reply exists to cite. That is also for REC.2.
8. **The usage line** (`usageLines(calls)`). It is computed in `context` over the usage and cost records the composition reads back for each completed call. Each charge is `usageCharge`, so one model call and its tokens and never a step. The lines are `purposeLines`, so `compaction` is its own line beside `main`'s. A line's tokens add each call's provider iterations through `combineIterations`, each iteration resolved by `observationId` to the record its `usage` names; an unresolved one leaves the total unknown. Cost joins as each call's `CostRecord`, checked by `checkCost`, with `reported` and `estimated` each summed by `sumMoney` and kept apart. `context` prices nothing. Iterations inside a `main` call (provider-native compaction) are C1's, marked for REC.2. Budget's own purpose projection (`packages/budget/src/projection.ts`) stays the enforcement view.
9. **The stubs and the grid.** `STATE_PRES_GRID` now lists `SUMMARISING` (`summarize-oldest` with the role bound) beside the eviction subject, with `SUMMARY_STUBS` (`test/fixtures/summary.fixture.ts`).
   - **The stubs' forms.** `faithful`, `lossy` and `hallucinating` are template-shaped forms of T75a's meanings, and their threshold cells apply a summary. `empty` stays off-template, so its threshold cells run the nudge and the fallback. On the overflow trigger every cell is model-free (K2:748) and records `model: 'none'`. T75a's `STUBS` are unchanged.
   - **The driver's additive step** (`test/state-pres.ts`). It renders and records each summariser request through the assembler with its own call ordinal (1,000 + n, and 2,000 + n for the nudge) and purpose `compaction`, outside `h.requests`. It asks `chain.nudge` after each reply. A new crash point, `before-nudge`, falls between the first reply and the nudge. The cells T76 ran are unchanged: the default crash list and every T76 check are as they were. `twins` gained an optional payload view whose default is the identity.
   - **X at the nudge boundary.** The resumed process makes the nudge's call alone. Its record equals the uncrashed run's in every member but `summary.call`, which names the nudge's completion one event later, after the resume. That reading of K2:968's "byte-identical" is for REC.2.
   - **Inputs changed, not checks.** T75's `compact.summary-only-from-a-recorded-call` and T75a's summarising-path test in `state.test.ts` now answer with template-shaped replies, because their old texts predate the template. Their checks are unchanged.
10. **The knobs C0 declares.** `summaryMaxTokens` (2,000), `template` and `maxSummaryAttempts` (1) join `SUMMARIZE_OLDEST_KNOBS`, each with an effect test in `COMPACTION_KNOB_EFFECTS`. K2:717's `keepRecentTokens` is T75's `keepRecent`. No other summariser knob is declared at C0.
11. **The composition half, for T94** (D-T75-3 note): the guard's reservation with purpose `compaction`, the call through T44's `createModelClient` with `maxOutputTokens` and the rendered `assembly`, the nudge's second call, a refused reservation passed to `finish` as `refused`, and the charge to model calls, tokens and cost and never to steps.

## Consequences

- `context` is 0.6.0. The semver gate sizes the change as breaking: `CompactionChain` gained `nudge`, and `summaryRequest` and `finish` changed their signatures. `contracts` does not move. No body, schema, `kind-fields.json` entry or kind table changes, and no graph edge is added.
- The kit's S3 now runs 4 stub cells per trigger and crash point beside the eviction cells, and the kit's time grows. ADR-255 records the child cap.
- **For REC.2:**
  - the refused-reservation form;
  - the summariser-error form;
  - the nudge-boundary X reading;
  - `maxSummaryAttempts` counting nudges;
  - a heading check that does not check order;
  - the template's context-owned schema ref;
  - provider iterations in `main` calls.
- **A performance note, for REC.2** (coordinator ruling 2 for T76a, item 3). `assemble`'s `finish` serializes the artifact twice (`canonicalize`, then `digest`), and `prepareHistory` re-scans every item for credentials on each render. A profile put about 40% and 35% of `assemble`'s time there. Neither is changed here.

## Alternatives considered

- **A refusal from `finish` to ask for the nudge.** That uses a refusal as control flow. A separate `nudge` call keeps `finish` total for the cases it records.
- **Recording a refused reservation as `summary.fallback: 'evict'`.** That needs a `summary.call` that no call supplies, so a contracts change. The coordinator ruled for `model: { role }` with no member.
- **Checking the template before the cap.** That would apply a capped summary that lost a heading.
- **A seq-range span with a widened `contextNeed`.** `contextNeed` is landed, and the positional filter needs no new member.

## Revisit trigger

Reopen this decision when any of these happens:
- REC.2 rules on the refused-reservation or the summariser-error form;
- T94 binds the summariser call and its charge;
- a provider-native compaction strategy (C1) reports iterations inside a `main` call;
- K2's template or nudge rules are recalibrated.
