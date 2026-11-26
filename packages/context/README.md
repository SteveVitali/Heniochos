# @heniochos/context

The context part owns a run's context items, their epochs and the handles that keep off-context artifacts addressable. Every view it gives is folded from the run's ledger events, so a resume or a replay rebuilds it, and the part keeps no state of its own. It imports `@heniochos/contracts` only.

This is the C0 event-sourced core (T52; ADR-194 to ADR-196):

- **Events.** R1 family 9's three kinds, `context.message.appended`, `context.compaction.recorded` and `context.edit.recorded`, each durable with `replay` retention. Every edit starts the next epoch and only appends: nothing earlier is removed.
- **Handles.** One grammar, `<kind>:<n>`, over kinds registered to an owning part (`out` and `proc` to tools, `hist` and `in` to context, and `_`-prefixed extensions). A position is never an address. An ordinal is one more than its kind's maximum over the run's lineage, folded from the binding events, so no counter exists outside the fold.
- **The handle table** (`HANDLE_TABLE`) resolves a handle to `available` or to a typed `erased`, `redacted`, `expired`, `missing`, `unknown` or `ended` state. `readHandle` is the C0 dereference path for `out` and `hist`, and it never returns empty bytes for missing content. `checkPrinted` refuses a request that prints a handle before its binding committed.
- **Edits.** `editDrafts` drafts `replace` and `refresh_prefix` on a step boundary; `rewind` and `omit` are refused at C0.
- **Placeholders.** `prepareHistory` replaces credential-pattern segments and erased, redacted or expired items with typed placeholders, and drafts the edit that records each one before the next request. A missing, corrupt or unreadable blob refuses assembly.
- **P-transcript** (`TRANSCRIPT`) folds the lineage and applies overlays and edits in seq order. It declares its sources, has no drops and synchronous lag, and never includes a judge call. `resumeContext` re-folds the transcript, the handle table, the epoch and the state record from the ledger alone.

The assembler (T66; ADR-232):

- **Tiers.** `assemble` renders four tiers in provider order. The stable tier holds the plan's tool declarations in the surface's order, its system prompt and then framework text, as structural chunks identical across runs of one plan. The context tier holds the instruction files in K5's order, each tagged with path, scope and digest, the metadata-only skills index and the host snapshot, rendered once at run start and placed by K2's default for the dialect. History is the live items' recorded bytes. Volatile notices come after the last history chunk, and a step's time appears only under the `stepTime` knob, as its recorded time.
- **Records.** Every chunk is one segment with its tier, source, reference, class, trust, role, digest and token count. The `AssemblyRecord` gives the tier ranges, the three tier-end boundaries and, on a dialect with a bounded lookback, the lookback guard. Both are stored as a structural artifact that `model.call.requested` revision 2 references, and the chunks are the request's request-body chunks, so `readRequest` and `requestParts` rebuild a request from the ledger alone.
- **Prefix stability.** Within an epoch each request's non-volatile chunks extend the last one's, or the assembler refuses `prefix_unstable`. `checkPrefixStability` is the conformance check over a recorded run. A tool-set change is appended, with an allowed-tools restriction for a removal, where the dialect allows it; otherwise `toolSetChange` drafts the `refresh_prefix` edit that opens a new epoch.
- **Resume.** The lineage's last recorded request (`lastRequest`) supplies the stable and context chunks by reference. A re-render is only a check, and a mismatch is recorded.

Views, budgets and notices (T67; ADR-233, ADR-234):

- **Views.** `assemble` takes K1's `ContextNeed`. `full` renders all four tiers. `fresh` keeps the stable and context tiers and puts one prompt in place of history. `metadata_only` puts one descriptor there instead: every live history span with its handle (or its item), kind and size, and a preview cut at `previewBytes` on a character boundary, never the span's content. `summarize` is the summariser's request: the stable tier with tools disabled by an empty allowed-tools restriction, and the covered span, with no context tier and no notice. The record names the view, and the prefix rule holds between `full` requests.
- **Accounting and budgets.** Every `AssemblyRecord` counts tokens per tier and per source with the counter's method and error bound. `admitContext` counts the static prefix (the stable and context tiers as the first request renders them), refuses a static tier over its declared budget (`AssemblerConfig.budgets`) with `static_budget_exceeded`, and then calls the injected `checkStaticPrefix`, SD-198's one helper from `@heniochos/instructions`, which admits or refuses. Admission never warns (Amendment 1, A-09).
- **The budget notice.** `budgetNotice` renders the budget part's warning as one deterministic line in the volatile tier, the dimension's consumed and remaining figures. It is the only fact of the execution envelope that the model sees.

The compaction chain, on the model-free path (T75; ADR-251):

- **Planners.** A strategy is a pure, deterministic planner over a measured view, and never calls a model. `summarizeOldest` covers the oldest span outside a verbatim tail, cut at a user or assistant item and never at a tool result, so no call is parted from its result; pins inside the span stay verbatim. It summarises, or, on a model-free need, evicts to a receipt.
- **The chain.** `createCompactionChain` fires when any component's trigger fires, runs the components in order with a re-measure after each, stops at the firing component's target, and yields one `context.compaction.recorded` listing every step. A summary comes only from a recorded `compaction`-purpose call that precedes the record, and `pendingSummary` lets a resume reuse it. The record is an overlay: its covered span is one contiguous span bound to one `hist` handle, and its receipt and state block take the span's place, opening the next epoch.
- **Windows and the reactive path.** Triggers and targets resolve per request from the capability record's window, or from the composition's declared fallback, recorded `fallback`; with neither, construction or the request is refused `window_unresolved`. `onOverflow` answers an overflow error or stop with a model-free need toward a shrinking fraction of the rejected size, up to `overflowAttempts`; an unreachable target ends the run `failed/context_overflow`.
- **Directives, limits and knobs.** Threshold compaction is the driver's implicit directive; an explicit one names a non-threshold reason. `maxCompactionsPerTurn` and the thrash guard end the run `failed/context_overflow` with `errorClass: 'compaction_limit'`. Every knob is declared (`SUMMARIZE_OLDEST_KNOBS`, `COMPACTION_CHAIN_KNOBS`), and `dormantKnobs` reports the threshold knobs a plan cannot reach. The state record comes through the injected `StatePort`.

The task state and STATE-PRES-1 (T75a; ADR-252):

- **The fold.** `foldTaskState` folds a run's lineage into K2's classes S1 to S9, each from its own recorded facts and never from model text: the task, later principal inputs, pins, settled effects by tool and effect class, deployment facts, bound handles, and open work. A class C0 records no fact for is empty, listed with its reason. An item carries its content by reference, so the digest is recomputed from the lineage alone, and `stateLines` renders the lines. `TASK_STATE_PORT` is the fold alone, with no block.
- **The oracle.** `checkStatePreservation` checks every applied compaction of a recorded run, reading only the ledger, its content and the recorded requests, with the renderer injected: C1 to C8, C5 as a fresh re-fold, and R1 after a resume. A fork or crash check (F1, F2, X) is not-applicable in one recorded run, never passed.

The state block and the conformance kit (T76; ADR-253):

- **The block.** `createStatePort` is the real `StatePort`, which the composition binds. It folds the lineage, records the digest and the line count, and renders a `<task-state v="1" source="ledger" digest="…">` block of the state's lines in K2's class order, code-rendered and never model-written (`renderStateBlock`). The chain places it after the receipt at the head of the history tier on every applied compaction, so each block supersedes the last. A port that gives no block is refused `state_block_missing`, so no strategy can leave it out. `stateCarrier: 'off'` is a research-only knob of the runner, which a production composition refuses. `excludeStateBlock` renders a request without any block, for the summariser's request.
- **The budget.** `STATE_BLOCK_KNOBS` declares the block's budgets: `stateBlockBudgetTokens`, `taskBudgetTokens`, `principalBudgetTokens`, `maxPaths` and `maxListedHandles`. A class over its limit keeps its head or its newest lines; then whole classes move while the block is over its budget. Moved lines go to one listing per class, bound as a `hist` handle in the same record after the span's, and a count line names it, so no line is dropped. S1's head and S3's pins always stay.
- **The invariants.** `checkStateInvariant` is INV-K2-1: before the next main request, the last applied compaction's digest equals the one recomputed from the lineage, and the request holds its block, or the run ends `failed/invariant_violated`. `checkCompactionBindings` is INV-K2-2: the covered span is bound to the record's first `hist` handle and every overflow handle after it, and the chain refuses a record that breaks it.
- **The kit.** `test/kit.ts` runs S0 to S4 on testkit's bare loop with no kernel. S2 adopts the part as the adopter below does. S3 runs the cases of T52, T66, T67, T75, T75a and T76, with STATE-PRES-1's grid over every C0 compaction component, both triggers and every crash point, 5 repetitions each. S4 shows that the window, the runner's knobs and the block's budgets each take effect. The summariser role and its four stubs are T76a's. S3's owner scenarios run in three declared shards (`kit.shards`), the summarising grid case alone in the first: in the package suite each shard has its own test file, `test/kit.shard-<n>.test.ts`, beside the main case in `test/kit.test.ts`, and in CI-11a each runs in its own child before the main child takes their results.

## Adopting `context` by hand

Assemble, then compact a synthetic transcript, with no kernel and no compose. A hand-rolled loop keeps its own ledger and content store; here testkit's fake ledger and a memory store play them. The kit's S2 runs this file, `test/adopter.ts`, as it is:

```ts
// The context part's smallest adopter (spec §9.1, standalone adoption): assemble, then compact a
// synthetic transcript, with no kernel and no compose. A hand-rolled loop keeps its own ledger and
// content store; here testkit's fake ledger and a memory store play them (support.ts). The kit's S2
// runs it on testkit's bare loop, and the docs page shows this file as it is.
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import type { KitAdoption } from "@heniochos/testkit";
import { createCompactionChain, createStatePort, summarizeOldest } from "@heniochos/context";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import { WINDOW_TOKENS } from "./fixtures/state.fixture.js";
import { assembler, must, observe, scenarioRun } from "./state-pres.js";
import { RUN, fx } from "./support.js";

/** One compaction of a long synthetic transcript, and the next request's history it leaves. */
export async function compactTranscript() {
  const h = await scenarioRun();
  for (let n = 1; n <= 24; n += 1) {
    const text = (s: string) => h.r.text(`${s} ${n}: `.padEnd(1_600, "."));
    await h.r.fixture([fx.requested(n, "main")]);
    await h.r.fixture([fx.completed(n, await text("I read the next file"))]);
    await h.r.fixture([fx.settled(n, await text("the file's contents"))]);
  }
  // The real state port renders the block; the chain places it after the receipt.
  const state = must(
    createStatePort({}, { content: (a) => h.r.store.content(a), counter: COUNTER }),
  );
  const chain = must(
    createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: WINDOW_TOKENS,
        lineage: "lineage-1",
        origin: RUN,
      },
      { ...h.r.store, counter: COUNTER, state },
    ),
  );
  const obs = await observe(h);
  const need = must(chain.needs(obs));
  if (!need) {
    throw new Error("the transcript does not reach the trigger");
  }
  const lineage = await h.r.events();
  const done = must(await chain.finish(must(chain.plan(obs, need, lineage)), { lineage }));
  await h.r.fixture([done.draft]);
  await h.r.fixture([fx.step(1)]);
  const next = must(await assembler(h)(await h.r.events()));
  const history = next.chunks.filter((c) => c.segment.tier === "history");
  return {
    record: done.body as ContextCompactionRecordedBody,
    history: history.map((c) => new TextDecoder().decode(c.bytes)),
  };
}

export async function adopt(): Promise<KitAdoption> {
  const { record } = await compactTranscript();
  if (record.outcome !== "applied" || record.stateCarrier !== "immediate") {
    throw new Error("the synthetic transcript was not compacted with its state block");
  }
  // The loop's own requests pass through unchanged: the adoption is the compaction above.
  return { attach: { beforeModel: (request) => Promise.resolve(request) } };
}
```

## The summariser (T76a; ADR-254)

- **The role and the request.** With `ChainConfig.summariser` bound to the plan's `compaction` role, `summarizeOldest` summarises at its trigger and stays model-free on the reactive path. `summaryRequest` gives the call the loop makes: the `summarize` view's span by position in the view, the previous state block left out (`excludeStateBlock`), the template as a `framework` segment, and `summaryMaxTokens` as the output cap. `context` makes no call itself: the guard's reservation, the call and its charge are the composition's.
- **The template and the nudge.** `summarize-oldest`'s `template` knob holds K2's default headings (`SUMMARY_TEMPLATE`), and the record cites it by `templateRef`. A reply over the cap is cut to it; a reply that misses a heading gets one repair nudge (`nudge`, under `maxSummaryAttempts`), a second call that carries the reply it repairs. A second off-template reply falls back to eviction, recorded as `summary.fallback: 'evict'` with its attempts.
- **Updates, replay and resume.** A later compaction's span starts at the earlier head, so its summary replaces the earlier one, which stays inside the record's `hist` handle. Each summary's size is `summary.tokens`. `pendingSummary` lets a replay or a resume reuse a recorded reply, and the repair nudge, without a second call.
- **A refused reservation.** `finish` with `refused` evicts and records `model: { role }`, an `evict` step and no `summary` member: apart from a model-free plan's `model: 'none'` and from a nudge's fallback.
- **Usage.** `usageLines` gives each purpose its own line from the calls' recorded usage and cost: the charge from contracts' `usageCharge` and `purposeLines` (one model call each, its tokens, and no step), the tokens with the provider's iterations combined by `combineIterations`, and the cost records checked by `checkCost` and summed by `sumMoney`, each valuation apart.

The kit's S2 runs this file on the bare loop with a recorded summariser fixture:

```ts
// The summariser on the bare loop (K2:781; T76a; ADR-254): `summarize-oldest` with its role bound,
// the loop making the call itself from the chain's request, answered by a recorded summariser fixture.
// The kit's S2 runs it, and the docs page shows this file as it is.
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import {
  createCompactionChain,
  createStatePort,
  pendingSummary,
  summarizeOldest,
} from "@heniochos/context";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import { WINDOW_TOKENS } from "./fixtures/state.fixture.js";
import { onTemplate } from "./fixtures/summary.fixture.js";
import { assembler, must, observe, scenarioRun } from "./state-pres.js";
import { RUN, fx } from "./support.js";

/** One summarising compaction of a long synthetic transcript, and the request the loop sent for it. */
export async function summariseTranscript() {
  const h = await scenarioRun();
  for (let n = 1; n <= 24; n += 1) {
    await h.r.fixture([fx.requested(n, "main")]);
    await h.r.fixture([fx.completed(n, await h.r.text(`step ${n}: `.padEnd(1_600, ".")))]);
  }
  const state = must(
    createStatePort({}, { content: (a) => h.r.store.content(a), counter: COUNTER }),
  );
  const chain = must(
    createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: WINDOW_TOKENS,
        lineage: "lineage-1",
        origin: RUN,
        summariser: { role: "compaction" },
      },
      { ...h.r.store, counter: COUNTER, state },
    ),
  );
  const obs = await observe(h);
  const plan = must(chain.plan(obs, must(chain.needs(obs)) ?? never(), await h.r.events()));
  // The loop's own call: the chain's request rendered, with its output cap, then the recorded reply.
  const request = chain.summaryRequest(plan) ?? never();
  await h.r.fixture([fx.step(1)]);
  const sent = must(await assembler(h, { request: request.assembly })(await h.r.events()));
  await h.r.fixture([fx.requested(90, "compaction")]);
  await h.r.fixture([fx.completed(90, await h.r.text(onTemplate({ Goal: "Read 24 files." })))]);
  const lineage = await h.r.events();
  const summary = pendingSummary(lineage) ?? never();
  const done = must(await chain.finish(plan, { lineage, summary }));
  return { request, sent, record: done.body as ContextCompactionRecordedBody };
}
function never(): never {
  throw new Error("the transcript does not reach a summarising compaction");
}
```
