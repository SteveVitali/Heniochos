/**
 * The compaction chain, C0 slice (T75; SD-144; ADR-251; K2 §4.1–§4.12). Strategies are pure,
 * deterministic planners that never call a model (REQ-KRN-515): `plan` and `trigger` read a measured
 * view and return data. The `context/compact` chain fires when any component's trigger fires, runs
 * the components in order from the first, re-measures after each and stops at the firing
 * component's target, and yields one `context.compaction.recorded` listing every applied step
 * (REQ-KRN-516). `summarize-oldest` is the C0 family, with its model-free eviction mode (REQ-KRN-522).
 * A plan covers the oldest live span and keeps a tail that starts on a user or assistant item, so no
 * strategy separates a tool call from its result (REQ-KRN-517, REQ-POS-1301); pins inside the span
 * are kept verbatim (REQ-POS-506). Triggers and targets resolve per request from the capability
 * record's window, or from the composition's declared fallback, recorded `fallback`; with neither,
 * the chain refuses (REQ-KRN-518). The reactive path is model-free and shrinks its target from the
 * rejected size (REQ-KRN-519). Threshold compaction is the driver's implicit directive; an explicit
 * one names a non-threshold reason (REQ-KRN-520). `maxCompactionsPerTurn` and a thrash guard end a
 * run `failed/context_overflow` with `errorClass: 'compaction_limit'` (REQ-KRN-521). Every directive
 * gets exactly one record with a closed outcome (REQ-KRN-558), and an applied one opens the next
 * epoch, recording its thresholds, window and tokens with their provenance (REQ-KRN-532, REQ-POS-103).
 * The state manifest comes through the injected `StatePort` (T75a folds it; T76's `createStatePort`
 * renders the block). The chain places the block after the receipt of every applied compaction, so
 * no strategy can omit it (REQ-KRN-536): with the research-only `stateCarrier` knob at its default,
 * a port that gives no block is refused. It binds the span's `hist` handle first and each overflow
 * listing after it, in the same record (INV-K2-2, REQ-KRN-538, REQ-KRN-549).
 */
import {
  type CallOptions,
  type Digest,
  type EventEnvelope,
  type EventRef,
  type JsonObject,
  type Refusal,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
} from "@heniochos/contracts";
import { type KnobRegistration, type KnobSpec, readKnobs } from "@heniochos/contracts/compose";
import {
  COMPACTION_REASONS,
  type CompactionReason,
  type ContextCompactionRecordedBody,
  type HandleId,
  type StepNeed,
  type TokenCount,
} from "@heniochos/contracts/harness";
import type { ArtifactRef, EventDraft, TerminalOutcome } from "@heniochos/contracts/run";
import type { AssemblyInput, ChunkCounter } from "./assemble.js";
import type { PrepareDeps } from "./edits.js";
import { type HandleTable, bindHandles, nextHandle, printHandle } from "./handles.js";
import { CONTEXT_SCHEMAS, refuse } from "./kinds.js";
import {
  SUMMARY_TEMPLATE,
  SUMMARY_TEMPLATE_SCHEMA,
  type SummaryTemplate,
  capReply,
  missingHeadings,
  nudgeText,
  templateRef,
  templateText,
} from "./summary.js";
import { type TranscriptItem, type TranscriptView, answerText, liveContent } from "./transcript.js";

type Body = ContextCompactionRecordedBody;
type CompactDirective = Body["directive"];
/** The window triggers and targets resolve against, with its provenance (REQ-KRN-518). */
export interface ResolvedWindow {
  readonly tokens: number;
  readonly provenance: "capability" | "fallback";
}
/** What a request is measured by: its view and handle table, each live item's tokens and the rest. */
export interface CompactionObservation {
  readonly view: TranscriptView;
  readonly handles: HandleTable;
  /** Each live history item's tokens: its recorded segment's count, or the counter over its bytes. */
  readonly tokens: (item: TranscriptItem) => number;
  /** Tokens outside the history items: the stable, context and volatile tiers and the state block. */
  readonly fixedTokens: number;
  /** The window the request's model states in its capability record. */
  readonly window: number | "unknown";
  /** The request's output reserve (`output.maxTokens`). */
  readonly outputTokens: number;
  readonly method: TokenCount["method"];
}
/** One live item as a planner sees it: its tokens, and whether a principal pinned it. */
export interface PlannerItem {
  readonly item: TranscriptItem;
  readonly tokens: number;
  readonly pinned: boolean;
}
/** A planner's input: the live items in order (a chain's earlier step leaves its head first). */
export interface PlannerView {
  readonly items: readonly PlannerItem[];
  readonly fixedTokens: number;
  readonly window: ResolvedWindow;
  readonly outputTokens: number;
  /** The tokens a compaction head (its receipt) adds. */
  readonly headTokens: number;
}
/** Why and how far to compact (K2 §4.3): the history tokens to reach, and whether a model may help. */
export interface CompactionNeed {
  readonly reason: CompactionReason;
  readonly firedBy?: string;
  readonly target: { readonly historyTokens: number; readonly totalTokens: number };
  /** An explicit directive's own target, which its record carries. */
  readonly fractionOfWindow?: number;
  readonly modelFree: boolean;
  readonly rejected?: NonNullable<Body["rejected"]>;
  /** The resolved thresholds the record carries, by name. */
  readonly resolved: Readonly<Record<string, number>>;
}
/** A strategy's plan: cover `view.items[0]` through `view.items[through]`, by summary or eviction. */
export interface StrategyPlan {
  readonly through: number;
  readonly summarize: boolean;
  /** A summarising plan's summariser parameters (K2 §4.3's `summarize`); absent, the knobs' defaults. */
  readonly summary?: SummaryParams;
}
/** The summariser's parameters (K2 §4.4's knobs): the template, the output cap and the repair nudges allowed. */
export interface SummaryParams {
  readonly template: SummaryTemplate;
  readonly maxOutputTokens: number;
  /** `maxSummaryAttempts`: the repair nudges after the first reply, so a record's `attempts` is at most one more. */
  readonly maxNudges: number;
}
/** One `context/compact` component (K2 §4.3): pure functions over a measured view. */
export interface CompactionStrategy {
  readonly instance: string;
  readonly kind: string;
  /** The input tokens at which its trigger fires for a window and output reserve. */
  threshold(window: ResolvedWindow, outputTokens: number): number;
  /** This component's own need, or null when its trigger does not fire. */
  trigger(view: PlannerView): CompactionNeed | null;
  /** Its target for a need it did not fire: the history tokens it would compact to. */
  target(view: PlannerView): CompactionNeed["target"];
  /** Deterministic; null when nothing is coverable. */
  plan(view: PlannerView, need: CompactionNeed): StrategyPlan | null;
}

// ---- Knobs (REQ-KRN-530; K7 §5.6) ----

const num = (min: number, max: number) => ({ type: "number", exclusiveMinimum: min, maximum: max });
const int = (min: number) => ({ type: "integer", minimum: min, maximum: Number.MAX_SAFE_INTEGER });
/** A declared knob (K7 §5.6): its schema and default, the record fields it changes, and its effect test. */
export const knob = (
  name: string,
  schema: object,
  value: unknown,
  extra: {
    readonly fields?: readonly string[];
    readonly test?: string;
    readonly researchOnly?: true;
  } = {},
): KnobSpec =>
  ({
    name,
    schema: { $schema: "https://json-schema.org/draft/2020-12/schema", ...schema },
    default: value,
    effect: [
      {
        observable: "event",
        kind: "context.compaction.recorded",
        fields: extra.fields ?? ["outcome", "tokens"],
      },
    ],
    effectTest: `context.${extra.test ?? "compact"}.${name}`,
    ...(extra.researchOnly ? { researchOnly: true } : {}),
  }) as unknown as KnobSpec;
/** The registration of `knobs`: each read from its own config key. */
export const registration = (knobs: readonly KnobSpec[]): KnobRegistration =>
  Object.freeze({
    knobs: Object.freeze(knobs),
    readers: Object.freeze(
      Object.fromEntries(knobs.map((k) => [k.name, (c: JsonObject) => c[k.name]])),
    ),
    effectTests: Object.freeze(knobs.map((k) => k.effectTest)),
  });
/** `summarize-oldest`'s knobs, K2 §4.4's proposed `default@1` (uncalibrated), each effect-tested. */
export const SUMMARIZE_OLDEST_KNOBS: KnobRegistration = registration([
  knob("trigger", { enum: ["fraction", "reserve"] }, "fraction"),
  knob("triggerFractionOfWindow", num(0, 1), 0.8),
  knob(
    "reserve",
    {
      type: "object",
      properties: { share: num(0, 1), floorTokens: int(0) },
      required: ["share", "floorTokens"],
      additionalProperties: false,
    },
    { share: 0.15, floorTokens: 16_000 },
  ),
  knob("targetFractionOfWindow", num(0, 1), 0.45),
  // T76a (ADR-254): the summariser's knobs, K2 §4.4's, each changing the record's `summary` member.
  knob("summaryMaxTokens", int(1), 2_000, { fields: ["summary", "replacement"] }),
  knob("template", SUMMARY_TEMPLATE_SCHEMA, SUMMARY_TEMPLATE, { fields: ["summary", "applied"] }),
  knob("maxSummaryAttempts", { type: "integer", minimum: 0, maximum: 7 }, 1, {
    fields: ["summary", "applied"],
  }),
  knob(
    "keepRecent",
    {
      type: "object",
      properties: { tokens: int(0), maxFractionOfWindow: num(0, 1) },
      required: ["tokens", "maxFractionOfWindow"],
      additionalProperties: false,
    },
    { tokens: 20_000, maxFractionOfWindow: 0.15 },
  ),
]);
type SummaryKnobs = {
  summaryMaxTokens: number;
  template: { headings: string[] };
  maxSummaryAttempts: number;
};
const paramsOfKnobs = (k: SummaryKnobs): SummaryParams => ({
  template: k.template,
  maxOutputTokens: k.summaryMaxTokens,
  maxNudges: k.maxSummaryAttempts,
});
/** The summariser's parameters at the knobs' defaults, for a strategy whose summarising plan names none. */
const DEFAULT_SUMMARY = paramsOfKnobs(readKnobs(SUMMARIZE_OLDEST_KNOBS, {}) as SummaryKnobs);
/**
 * The runner's knobs (K2 §4.6, §5.3): the per-turn cap, the thrash guard's saving, the overflow
 * path's, and the state carrier. `stateCarrier: 'off'` is research-only (H-K2-1), so a production
 * composition refuses a plan that sets it (REQ-KRN-536).
 */
export const COMPACTION_CHAIN_KNOBS: KnobRegistration = registration([
  knob("stateCarrier", { enum: ["immediate", "off"] }, "immediate", {
    fields: ["stateCarrier", "replacement"],
    researchOnly: true,
  }),
  knob("maxCompactionsPerTurn", int(1), 2),
  knob("minSavingsTokens", int(0), 1),
  knob("overflowAttempts", int(0), 1),
  knob(
    "overflowShrink",
    { type: "array", items: num(0, 1), minItems: 1, maxItems: 8 },
    [0.7, 0.5, 0.35],
  ),
]);
/** The knobs whose precondition is that a run reaches the trigger (K2 §4.4); otherwise they are dormant. */
export const THRESHOLD_KNOBS = Object.freeze([
  "trigger",
  "triggerFractionOfWindow",
  "reserve",
  "targetFractionOfWindow",
  "keepRecent",
] as const);
export const REACH_TRIGGER = "reach-trigger";
/** One threshold knob a plan sets where its trigger cannot be reached (K7 §5.6 rule 5). */
export interface DormantKnob {
  readonly instance: string;
  readonly knob: string;
  readonly precondition: typeof REACH_TRIGGER;
}
/**
 * The threshold knobs `config` sets on `strategy` that are dormant: no request of the run can reach
 * its trigger, because the run's largest input (`maxInputTokens`, from its budget) is below it.
 */
export function dormantKnobs(
  strategy: CompactionStrategy,
  config: JsonObject,
  reach: {
    readonly window: ResolvedWindow;
    readonly outputTokens: number;
    readonly maxInputTokens: number;
  },
): readonly DormantKnob[] {
  const reachable = reach.maxInputTokens >= strategy.threshold(reach.window, reach.outputTokens);
  return reachable
    ? []
    : THRESHOLD_KNOBS.filter((k) => Object.hasOwn(config, k)).map((k) => ({
        instance: strategy.instance,
        knob: k,
        precondition: REACH_TRIGGER,
      }));
}

// ---- summarize-oldest (K2 §4.4) ----

export const SUMMARIZE_OLDEST = "@heniochos/context#compact.summarizeOldest";
const sum = (xs: readonly PlannerItem[]): number => xs.reduce((n, x) => n + x.tokens, 0);
/** Pins a span keeps verbatim, at most (`heniochos/context/compaction-recorded@1`). */
export const KEPT_PIN_LIMIT = 16;
/**
 * `summarize-oldest` (K2 §4.4): it covers the oldest span outside a verbatim tail of `keepRecent`
 * tokens, cut at a user or assistant item and never at a tool result, and summarises it, or, when the
 * need is model-free, evicts it to a receipt. Its trigger is a fraction of the usable window or a
 * reserve of `max(share × window, floorTokens)` free tokens; its target is a fraction of the window.
 */
export function summarizeOldest(
  instance: string,
  config: JsonObject = {},
  knobs: KnobRegistration = SUMMARIZE_OLDEST_KNOBS,
): CompactionStrategy {
  const k = readKnobs(knobs, config) as {
    trigger: "fraction" | "reserve";
    triggerFractionOfWindow: number;
    reserve: { share: number; floorTokens: number };
    targetFractionOfWindow: number;
    keepRecent: { tokens: number; maxFractionOfWindow: number };
  } & SummaryKnobs;
  const summary = paramsOfKnobs(k);
  // The least input that fires: free context below the reserve, or the fraction of the usable window reached.
  const threshold = (w: ResolvedWindow, output: number): number =>
    k.trigger === "reserve"
      ? w.tokens -
        output -
        Math.max(Math.ceil(k.reserve.share * w.tokens), k.reserve.floorTokens) +
        1
      : Math.ceil(k.triggerFractionOfWindow * (w.tokens - output));
  const target = (v: PlannerView): CompactionNeed["target"] => {
    const totalTokens = Math.floor(k.targetFractionOfWindow * v.window.tokens);
    return { totalTokens, historyTokens: Math.max(0, totalTokens - v.fixedTokens) };
  };
  return Object.freeze({
    instance,
    kind: SUMMARIZE_OLDEST,
    threshold,
    target,
    trigger(v: PlannerView): CompactionNeed | null {
      const at = threshold(v.window, v.outputTokens);
      if (v.fixedTokens + sum(v.items) < at) {
        return null;
      }
      const t = target(v);
      const keep = keepOf(v.window);
      return {
        reason: "threshold",
        firedBy: instance,
        target: t,
        modelFree: false,
        resolved: {
          ...(k.trigger === "reserve"
            ? { reserveShare: k.reserve.share, reserveFloorTokens: k.reserve.floorTokens }
            : { triggerFractionOfWindow: k.triggerFractionOfWindow }),
          triggerTokens: at,
          targetFractionOfWindow: k.targetFractionOfWindow,
          targetTokens: t.totalTokens,
          keepRecentTokens: keep,
        },
      };
    },
    plan(v: PlannerView, need: CompactionNeed): StrategyPlan | null {
      const keep = keepOf(v.window);
      const cut = cutPoint(v, need.target.historyTokens, keep);
      return cut === null
        ? null
        : { through: cut - 1, summarize: !need.modelFree, ...(need.modelFree ? {} : { summary }) };
    },
  });
  function keepOf(w: ResolvedWindow): number {
    return Math.min(k.keepRecent.tokens, Math.floor(k.keepRecent.maxFractionOfWindow * w.tokens));
  }
}
/** Whether a tail can start at `c`: a user or assistant item after the first, never a tool result. */
const isCut = (items: readonly PlannerItem[], c: number): boolean =>
  c >= 1 && items[c] !== undefined && items[c].item.role !== "tool";
/**
 * The first kept item: the smallest valid cut whose tail fits `keep` and whose head, kept pins and
 * tail reach `target`, else the largest valid cut; null when none. A valid cut is a user or assistant
 * item after the first, no later than the last such item, with at most `KEPT_PIN_LIMIT` pins before it.
 */
function cutPoint(v: PlannerView, target: number, keep: number): number | null {
  const { items } = v;
  let last: number | null = null;
  for (let c = 1; c < items.length; c += 1) {
    if (!isCut(items, c)) {
      continue;
    }
    const pins = items.slice(0, c).filter((x) => x.pinned);
    if (pins.length > KEPT_PIN_LIMIT) {
      break;
    }
    last = c;
    const tail = sum(items.slice(c));
    if (tail <= keep && v.headTokens + sum(pins) + tail <= target) {
      return c;
    }
  }
  return last;
}

// ---- The chain (K2 §4.3, §4.6) ----

/**
 * The state manifest the chain records (K2-C §5.2, §5.3): the body's bounded `state` member (its
 * digest, its line count, the handles its overflow moved to, at most one per class S1–S9), the
 * code-rendered block's text, which the chain places after the receipt, and each overflow listing's
 * text under its handle, which the chain binds after the span's, in `overflow`'s order.
 */
export interface StateRecord {
  readonly manifestDigest: Digest;
  readonly lines: number;
  readonly overflow: readonly HandleId[];
  readonly block?: string;
  readonly listings?: readonly { readonly handle: HandleId; readonly text: string }[];
}
/**
 * The injected state seam (SD-143, T75a; ruling 2). Its input is the run's recorded lineage up to the
 * compaction point, every event in seq order, so the fold reads each class's own fact kinds (S2's
 * inputs, S4's settled effects, S9's open effects and approvals, and the rest), with the view beside it.
 */
export interface StatePort {
  record(
    input: {
      readonly lineage: readonly EventEnvelope[];
      readonly view: TranscriptView;
      /** The first `hist` ordinal free for overflow listings: the span's binding takes the one before it. */
      readonly overflowFrom?: number;
    },
    options?: CallOptions,
  ): Promise<Result<StateRecord, Refusal>>;
}
export interface ChainConfig {
  readonly components: readonly CompactionStrategy[];
  /** The runner's knob values, read through `knobs` (default `COMPACTION_CHAIN_KNOBS`). */
  readonly limits?: JsonObject;
  readonly knobs?: KnobRegistration;
  /** The bound model's window from its capability record, checked at construction. */
  readonly window: number | "unknown";
  /** A fallback window the composition declares, recorded with provenance `fallback`. */
  readonly fallbackWindow?: number;
  /** The plan-bound summariser role (REQ-KRN-523); absent, every compaction is model-free. */
  readonly summariser?: { readonly role: string };
  /** The run's context lineage and run, for the `hist` bindings. */
  readonly lineage: string;
  readonly origin: RunRef;
}
export interface ChainDeps extends Pick<PrepareDeps, "content" | "capture"> {
  readonly counter: ChunkCounter;
  readonly state: StatePort;
}
/** A completed `compaction`-purpose call: the summary the record cites and replay and resume reuse. */
export interface RecordedSummary {
  readonly event: EventRef;
  readonly call: number;
  readonly response: ArtifactRef;
  /** Its place among the compaction calls since the lineage's last record: 1, then one per repair nudge (default 1). */
  readonly attempt?: number;
}
/** A summariser call the composition makes (K2 §4.3 group 1): its request, its output cap and its attempt. */
export interface SummaryRequest {
  readonly need: StepNeed;
  readonly purpose: "compaction";
  readonly spanDigest: Digest;
  /** 1 for the first request, then one more per repair nudge. */
  readonly attempt: number;
  /** The call's output cap: `summaryMaxTokens`. */
  readonly maxOutputTokens: number;
  /** What the composition's `assemble` input takes for it: the view, the previous block left out, the template and any nudge. */
  readonly assembly: Required<Pick<AssemblyInput, "need" | "excludeStateBlock" | "summary">>;
}
/** `finish`'s input: the lineage, and the recorded summary, or the guard's refusal of the summariser's reservation. */
export interface FinishInput {
  readonly lineage: readonly EventEnvelope[];
  readonly summary?: RecordedSummary;
  /** The summariser call's reservation was refused (K2:761, :850): the compaction evicts (ADR-254). */
  readonly refused?: true;
}
/** The chain's walk (K2 §4.10): its outcome, the steps, the covered and kept items and the tokens. */
export interface CompactionPlan {
  readonly need: CompactionNeed;
  readonly directive: CompactDirective;
  readonly outcome: "applied" | "skipped" | "insufficient" | "failed";
  readonly window: ResolvedWindow;
  readonly steps: Body["applied"];
  readonly covered: readonly TranscriptItem[];
  readonly kept: readonly PlannerItem[];
  readonly tail: readonly PlannerItem[];
  readonly before: number;
  readonly after: number;
  readonly summarize: boolean;
  /** The summarising step's parameters, when `summarize`. */
  readonly summary?: SummaryParams;
  readonly limit?: NonNullable<Body["failure"]>["limit"];
  readonly obs: CompactionObservation;
}
export interface Finished {
  readonly draft: EventDraft;
  readonly body: Body;
  /** The run's terminal outcome when the record ends it: a limit, or an unreachable overflow target. */
  readonly end?: Extract<TerminalOutcome, { readonly kind: "failed" }>;
}
export interface OverflowFact {
  readonly inputTokens: number;
  readonly error: NonNullable<Body["rejected"]>["error"];
  readonly attempt: number;
}
export interface CompactionChain {
  /** The implicit directive's need before a `model_step` (REQ-KRN-520): the first component whose trigger fires. */
  needs(obs: CompactionObservation): Result<CompactionNeed | null, Refusal>;
  /** An explicit directive's need: a non-threshold reason only. */
  explicit(obs: CompactionObservation, d: CompactDirective): Result<CompactionNeed, Refusal>;
  /** The reactive path's model-free need, or the run's end once `overflowAttempts` are spent (REQ-KRN-519). */
  onOverflow(
    obs: CompactionObservation,
    fact: OverflowFact,
  ): Result<CompactionNeed | { readonly end: Finished["end"] }, Refusal>;
  /** Walks the chain for `need` over the lineage's limits; pure. */
  plan(
    obs: CompactionObservation,
    need: CompactionNeed,
    lineage: readonly EventEnvelope[],
  ): Result<CompactionPlan, Refusal>;
  /** The summariser request a summarising plan needs, or null (K2 §4.3 group 1). */
  summaryRequest(plan: CompactionPlan): SummaryRequest | null;
  /**
   * The repair nudge (K2:711): the next summariser request when the lineage's last compaction reply
   * is off-template and a nudge is left, else null (no reply yet, on template, or the nudges spent).
   */
  nudge(
    plan: CompactionPlan,
    input: { readonly lineage: readonly EventEnvelope[] },
    options?: CallOptions,
  ): Promise<Result<SummaryRequest | null, Refusal>>;
  /** The plan's one `context.compaction.recorded` draft (K2 §4.3 group 3). */
  finish(
    plan: CompactionPlan,
    input: FinishInput,
    options?: CallOptions,
  ): Promise<Result<Finished, Refusal>>;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: false });
/** A recorded reply as a record would apply it: capped, with the template headings it misses. */
interface Reply {
  readonly bytes: Uint8Array;
  readonly missing: readonly string[];
  readonly capped: boolean;
}
const OVERFLOW_END = Object.freeze({
  kind: "failed",
  reason: "context_overflow",
  cause: "subject",
} as const);
const LIMIT_END = Object.freeze({ ...OVERFLOW_END, errorClass: "compaction_limit" } as const);
/** The receipt's text (K2 §4.4): deterministic, so a replay renders the same bytes. */
const receiptText = (items: number, tokens: number, handle: string, summary: boolean): string =>
  summary
    ? `[compaction] The summary above replaces ${items} earlier items (about ${tokens} tokens); the full history is at ${handle} (page it with read_handle).`
    : `[compaction] Earlier history (${items} items, about ${tokens} tokens) is at ${handle}; page it with read_handle.`;
const sameItem = (a: TranscriptItem["item"], b: TranscriptItem["item"]): boolean =>
  a.item === b.item && a.event.seq === b.event.seq && a.event.hash === b.event.hash;

/** Resolves a request's window: the capability record's, else the declared fallback; otherwise refused (REQ-KRN-518). */
export function resolveWindow(
  window: number | "unknown",
  fallback?: number,
): Result<ResolvedWindow, Refusal> {
  if (typeof window === "number" && Number.isSafeInteger(window) && window > 0) {
    return ok({ tokens: window, provenance: "capability" });
  }
  if (fallback !== undefined && Number.isSafeInteger(fallback) && fallback > 0) {
    return ok({ tokens: fallback, provenance: "fallback" });
  }
  return err(
    refuse("window_unresolved", "no capability window and no declared fallback", ["window"]),
  );
}
/** The applied compactions of the current turn, and the last one's saving and the steps since it. */
function limitsOf(lineage: readonly EventEnvelope[]) {
  const out = { inTurn: 0, last: null as { saving: number; steps: number } | null };
  for (const e of lineage) {
    const p = e.payload as Partial<Body> | undefined;
    if (e.kind === "ledger.turn.opened") {
      out.inTurn = 0;
    } else if (e.kind === "ledger.step.opened" && out.last) {
      out.last.steps += 1;
    } else if (e.kind === "context.compaction.recorded" && p?.outcome === "applied" && p.tokens) {
      out.inTurn += 1;
      out.last = { saving: p.tokens.before.value - p.tokens.after.value, steps: 0 };
    }
  }
  return out;
}
/** A completed `compaction`-purpose call after the lineage's last record that no record cites: the summary a resume reuses (K2 §4.3). */
export function pendingSummary(lineage: readonly EventEnvelope[]): RecordedSummary | null {
  let purpose: Record<number, string> = {};
  let found: RecordedSummary | null = null;
  let attempt = 0;
  for (const e of lineage) {
    const p = (e.payload ?? {}) as { call?: number; purpose?: string; response?: ArtifactRef };
    if (e.kind === "model.call.requested" && typeof p.call === "number") {
      purpose = { ...purpose, [p.call]: purpose[p.call] ?? String(p.purpose) };
    } else if (e.kind === "model.call.completed" && typeof p.call === "number") {
      if (purpose[p.call] === "compaction" && p.response) {
        attempt += 1;
        found = {
          event: { run: e.stream.ref, seq: e.seq, hash: e.hash } as EventRef,
          call: p.call,
          response: p.response,
          attempt,
        };
      }
    } else if (e.kind === "context.compaction.recorded") {
      found = null;
      attempt = 0;
    }
  }
  return found;
}

/** The first of `names` that `deps` lacks, refused `seam_missing` at its path. */
export function missingSeam(
  deps: object | undefined,
  names: readonly string[],
): Result<true, Refusal> {
  const absent = names.find((n) => {
    const v = (deps as Record<string, unknown> | undefined)?.[n];
    return v === undefined || v === null;
  });
  return absent === undefined
    ? ok(true)
    : err(refuse("seam_missing", `the ${absent} seam is required`, ["deps", absent]));
}
/**
 * The `context/compact` chain (K2 §4.3): refused at construction when compaction is bound and the
 * bound model's window cannot be resolved (REQ-KRN-518), never silently disabled, and when a seam
 * it needs is missing.
 */
export function createCompactionChain(
  config: ChainConfig,
  deps: ChainDeps,
): Result<CompactionChain, Refusal> {
  const bound = resolveWindow(config.window, config.fallbackWindow);
  if (!bound.ok) {
    return bound;
  }
  const seams = missingSeam(deps, ["content", "capture", "counter", "state"]);
  if (!seams.ok) {
    return seams;
  }
  const limits = readKnobs(config.knobs ?? COMPACTION_CHAIN_KNOBS, config.limits ?? {}) as {
    stateCarrier: "immediate" | "off";
    maxCompactionsPerTurn: number;
    minSavingsTokens: number;
    overflowAttempts: number;
    overflowShrink: readonly number[];
  };
  const headTokens = deps.counter.count(
    encoder.encode(receiptText(99_999, 9_999_999, "hist:9999999", true)),
  );
  const measure = (obs: CompactionObservation): Result<PlannerView, Refusal> => {
    const window = resolveWindow(obs.window, config.fallbackWindow);
    if (!window.ok) {
      return window;
    }
    const pins = obs.view.state.pins;
    const items = obs.view.items
      .filter((i) => i.covered === undefined)
      .map((item) => ({
        item,
        tokens: obs.tokens(item),
        pinned: item.source === "context" && pins.some((p) => sameItem(p, item.item)),
      }));
    return ok({
      items,
      fixedTokens: obs.fixedTokens,
      window: window.value,
      outputTokens: obs.outputTokens,
      headTokens,
    });
  };
  const modelFree = config.summariser === undefined;

  const chain: CompactionChain = {
    needs(obs) {
      const v = measure(obs);
      if (!v.ok) {
        return v;
      }
      for (const c of config.components) {
        const need = c.trigger(v.value);
        if (need) {
          return ok({ ...need, modelFree: need.modelFree || modelFree });
        }
      }
      return ok(null);
    },
    explicit(obs, d) {
      const v = measure(obs);
      if (!v.ok) {
        return v;
      }
      if (!(COMPACTION_REASONS as readonly string[]).includes(d.reason) || d.implicit) {
        return err(refuse("compaction_reason_invalid", "an explicit directive's reason is closed"));
      }
      if (d.reason === "threshold" || d.reason === "overflow") {
        return err(refuse("compaction_reason_invalid", `${d.reason} is not a strategy's reason`));
      }
      if (d.reason !== "manual" && d.reason !== "phase_boundary") {
        return err(refuse("feature_unavailable", `the ${d.reason} reason is C1's`));
      }
      const first = config.components[0];
      const totalTokens = d.target
        ? Math.floor(d.target.fractionOfWindow * v.value.window.tokens)
        : (first?.target(v.value).totalTokens ?? 0);
      return ok({
        reason: d.reason,
        target: { totalTokens, historyTokens: Math.max(0, totalTokens - obs.fixedTokens) },
        ...(d.target ? { fractionOfWindow: d.target.fractionOfWindow } : {}),
        modelFree,
        resolved: { targetTokens: totalTokens },
      });
    },
    onOverflow(obs, fact) {
      if (fact.attempt > limits.overflowAttempts) {
        return ok({ end: OVERFLOW_END });
      }
      const v = measure(obs);
      if (!v.ok) {
        return v;
      }
      const shrink = limits.overflowShrink;
      const fraction = shrink[Math.min(fact.attempt, shrink.length) - 1] as number;
      const totalTokens = Math.floor(fraction * fact.inputTokens);
      return ok({
        reason: "overflow",
        target: { totalTokens, historyTokens: Math.max(0, totalTokens - obs.fixedTokens) },
        modelFree: true,
        rejected: { ...fact, attempt: fact.attempt as NonNullable<Body["rejected"]>["attempt"] },
        resolved: {
          overflowShrink: fraction,
          overflowAttempts: limits.overflowAttempts,
          targetTokens: totalTokens,
        },
      });
    },
    plan(obs, need, lineage) {
      const v = measure(obs);
      if (!v.ok) {
        return v;
      }
      const open = Object.entries(obs.view.calls).find(([, c]) => c.open);
      if (open) {
        return err(refuse("edit_not_on_boundary", `model call ${open[0]} has an attempt open`));
      }
      return walk(obs, v.value, need, lineage);
    },
    summaryRequest: (plan) => requestOf(plan, 1),
    async nudge(plan, input, options = {}) {
      const s = pendingSummary(input.lineage);
      const params = paramsOf(plan);
      if (!plan.summarize || !s) {
        return ok(null);
      }
      const reply = await replyOf(s, params, input.lineage, options);
      if (!reply.ok) {
        return reply;
      }
      const attempt = s.attempt ?? 1;
      const { missing, bytes } = reply.value;
      return missing.length === 0 || attempt > params.maxNudges
        ? ok(null)
        : ok(requestOf(plan, attempt + 1, { reply: s.event, bytes, text: nudgeText(missing) }));
    },
    finish: (plan, input, options = {}) => record(plan, input, options),
  };
  return ok(Object.freeze(chain));

  function paramsOf(plan: CompactionPlan): SummaryParams {
    return plan.summary ?? DEFAULT_SUMMARY;
  }
  /** A summariser request (K2:706–711): the span in the `summarize` view, the previous block left out, the template, any nudge. */
  function requestOf(
    plan: CompactionPlan,
    attempt: number,
    nudge?: NonNullable<AssemblyInput["summary"]>["nudge"],
  ): SummaryRequest | null {
    const first = plan.covered[0];
    const last = plan.covered.at(-1);
    if (!plan.summarize || plan.outcome !== "applied" || !first || !last) {
      return null;
    }
    const { template, maxOutputTokens } = paramsOf(plan);
    const need = {
      view: "summarize",
      span: { from: first.item.event, through: last.item.event },
    } as const;
    const summary = { template: templateRef(template), text: templateText(template) };
    return {
      need,
      purpose: "compaction",
      spanDigest: spanDigest(plan),
      attempt,
      maxOutputTokens,
      assembly: { need, excludeStateBlock: true, summary: nudge ? { ...summary, nudge } : summary },
    };
  }
  /** A recorded reply as the record would apply it: read, capped at `summaryMaxTokens`, and its missing headings. */
  async function replyOf(
    s: RecordedSummary,
    params: SummaryParams,
    lineage: readonly EventEnvelope[],
    options: CallOptions,
  ): Promise<Result<Reply, Refusal>> {
    const purpose = lineage.find(
      (e) => e.kind === "model.call.requested" && (e.payload as { call?: number }).call === s.call,
    )?.payload as { purpose?: string } | undefined;
    const isRecorded = lineage.some(
      (e) => e.kind === "model.call.completed" && e.seq === s.event.seq,
    );
    if (purpose?.purpose !== "compaction" || !isRecorded) {
      return err(refuse("summary_unrecorded", "the summary's compaction call is not recorded"));
    }
    const read = await deps.content(s.response, options);
    if (read.state !== "ok") {
      return err(refuse("content_unavailable", `the summary reads ${read.state}`));
    }
    const bytes = capReply(read.bytes, params.maxOutputTokens, deps.counter);
    const missing = missingHeadings(decoder.decode(bytes), params.template);
    return ok({ bytes, missing, capped: bytes.length < read.bytes.length });
  }
  function directiveOf(need: CompactionNeed): CompactDirective {
    return {
      kind: "compact",
      reason: need.reason,
      implicit: need.reason === "threshold",
      ...(need.fractionOfWindow ? { target: { fractionOfWindow: need.fractionOfWindow } } : {}),
    };
  }
  /** K2 §4.3's chain semantics over a simulated view: each step's overlay, then a re-measure. */
  function walk(
    obs: CompactionObservation,
    v: PlannerView,
    need: CompactionNeed,
    lineage: readonly EventEnvelope[],
  ): Result<CompactionPlan, Refusal> {
    const before = v.fixedTokens + sum(v.items);
    const base = {
      need,
      directive: directiveOf(need),
      window: v.window,
      obs,
      before,
      after: before,
      steps: [],
      covered: [],
      kept: [],
      tail: v.items,
      summarize: false,
    };
    const { inTurn, last } = limitsOf(lineage);
    const isThrash =
      need.reason === "threshold" &&
      last !== null &&
      last.steps <= 1 &&
      last.saving < limits.minSavingsTokens;
    if (isThrash) {
      return ok({ ...base, outcome: "failed", limit: "thrash" });
    }
    let items = v.items;
    let hasHead = false;
    const covered: TranscriptItem[] = [];
    const kept: PlannerItem[] = [];
    const steps: Body["applied"][number][] = [];
    let summarize = false;
    let summary: SummaryParams | undefined;
    const measured = () => (hasHead ? v.headTokens : 0) + sum(kept) + sum(items);
    for (const c of config.components) {
      if (measured() <= need.target.historyTokens) {
        break;
      }
      const p = c.plan({ ...v, items: hasHead ? [headItem(v), ...items] : items }, need);
      // With a head in place, the planner's index 0 is the head, which the span already covers.
      const through = p ? p.through - (hasHead ? 1 : 0) : -1;
      if (!p || through < 0) {
        continue;
      }
      const span = items.slice(0, through + 1);
      const pins = kept.length + span.filter((x) => x.pinned).length;
      if (!isCut(items, through + 1) || pins > KEPT_PIN_LIMIT) {
        return err(
          refuse("plan_invalid", `${c.instance}'s plan splits a pair or keeps too many pins`),
        );
      }
      covered.push(...span.filter((x) => !x.pinned).map((x) => x.item));
      kept.push(...span.filter((x) => x.pinned));
      items = items.slice(through + 1);
      hasHead = true;
      const op = p.summarize && !need.modelFree ? "summarize" : "evict";
      steps.push({ strategy: c.instance as never, op, items: span.length });
      if (op === "summarize") {
        summarize = true;
        summary = p.summary ?? DEFAULT_SUMMARY;
        break;
      }
    }
    const after = v.fixedTokens + measured();
    if (steps.length === 0) {
      return ok({ ...base, outcome: "skipped" });
    }
    if (after - v.fixedTokens > need.target.historyTokens) {
      return ok({ ...base, outcome: "insufficient", after });
    }
    // The cap counts applied compactions: a directive with nothing to apply never trips it.
    if (inTurn >= limits.maxCompactionsPerTurn) {
      return ok({ ...base, outcome: "failed", limit: "max_compactions_per_turn" });
    }
    return ok({
      ...base,
      outcome: "applied",
      steps,
      covered,
      kept,
      tail: items,
      after,
      summarize,
      ...(summary ? { summary } : {}),
    });
  }
  function headItem(v: PlannerView): PlannerItem {
    const head = { item: { event: {}, item: 1 }, source: "compaction", role: "user" } as never;
    return { item: head, tokens: v.headTokens, pinned: false };
  }
  function spanDigest(plan: CompactionPlan): Digest {
    const d = digest({
      covered: plan.covered.map((i) => i.item),
      kept: plan.kept.map((k) => k.item.item),
    });
    return (d.ok ? d.value : "sha256:") as Digest;
  }
  async function record(
    plan: CompactionPlan,
    input: FinishInput,
    options: CallOptions,
  ): Promise<Result<Finished, Refusal>> {
    const { view } = plan.obs;
    const tokens = (value: number) => ({ value, method: plan.obs.method });
    const common = {
      directive: plan.directive,
      model: "none" as const,
      tokens: {
        before: tokens(plan.before),
        after: tokens(plan.after),
        target: plan.need.target.totalTokens,
        window: plan.window.tokens,
        windowProvenance: plan.window.provenance,
      },
      trigger: {
        ...(plan.need.firedBy ? { firedBy: plan.need.firedBy as never } : {}),
        resolved: { ...plan.need.resolved },
      },
      ...(plan.need.rejected ? { rejected: plan.need.rejected } : {}),
    };
    if (plan.outcome !== "applied") {
      const body: Body = {
        ...common,
        outcome: plan.outcome,
        epoch: view.epoch,
        applied: [],
        covered: null,
        replacement: [],
        handles: [],
        state: null,
        stateCarrier: "none",
        ...(plan.limit ? { failure: { errorClass: "compaction_limit", limit: plan.limit } } : {}),
      };
      const end =
        plan.outcome === "failed"
          ? LIMIT_END
          : plan.outcome === "insufficient" && plan.need.reason === "overflow"
            ? OVERFLOW_END
            : undefined;
      return ok({ draft: draftOf(body), body, ...(end ? { end } : {}) });
    }
    return applied(plan, input, options, common);
  }
  /**
   * What a summarising plan applies (ADR-254): the capped summary when its reply is on template; an
   * eviction with `summary.fallback: 'evict'` once the nudges are spent; an eviction with no `summary`
   * member when the reservation was refused. An off-template reply with a nudge left is refused.
   */
  async function summaryOf(plan: CompactionPlan, input: FinishInput, options: CallOptions) {
    const params = paramsOf(plan);
    const s = input.summary;
    if (input.refused) {
      return ok({ applied: null, member: null });
    }
    if (!s) {
      return err(refuse("summary_unrecorded", "the summary's compaction call is not recorded"));
    }
    const reply = await replyOf(s, params, input.lineage, options);
    if (!reply.ok) {
      return reply;
    }
    const attempts = s.attempt ?? 1;
    const isSpent = attempts > params.maxNudges;
    if (reply.value.missing.length > 0 && !isSpent) {
      return err(
        refuse("summary_off_template", "an off-template reply gets its repair nudge first"),
      );
    }
    const tokens = deps.counter.count(reply.value.bytes);
    const member = {
      call: s.event,
      spanDigest: spanDigest(plan),
      template: templateRef(params.template) as never,
      tokens: { value: tokens, method: deps.counter.method },
      attempts,
      ...(reply.value.missing.length > 0 ? { fallback: "evict" as const } : {}),
    };
    if (member.fallback) {
      return ok({ applied: null, member });
    }
    const ref = reply.value.capped
      ? await deps.capture(
          { bytes: reply.value.bytes, mediaType: "text/plain", class: "content" },
          options,
        )
      : ok({ ref: s.response });
    return ref.ok ? ok({ applied: { ref: ref.value.ref, tokens }, member }) : ref;
  }
  async function applied(
    plan: CompactionPlan,
    input: FinishInput,
    options: CallOptions,
    common: Pick<Body, "directive" | "model" | "tokens" | "trigger" | "rejected">,
  ): Promise<Result<Finished, Refusal>> {
    const { view, handles: table } = plan.obs;
    const first = plan.covered[0] as TranscriptItem;
    const last = plan.covered.at(-1) as TranscriptItem;
    const epoch = view.epoch + 1;
    const outcome = plan.summarize ? await summaryOf(plan, input, options) : null;
    if (outcome && !outcome.ok) {
      return outcome;
    }
    const s = outcome?.value.applied ?? undefined;
    const summaryTokens = s?.tokens ?? 0;
    const span = await spanText(plan, options);
    if (!span.ok) {
      return span;
    }
    const hist = await deps.capture(
      { bytes: encoder.encode(span.value), mediaType: "text/plain", class: "content" },
      options,
    );
    if (!hist.ok) {
      return hist;
    }
    const carried = limits.stateCarrier !== "off";
    const overflowFrom = nextHandle(table, "hist").ordinal + 1;
    const state = await deps.state.record({ lineage: input.lineage, view, overflowFrom }, options);
    if (!state.ok) {
      return state;
    }
    if (carried && !state.value.block) {
      return err(refuse("state_block_missing", "the state port gave no code-rendered block"));
    }
    const listings = carried ? (state.value.listings ?? []) : [];
    const specs = [hist.value.ref];
    for (const l of listings) {
      const captured = await deps.capture(
        { bytes: encoder.encode(l.text), mediaType: "text/plain", class: "content" },
        options,
      );
      if (!captured.ok) {
        return captured;
      }
      specs.push(captured.value.ref);
    }
    const bound = bindHandles(
      table,
      specs.map((ref) => ({
        kind: "hist",
        lineage: config.lineage as never,
        origin: config.origin,
        introduced: first.item,
        at: { epoch },
        content: ref as never,
      })),
    );
    if (!bound.ok) {
      return bound;
    }
    const [binding, ...overflow] = bound.value as Body["handles"];
    const named = carried ? state.value.overflow : [];
    const isBound =
      named.length === overflow.length &&
      named.every(
        (h, i) =>
          printHandle(h) === printHandle(overflow[i]?.id ?? h) &&
          printHandle(h) === printHandle(listings[i]?.handle ?? { kind: "", ordinal: 0 }),
      );
    if (!binding || !isBound) {
      return err(
        refuse("state_overflow_unbound", "each overflow listing is bound after the span's handle"),
      );
    }
    const coveredTokens = plan.covered.reduce((n, i) => n + plan.obs.tokens(i), 0);
    const receipt = encoder.encode(
      receiptText(plan.covered.length, coveredTokens, printHandle(binding.id), s !== undefined),
    );
    const captured = await deps.capture(
      { bytes: receipt, mediaType: "text/plain", class: "content" },
      options,
    );
    if (!captured.ok) {
      return captured;
    }
    const block =
      carried && state.value.block
        ? await deps.capture(
            { bytes: encoder.encode(state.value.block), mediaType: "text/plain", class: "content" },
            options,
          )
        : null;
    if (block && !block.ok) {
      return block;
    }
    const after =
      plan.obs.fixedTokens +
      summaryTokens +
      deps.counter.count(receipt) +
      sum(plan.kept) +
      sum(plan.tail);
    const body: Body = {
      ...common,
      model: plan.summarize && config.summariser ? { role: config.summariser.role } : "none",
      tokens: { ...common.tokens, after: { value: after, method: plan.obs.method } },
      outcome: "applied",
      epoch,
      // A summarising step that falls back, or whose reservation was refused, evicts its span.
      applied: plan.steps.map((x) => (x.op === "summarize" && !s ? { ...x, op: "evict" } : x)),
      covered: {
        from: first.item,
        through: last.item,
        items: plan.covered.length,
        kept: plan.kept.map((k) => k.item.item),
      },
      replacement: [
        ...(s ? [{ kind: "summary" as const, role: "user" as const, ref: s.ref as never }] : []),
        { kind: "receipt", role: "user", ref: captured.value.ref as never },
        ...(block?.ok
          ? [{ kind: "state" as const, role: "user" as const, ref: block.value.ref as never }]
          : []),
      ],
      handles: [binding, ...overflow],
      state: {
        manifestDigest: state.value.manifestDigest,
        lines: state.value.lines,
        overflow: [...named],
      },
      stateCarrier: block ? "immediate" : "none",
      ...(outcome?.value.member ? { summary: outcome.value.member } : {}),
    };
    const checked = checkCompactionBindings(body);
    return checked.ok ? ok({ draft: draftOf(body), body }) : checked;
  }
  /** The covered span's text, item by item: the bytes the `hist` handle binds. */
  async function spanText(
    plan: CompactionPlan,
    options: CallOptions,
  ): Promise<Result<string, Refusal>> {
    const parts: string[] = [];
    const live = liveContent(plan.obs.view);
    for (const item of plan.covered) {
      const ref = live.find((l) => l.item === item)?.ref;
      // A typed answer's bytes are its canonical JSON; an effect still pending renders nothing (ADR-310).
      if (!ref && (item.answer || item.effect !== undefined)) {
        parts.push(...(item.answer ? [`[${item.role}] ${answerText(item.answer)}`] : []));
        continue;
      }
      const read = ref ? await deps.content(ref as ArtifactRef, options) : null;
      if (read?.state !== "ok") {
        return err(
          refuse(
            "content_unavailable",
            `item ${item.item.event.seq}.${item.item.item} does not read`,
          ),
        );
      }
      parts.push(`[${item.role}] ${decoder.decode(read.bytes)}`);
    }
    return ok(parts.join("\n\n"));
  }
}
/**
 * INV-K2-2 over one record (K2:931; REQ-KRN-549): an applied compaction binds its covered span to its
 * first handle, a `hist` handle, and binds each handle its state overflow names in the same record,
 * after the span's; a record that applied nothing binds none. A violation is a malformed payload.
 */
export function checkCompactionBindings(body: Body): Result<true, Refusal> {
  if (body.outcome !== "applied") {
    return body.handles.length === 0
      ? ok(true)
      : err(refuse("compaction_unbound", "a record that applied nothing binds no handle"));
  }
  const [span, ...rest] = body.handles;
  if (!body.covered || span?.id.kind !== "hist") {
    return err(refuse("compaction_unbound", "the covered span is not bound to a `hist` handle"));
  }
  const bound = rest.map((b) => printHandle(b.id));
  const named = (body.state?.overflow ?? []).map((h) => printHandle(h));
  return named.length === bound.length && named.every((h, i) => h === bound[i])
    ? ok(true)
    : err(refuse("state_overflow_unbound", "an overflow handle is not bound in the record"));
}
const draftOf = (body: Body): EventDraft =>
  ({
    kind: "context.compaction.recorded",
    schema: CONTEXT_SCHEMAS["context.compaction.recorded"],
    payload: body,
  }) as EventDraft;
