# T76a — Summariser role and compaction charging

- **Sequence:** 77a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T76
- **Run:** `implement-spec spec=docs/tickets/077a_T76a__summariser-role-and-compaction-charging.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 850 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes T76's summariser half. The coordinator split T76 at the summariser seam on 2026-11-20, after T76's plan check sized the whole ticket at about 2,305 changed lines raw (about 3,230 with the build's 40% margin) against its 1,030-line budget, read at 1.75 times (about 1,800). This ticket:
- builds `summarize-oldest`'s summariser mode on T75's chain: the request, the template, the output cap, one repair nudge, the recorded fallback to eviction, and the update rule;
- reports compaction usage as its own line, and charges a summariser call to model calls, tokens and cost but not to steps, with a refused reservation switching the compaction to eviction;
- runs STATE-PRES-1's four summariser-stub cells on T76's kit S3 grid;
- writes the summariser ADR, with the refused reservation's record that the coordinator's ruling fixes.

Each item moved here is cited from T76's contract, as `T76 deliverable n (moved)` or `T76 ACn (moved)`, and never restated. The design is K2's (Load). This ticket changes no landed event body, schema or kind table, and does not change T76's S3 runner beyond deliverable 4's rule.

This ticket was inserted at run time after T76. The lines cited below are at 99e137f, T75a's close. Re-confirm every file, symbol and line at build time, against the tree T76 leaves.

## Load (read these — do not re-read others)

- **The split's records** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256):
  - T76's plan check, `docs/planning/work/BUILD/inserts/T76a/T76-plan-check.md`, SHA256 `acb7fd4a30ec5f40dbba87118d12d857807802cfe93b3f9fbb3fa61c4c2b955d`: its D1 and D2, its proposed cut and its point 2;
  - the coordinator's ruling, `docs/planning/work/_coordinator/2026-11-20-T76-ruling-1.txt`, SHA256 `97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`: its "MOVES TO T76a" list, "THE SEAM", item 2 of "YOUR THREE POINTS", and "RULES FOR THE SPLIT".
- **T76's contract** ([`077_T76__summariser-role-state-manifest-context-kit.md`](077_T76__summariser-role-state-manifest-context-kit.md)), with its two dated notes:
  - deliverables 1 and 2, AC1 to AC3, AC6, AC8 and AC9;
  - for the boundary only: deliverables 3 and 4, AC4, AC5 and AC7.
- **What T76 lands** (re-confirm each by name):
  - its ADR, which names the option that excludes the state block from a request (ruling 1, seam item 3);
  - `docs/build/pr/T76.md` and `docs/build/runs/T76.md`, which list the items moved here;
  - the kit's S3 grid, with its component-list and stub-list inputs (seam item 1), and the kit's other stages and knob cases;
  - the code-rendered state block;
  - `heniochos/context/compaction-recorded@1` as T76 leaves it, with `handles` widened to 10 (ruling 1, point 1; contracts 0.30.4), and its `tooling/registry/kind-fields.json` entry.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-523](../2_canonical_spec.md#req-req-krn-523), [REQ-KRN-524](../2_canonical_spec.md#req-req-krn-524), [REQ-KRN-529](../2_canonical_spec.md#req-req-krn-529) and [REQ-KRN-557](../2_canonical_spec.md#req-req-krn-557), this ticket's rows;
  - for the boundary only:
    - REQ-KRN-522 (`summarize-oldest` and its eviction mode) and REQ-KRN-530 (every compaction knob declared with an effect test), T75's;
    - REQ-KRN-536 (the block) and REQ-KRN-539 (STATE-PRES-1 at S3), T76's;
    - [§9.6](../2_canonical_spec.md#s9-6)'s REQ-KRN-133 (the purpose tag), T51's.
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1), the section text above its table (the `context` part and its compaction); [§3.4.2](../2_canonical_spec.md#s3-4-2), and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`'s rows INJ-06b (:66) and INJ-10m (:96), with LV-01's REQ-KRN-133 binding (:113) for the boundary.
- **Design** (`docs/design/K2_context_compaction.md`):
  - the rows' anchors K2:1403, :1404, :1409 and :1443;
  - K2-B:
    - §4.1's boundary: K2 executes no model call (K2:625–635);
    - §4.3: the interfaces, the chain semantics, the execution sequence and the summariser request (K2:647–712; the request at :706–711);
    - §4.4's `summarize-oldest` row and its knobs (K2:717);
    - §4.6's overflow path and caps (K2:748, :759–761) and §4.7's iterations (K2:768);
    - §4.8, the standalone story and the kit's S2 and S3 (K2:775–781);
    - §4.9's `summary` and `model` members and the charging rule (K2:783–809);
    - §4.10 to §4.14 (K2:811–875);
  - K2-C, for the boundary: the block (§5.3, K2:920–932), and STATE-PRES-1's stubs and X (§5.4, K2:933–976; the stubs at :949, X at :968);
  - the evidence: F5 (K2:154–174), F6 (K2:175–193), F11's iterations (K2:265–290) and F16 (K2:341–351); §8.4's knob list (K2:1230).
- **Code** (at 99e137f; re-confirm as T76 leaves it):
  - `packages/context/src/compact.ts`:
    - `StrategyPlan.summarize` (:98), `SUMMARIZE_OLDEST_KNOBS` (:139) and `summarizeOldest` (:225);
    - `ChainConfig.summariser` (:349), `RecordedSummary` (:359) and `pendingSummary` (:467);
    - `CompactionChain.summaryRequest` and `finish` (:408–418, :607–619), and the walk's op choice (:689);
    - `applied`'s summary branch and its `model` and `summary` members (:766–888).
  - `packages/context/src/assemble.ts`: the `summarize` view (:506–519) and `assemble` (:791–869).
  - `packages/context/src/requests.ts`: `readRequest` (:84), and `lastRequest` (:135), which skips a summariser request (T67).
  - contracts:
    - `src/sources/context.ts`: `ContextCompactionRecordedBodySchema` (:121–210), its `applied`, `summary` and `model` members;
    - `src/sources/calls.ts`: `contextNeed` (:146–157);
    - `src/model/usage.ts`: `combineIterations` (:140), `usageCharge` (:325) and `purposeLines` (:357).
  - For the boundary only, imported by neither this ticket nor `context`: budget's purpose-separated projection (`packages/budget/src/projection.ts:130`), and `createModelClient` (`packages/model/src/client.ts:311`), through which the composition makes the summariser call (D-T75-3).
  - The battery, as T75a left it and T76 extends it:
    - `packages/context/test/state-pres.ts`: `BatterySubject.summariser` (:90–95), `BatteryInput.stubs` (:113–127), K2 §4.3's groups 1 and 2 in `runOnce` (:312–360), and `runBattery` (:581);
    - `packages/context/test/fixtures/state.fixture.ts`: `STUBS` (:120–126).
- **`DEFERRALS.md` rows:** D-T75-3 (the chain's composition, T94), which AC7 notes; for the boundary only, D-T75-2 (REQ-KRN-530's LV-11 leg), D-T34-3 and D-T70-6.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T34, T35 (with T44's `ModelClient`), T52, T66, T67, T73 (the kit-time cap), T75 and T75a, and T76's once it is written.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, T65a's (the 1.75 reading and the style gate) and T75a's.
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Earlier tickets:**
  - T13 (SD-179: the `AssemblyRecord` that `readRequest` reads);
  - T19 (SD-048: `StandaloneKit` and the stage runner);
  - T34 (SD-065: the purpose domain and the charge arithmetic);
  - T36 and T43 (the meter's reservations and the guard);
  - T44 (SD-085: `createModelClient`);
  - T52 (SD-131, SD-132: context events, epochs and handles);
  - T66 (SD-133: the assembler) and T67 (`lastRequest`);
  - T75 (SD-144: the chain and its body), T75a (SD-143: the fold and the battery) and T76 (its ADRs).

## In scope — deliverables

1. **The summariser mode** (T76 deliverable 1 (moved)). It runs on T75's chain seams: `ChainConfig.summariser` bound to the plan's role, a summarising plan's `summaryRequest`, then `finish` with the recorded summary, in K2 §4.3's three commit groups (K2:698–704). On top of them it adds:
   - **The request** (K2:706–711). It goes through T66's assembler's `summarize` view, which renders the stable tier with tools disabled and no context tier, so no instruction file. The previous state block stays out through T76's exclusion option, by the name T76's ADR gives it. The request carries the output cap.
   - **The template.** A knob whose default sections are K2's (K2:709), cited by the record's `summary.template`. A reply that misses the template's headings is off-template.
   - **The nudge and the fallback.** An off-template reply gets one repair nudge, a second `compaction`-purpose call. A second off-template reply falls back to eviction, recorded in the body's `summary` member (K2:711, :797).
   - **The cap and the update.** A summary is capped by `summaryMaxTokens`. An update replaces the earlier summary in the request, never appends it, and records its size (K2 F6).
   - **The knobs.** `summarize-oldest`'s summariser knobs (K2:717, :1230) join its knob registration, each declared with an effect test, as REQ-KRN-530 (T75's row) requires. The ADR says which of K2's summariser knobs C0 declares.
   - **Replay and resume** reuse the recorded summary and never summarise again (K2:645, :704; T75's `pendingSummary`).
   - **The chain's seams.** This ticket extends T75's `finish` input, `pendingSummary`, `summaryRequest`'s return and `SUMMARIZE_OLDEST_KNOBS` additively, so that a record can carry the nudge's attempts and fallback, or a refused reservation. That is not a stop.
2. **Usage and charging** (T76 deliverable 2 (moved)).
   - **The usage line.** It is built from contracts' `usageCharge`, `purposeLines` and `combineIterations` (T34, SD-065), which it never re-implements: purpose `compaction`, the provider's iterations summed from the usage record, reported as its own line beside `main`'s. The ADR records where the line is computed, and how cost joins it.
   - **The charge.** A summariser call is charged one model call, its tokens and its cost, and no step: `usageCharge` posts no step, and the call opens no `ledger.step.opened`.
   - **A refused reservation** for the summariser call (K2:761, :850) switches the compaction to eviction. By the coordinator's ruling (ruling 1, point 2), its record carries `model: { role }`, an applied step with op `evict`, and no `summary` member. Contracts do not change, and the ADR records it.
   - `context` imports `contracts` only. So the guard's reservation, the call itself and the kernel's charge are the composition's (deliverable 6; D-T75-3).
3. **STATE-PRES-1's summariser-stub cells** (T76 AC6 (moved), its four stub cells). These complete REQ-KRN-539's "for each summariser stub" clause at fixture layer. T76 stamps that row.
   - **The inputs.** On T76's kit S3 grid, this ticket passes the summarising `summarize-oldest` as a component input, and T75a's four stubs (K2:949) as the stub-list input, with T76's real block through the renderer.
   - **The cells** run on each trigger and crash point the grid runs, with 5 repetitions. On the overflow trigger the plan is model-free (K2:748), and the cell records that.
   - **X's summary-reuse clause** (K2:968) runs in each stub cell that crashes after the summary is recorded and before the record commits. The resumed process calls no summariser.
   - **The stubs' forms.** The stubs keep K2:949's four meanings. T75a's stub texts predate the template. Where a stub's meaning needs a summary that follows the template (faithful, lossy, hallucinating), this ticket passes a template-shaped form through the stub-list input and leaves T75a's fixture unchanged. `empty` stays off-template, so its cells run the nudge and the fallback. At least the faithful stub's cells apply a summary. The ADR records each stub's form, and which cells apply a summary.
4. **The seam with T76, and the stop rule** (ruling 1, "THE SEAM").
   - **T76 owns:**
     - the state block and its exclusion option, INV-K2-1 and INV-K2-2;
     - the kit's S0 to S4 stages, the S3 grid's runner and the docs page;
     - `summarize-oldest`'s eviction-mode run on the grid;
     - `compaction-recorded@1` as T76 leaves it, its `kind-fields.json` entry and the kind table.

     T75 owns the chain and T75a the fold and the battery.
   - **This ticket** adds the summariser mode, its request shape, the template, the output cap, the repair nudge, the recorded fallback, the update rule, the usage line and charging, and the four stub cells. It changes no landed body, schema, `kind-fields.json` entry or kind table.
   - **The grid.** This ticket passes the component and the stubs as the grid's inputs. If the grid's driver cannot make the nudge's second call through its inputs, the worker may extend the driver additively in `packages/context/test/`. No check, oracle, cell or pass rule of T75a's or T76's changes, and T76's own cells give the same results. The run ledger records the extension.
   - **The stop rule.** If the summariser mode would need a change to a landed body, schema or kind table, or a change to T76's runner beyond that extension, the worker stops. It returns to the coordinator before writing code around it, and never widens a body, a schema or `contextNeed` itself. The likely cases:
     - a nudge request that `contextNeed`'s `summarize` member cannot express (calls.ts:146–157);
     - an update that the body's one-span `covered` form cannot record (ADR-251);
     - a template or nudge segment that no `AssemblySegment` source fits.
5. **Kit cases.** Deliverables 1 to 3's fixtures are registered as `context` kit cases, which T76's kit stages run, as T75 deliverable 6 and T75a deliverable 5 registered theirs. They include K2:781's S2 case, `summarize-oldest` on the bare loop with a recorded summariser fixture, and a knob case for each summariser knob. Its cases module imports the part only as `@heniochos/context` and names only exports in that entry's API report (S1).
6. **Records.**
   - One ADR for the summariser mode (AC9).
   - The leg-closure rows, and a dated note on D-T75-3 for the composition half (AC7).
   - A summariser section appended to T76's `context` docs page, with one snippet its snippet test runs.
   - The run ledger and the PR body record the move: deliverables 1 and 2, AC1 to AC3, AC9's INJ-06b and INJ-10m, those rows' AC8 legs and AC6's four stub cells, moved from T76 by the coordinator's ruling 1 of 2026-11-20 (`2026-11-20-T76-ruling-1.txt`, SHA256 `97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`). The PR records REQ-KRN-539's per-stub clause as met here at fixture layer, with T76 as the row's stamping ticket.

## Out of scope

- **Everything T76 keeps** (ruling 1, "T76 KEEPS"):
  - deliverables 3 and 4, except the four stub cells;
  - AC4, AC5 and AC7, and AC6's other cells;
  - AC8 and AC9 for REQ-KRN-535 to -539 and -549, HOST-06d included;
  - the `handles` widening (ruling 1, point 1) and the tooling test for `stateCarrier: 'off'` (point 3);
  - the kit's runner, its stages and its docs page, apart from deliverable 6's section.
- **Earlier parts:**
  - the chain, the planners, eviction, window resolution, the overflow path, its knobs and the body: T75 (SD-144); this ticket extends the chain's seams only as deliverable 1 says;
  - the fold, the battery, its oracle and the stubs: T75a (SD-143);
  - the assembler: T66; `lastRequest`: T67;
  - the purpose domain and the charge arithmetic: T34; the meter and its reservations: T36; the guard: T43;
  - the model client and its usage records: T44, T45; the kernel's charge: T64.
- **The composition:**
  - the kernel's run of the summariser call (the reservation, the call, the nudge's call, the refusal handed to the chain, the charge): T94 (D-T75-3);
  - the plan's role binding through the binders: T90;
  - a summariser call that errors, times out or is refused by the provider (K2:848): the kernel's retry and T94's binding. This ticket's fallback covers the off-template and refused-reservation branches.
- **Later slices:**
  - provider-native compaction, background summaries and tool-result clearing (REQ-KRN-526, -528 and -525; tier C1);
  - the kit's mutation self-test (REQ-KRN-540, tier C1);
  - quarantine of summaries over tainted content (K2:865).
- **Label propagation** to the summary: REQ-SEC-704 is T70's, and its LV-06 leg is D-T70-6 (T116).
- **The live closures:** LV-06 (T116, 1b); LV-10 (T105 at GATE-LIVE-0, then T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — T76 AC1 (moved), through the chain's public functions over a fixture lineage with the summariser role bound.
  - The summariser's request, read back through `readRequest`, holds the stable tier with tools disabled and the covered span, with no context-tier chunk and no state block. That holds for a second compaction after a first, whose block the request does not carry. The request's output cap is `summaryMaxTokens`.
  - An off-template reply gets one repair nudge, a second `compaction`-purpose call. An on-template reply to the nudge is applied as the summary.
  - A second off-template reply falls back to eviction. The record's `summary` member carries its attempts and `fallback: 'evict'`, the step's op is `evict`, and no summary item replaces the span.
  - With T76's exclusion option not passed, the state-block clause's test fails.

  (REQ-KRN-523) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T76 AC2 (moved).
  - A reply over `summaryMaxTokens` is capped to it.
  - A second compaction replaces the earlier summary. The next main request holds one summary item, the new one, and the earlier summary is not rendered verbatim but stays inside a handle the request names.
  - Each update's size is recorded in `summary.tokens`.
  - A replay and a resume render the same summary without a new call.

  (REQ-KRN-524) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T76 AC3 (moved).
  - The fixture lineage holds main and compaction calls. The compaction call's usage record lists two iterations, one excluded and one included, each resolved to its record; the line's tokens equal `combineIterations` over them. The compaction line carries purpose `compaction` and is separate from `main`'s line.
  - A summariser call's charge is one model call with its tokens and cost; the cost is the call's `CostRecord`, checked by `checkCost` and summed with `sumMoney`, and `context` prices nothing. The lineage gains no step, so a step count read from it is unchanged.
  - With the reservation refused, the compaction applies in eviction mode. Its record carries `model: { role }`, an `evict` step and no `summary` member, and it validates against the landed `compaction-recorded@1`.
  - The guard's refusal and the kernel's charge in a composed run are AC7's note on D-T75-3.

  (REQ-KRN-529, REQ-KRN-557) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T76 AC6 (moved), its four stub cells (deliverable 3).
  - On T76's S3 grid, the summarising component passes STATE-PRES-1 with each of the four stubs, on each trigger and crash point the grid runs. Every cell has zero failed checks, and its request digests are identical over 5 repetitions.
  - In each stub cell that crashes between the recorded summary and the record, the resumed process makes no summariser call, and its record and next request are byte-identical to the uncrashed run's (X).
  - The faithful stub's cells apply a summary, and the `empty` stub's cells run the nudge and the fallback.
  - In the `empty` stub's cells, a crash after the first off-template reply and before the nudge's request resumes with the nudge's call alone, to the uncrashed run's record. If the grid's driver step cannot add this crash point, the ADR marks it for REC.2.
  - The component and the stubs reach the grid as inputs. Any extension of the grid's driver is additive, and T76's own cells give the same results with and without it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Kit cases (deliverable 5).
  - The package suite runs this ticket's kit cases, and each holds by named checks.
  - T76's kit passes S0 to S4 with them and with no kernel import, under T76 AC7's rule.
  - Each summariser knob has an effect test that fails if the knob's effect is removed.
  - The kit's time, measured through `runKit`, is recorded and is within CI-11a's 60 s child cap (chain notes, T73). If it is over, the worker stops and the coordinator raises it with the operator; the cap is never stretched.
  - The stub grid is 2 triggers × 4 stubs × 3 crash points × 5 repetitions, 120 runs (deliverable 3), plus AC4's nudge-boundary cells. The plan check times that grid at the base and records the time.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam (deliverable 4).
  - A `git diff` against T76's close shows no change to any landed event body's source, its `kind-fields.json` entry, the generated kind table, `contextNeed`, T75a's stub fixture, or T76's S3 runner beyond deliverable 4's extension.
  - The API report lists the new exports and each changed signature. `context`'s version moves as the semver gate requires, and `contracts` does not move.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — T76 AC8 (moved), for this ticket's rows. These are leg closures, a record of the owed legs, closed only by the leg tickets' evidence:
  - REQ-KRN-523, -524 and -529 on LV-06 (T116, 1b);
  - REQ-KRN-557 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. Every leg named here runs later, so a `DEFERRALS.md` row is opened at close for each.

  The worker also adds a dated note to D-T75-3. The note says that the summariser's composition half is T94's, and cites this ticket's fixture evidence. That half is:
  - the guard's reservation for the call, with purpose `compaction`;
  - the call through T44's model client, and the nudge's second call;
  - a refused reservation handed to the chain's `finish`;
  - the charge to model calls, tokens and cost, and not to steps.

  *(agentic · layer: engineered)*
- [ ] AC8 — T76 AC9 (moved), its INJ-06b and INJ-10m conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-KRN-523 on LV-06 by INJ-06b, and REQ-KRN-557 on LV-10 by INJ-10m. AC1 and AC3 cover the same branches at fixture layer. The live conditions are owed to T105, T116 and T121, and AC7 records them. (REQ-KRN-523, REQ-KRN-557) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The ADR for the summariser mode. It notes that T76's contract held these items, and that they land here by the coordinator's ruling 1 of 2026-11-20 (`2026-11-20-T76-ruling-1.txt`, SHA256 `97f28406bf01a8208e5dce1a58218b2d0c2828dc6e2fbf43dfb49e1bbeddc541`). It records:
  - the request: how the instruction files and the previous state block stay out, naming T76's exclusion option, and the cap's form;
  - the template knob, its default sections and the heading check;
  - the nudge's request, and what `summary.call`, `attempts` and `tokens` cite on a fallback;
  - the update rule, and how the earlier summary is covered;
  - the summariser knobs that C0 declares, and how `maxSummaryAttempts` (K2:717, default 1) counts the one repair nudge and the record's `attempts`;
  - the usage line: where it is computed, and how iterations and cost join it. Iterations inside a `main` call (provider-native compaction) are C1's, marked for REC.2;
  - the refused reservation's record (ruling 1, point 2): `model: { role }`, op `evict` and no `summary` member, with no contracts change. It says how a reader tells that record from a model-free plan's (`model: 'none'`) and from a nudge's fallback. K2 §4.6 and §4.12 record this case as `summary.fallback: 'evict'` with the refusal (K2:761, :850), so it is marked for REC.2. It also says which of the three forms a summariser error (K2:848) takes once T94 binds it;
  - the stubs' forms, which cells apply a summary, and any extension of the grid's driver;
  - the composition half handed to T94.

  Each point where K2 is silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T76 with their ACs (T76 ruling 1, rule 1). The manifest's generated index keeps them at T76 (Notes).

REQ-KRN-523
REQ-KRN-524
REQ-KRN-529
REQ-KRN-557

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: `context` executes no model call (K2 §4.1); the summariser call, its reservation and its charge come through seams the composition binds;
- **one ledger identity**: a summary comes only from a recorded, host-executed call, and replay and resume never summarise again;
- **live-first acceptance**: no composed or live layer is claimed from fixtures, and the legs are owed (AC7);
- **reserved strings**: purpose `compaction`, the summariser role `compaction`, op `evict`, `fallback: 'evict'` and the check ids exactly as K2 and the body name them;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** the summariser mode (AC9), with no shared-decision id; T76's contract owned none. Its consumers are T84 (the summaries it suppresses), T90 and T94 (the binding; D-T75-3) and T116 (LV-06).
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3);
  - SD-179 (T13); SD-015 (T16); SD-048 (T19); SD-065 (T34); SD-085 (T44);
  - SD-131, SD-132 (T52); SD-133 (T66); SD-144 (T75); SD-143 (T75a).
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps these four ids at T76. This ticket stamps them, and T76's PR does not (T76 ruling 1, rule 1). So the validator's four `reqindex` warnings fall on this file, as T64a's ten fell on its own.
- **REQ-KRN-539.** T76 stamps it. Its per-stub clause is met here at fixture layer (deliverable 3, AC4), and its LV-11 CI-11a leg stays T76's AC8.
- **Anchors to re-confirm at build time:** the K2 lines in § Load; the code lines in § Load, which are at 99e137f and move with T76.
- **Size.** The estimate is about 920 to 1,060 changed lines raw:
  - the plan check's figures: about 580 for deliverable 1, about 240 for deliverable 2, and about 100 for the stub cells;
  - up to about 60 more, if the plan check left them out: the template-shaped stub forms, a driver extension for the nudge's call, and the summariser knobs' effect tests;
  - up to about 80 more from review round 1: the chain's seam extensions other than `finish`'s, which the plan check already counted (about 20); the nudge-boundary crash cell (about 20); and deliverable 6's docs section with its snippet (about 40).

  With the build's 40% margin that is about 1,290 to 1,485, against 850 read at 1.75 times (about 1,490). T75a's estimate of about 720 to 800 raw landed at about 1,818 against its 1,312. If this ticket's own plan check sizes it over, the cut is at deliverable 2: a further insert would take usage and charging, with AC3, AC8's INJ-10m and AC7's legs for REQ-KRN-529 and REQ-KRN-557, and this ticket would keep the rest.
- **Why this is an insert.**
  - T76's plan check sized T76 at about 3,230 changed lines with the margin, against 1,030 read at 1.75 times (about 1,800).
  - It proposed the cut at the summariser seam, and the coordinator accepted it (T76 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
