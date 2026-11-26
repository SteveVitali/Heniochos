// The context part's conformance kit (SD-048; ADR-101; T76 AC6, AC7; REQ-KRN-539). Construction is
// the compaction chain over `summarize-oldest` with the real state port, refused without a resolvable
// window or any of its seams. S2 adopts the part as its smallest adopter does (`adopter.ts`: assemble,
// then compact a synthetic transcript), with no kernel and no compose. S3 runs T52's, T66's, T67's,
// T75's, T75a's, T76's and T76a's cases, with STATE-PRES-1's grid over every C0 compaction component,
// summariser stub and trigger (`STATE_PRES_GRID`). S4 shows each configuration key takes effect: the window, the runner's
// knobs and the block's budgets. `context` has no real backend, so S6 is not applicable. CI-11a runs
// it from a transpiled copy, so it imports only public entry points (S1). S3's owner scenarios are
// declared in three shards, each run in its own process (ADR-273).
import { type JsonObject, type JsonValue, canonicalize, unwrap } from "@heniochos/contracts";
import type { KnobCase, StandaloneKit } from "@heniochos/testkit";
import {
  type ChunkCounter,
  type CompactionChain,
  type PrepareDeps,
  createCompactionChain,
  createStatePort,
  summarizeOldest,
} from "@heniochos/context";
import { adopt } from "./adopter.js";
import { ASSEMBLY_CASES } from "./assembly.js";
import { BLOCK_CASES } from "./block.js";
import { BUDGET_CASES } from "./budgets.js";
import { CONTEXT_CASES } from "./cases.js";
import { COMPACTION_CASES, compact, history } from "./compaction.js";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import { LINEAGE, LONG, WINDOW_TOKENS } from "./fixtures/compaction.fixture.js";
import { STATE_PRES_CASES } from "./state-pres.js";
import { SUMMARISER_CASES } from "./summariser.js";
import { summariseTranscript } from "./summariser-adopter.js";
import { RUN, rig } from "./support.js";

export interface ContextKitConfig {
  /** The bound model's window, from its capability record. */
  readonly window: number;
  /** The runner's knobs (`COMPACTION_CHAIN_KNOBS`). */
  readonly limits: JsonObject;
  /** The state block's budgets (`STATE_BLOCK_KNOBS`). */
  readonly block: JsonObject;
}
export interface ContextKitDeps extends Pick<PrepareDeps, "content" | "capture"> {
  readonly counter: ChunkCounter;
}
const CONFIG: ContextKitConfig = { window: WINDOW_TOKENS, limits: {}, block: {} };
/** The part as an adopter builds it: the real state port, then the chain over it. */
export function construct(config: ContextKitConfig, deps: ContextKitDeps): CompactionChain {
  const state = unwrap(createStatePort(config.block, deps), "context");
  return unwrap(
    createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: config.window,
        limits: config.limits,
        lineage: LINEAGE,
        origin: RUN,
      },
      { ...deps, state },
    ),
    "context",
  );
}
const depsOf = (r: ReturnType<typeof rig>): ContextKitDeps => ({
  content: (a) => r.store.content(a),
  capture: (i) => r.store.capture(i),
  counter: COUNTER,
});
/** What one compaction of T75's long fixture history shows under `over`, as its record; each request states the window. */
async function observed(over: Partial<ContextKitConfig>): Promise<JsonValue> {
  const r = await history(LONG);
  const config = { ...CONFIG, ...over };
  const out = await compact(r, construct(config, depsOf(r)), undefined, { window: config.window });
  const body = out?.body;
  const text = canonicalize(
    body
      ? {
          outcome: body.outcome,
          tokens: body.tokens,
          carrier: body.stateCarrier,
          overflow: body.state?.overflow ?? [],
        }
      : "no-trigger",
  );
  return text.ok ? text.value : "";
}
const KNOBS: readonly KnobCase[] = [
  {
    // The window: triggers and targets resolve against it, so the record's tokens differ.
    name: "window",
    values: [WINDOW_TOKENS, 16_000],
    observe: (_ctx, value) => observed({ window: value as number }),
  },
  {
    // The runner's knobs: with the research-only carrier off, the record carries no block.
    name: "limits",
    values: [{}, { stateCarrier: "off" }],
    observe: (_ctx, value) => observed({ limits: value as JsonObject }),
  },
  {
    // The block's budgets: under a small one, its lines move to bound listings.
    name: "block",
    values: [{}, { stateBlockBudgetTokens: 60 }],
    observe: (_ctx, value) => observed({ block: value as JsonObject }),
  },
];

export const kit: StandaloneKit<ContextKitConfig, ContextKitDeps> = {
  part: "context",
  tier: "C0",
  config: CONFIG,
  deps: () => depsOf(rig()),
  construct,
  required: { config: ["window"], seams: ["content", "capture", "counter"] },
  // S2 (K2:781): the smallest adopter, after `summarize-oldest` summarising on the bare loop with a
  // recorded summariser fixture (T76a).
  adopt: async () => {
    const { record } = await summariseTranscript();
    if (record.applied[0]?.op !== "summarize" || record.summary === undefined) {
      throw new Error("the recorded summariser fixture was not applied as the summary");
    }
    return adopt();
  },
  scenarios: [
    ...CONTEXT_CASES,
    ...ASSEMBLY_CASES,
    ...BUDGET_CASES,
    ...COMPACTION_CASES,
    ...STATE_PRES_CASES,
    ...BLOCK_CASES,
    ...SUMMARISER_CASES,
  ],
  knobs: KNOBS,
  // S3 in three shards (ADR-273), chosen from T82b's profile: the summarising grid case alone; the
  // cases of T52, T66, T67 and T75; then those of T75a, T76 and T76a, which share the trace memo.
  shards: [
    ["state-pres.grid summarize-oldest/summarise"],
    [
      "context/family-9-epochs-and-versions",
      "context/handle-grammar",
      "context/ordinals-over-erasure",
      "context/no-counter-outside-the-fold",
      "context/bound-inline-in-its-group",
      "context/proc-through-compaction-exit-and-resume",
      "context/handle-table-states",
      "context/edits-e1-to-e6",
      "context/credential-placeholders",
      "context/content-state-placeholders",
      "context/p-transcript",
      "context/resume-re-folds-from-the-lineage",
      "assembly.stable-tier",
      "assembly.context-tier",
      "assembly.volatile-notices",
      "context.step-time",
      "assembly.segments-and-rebuild",
      "assembly.boundaries",
      "assembly.prefix-stability",
      "assembly.tool-set-change",
      "assembly.resume",
      "budgets.token-accounting",
      "budgets.static-tier-budgets",
      "budgets.static-prefix-admission",
      "needs.views",
      "notices.budget",
      "compact.planners-are-model-free-overlays",
      "compact.summary-only-from-a-recorded-call",
      "compact.chain-runs-in-order-and-stops-at-target",
      "compact.one-record-per-directive",
      "compact.eviction-mode-runs-without-a-model",
      "compact.window-resolves-per-request-with-provenance",
      "compact.share-and-floor-trigger",
      "compact.pins-survive-and-the-receipt-names-the-evicted-history",
      "compact.overflow-shrinks-geometrically-and-retries",
      "compact.directives-implicit-and-explicit",
      "compact.per-turn-cap-and-thrash",
      "compact.record-carries-thresholds-window-tokens-and-the-epoch",
      "compact.knobs-are-declared-and-effect-tested",
      "compact.threshold-knobs-report-dormant",
    ],
    [
      "state.classes-come-from-their-facts",
      "state.model-text-and-arguments-change-no-class",
      "state.refold-and-round-trip-agree-and-one-fact-moves-the-digest",
      "state.the-real-port-records-within-the-bound",
      "state-pres.grid summarize-oldest/evict",
      "state-pres.no-state-block-fails-c1",
      "state-pres.the-seeded-variants-pass",
      "state-pres.the-recorded-run-oracle",
      "state.block-is-code-rendered-and-heads-history",
      "state.no-strategy-omits-the-block",
      "state.overflow-moves-to-bound-handles",
      "state.inv-k2-1-ends-the-run",
      "state.inv-k2-2-binds-every-span",
      "state.block-knobs-are-declared-and-effect-tested",
      "summarise.the-request-holds-the-stable-tier-and-the-span",
      "summarise.the-output-cap-the-nudge-and-the-fallback",
      "summarise.an-update-replaces-the-earlier-summary",
      "summarise.usage-is-its-own-line-and-charges-no-step",
      "summarise.the-stub-cells-apply-nudge-and-resume",
    ],
  ],
};
