// The context kit's T75 cases, for T76's kit to run (T75 deliverable 6; the cases-module pattern of
// assembly.ts and budgets.ts): the compaction chain on the model-free path, over support.ts's rig and
// the assembler's harness. Each case holds one of T75's acceptance criteria at the fixture layer by
// named checks; `COMPACTION_KNOB_EFFECTS` is the knobs' effect-test table a kit runs (K7 §5.6). They
// import only the part's public entry, `contracts` and fixtures. The state port is a stand-in typed by
// the port (T75a's fold replaces it); the fake model is a function of the request's size, so no case
// reads the network. Every value is synthetic.
import {
  type EventEnvelope,
  type JsonObject,
  type Refusal,
  type Result,
  canonicalize,
  digest,
  ok,
} from "@heniochos/contracts";
import { type KnobRegistration, knobParity } from "@heniochos/contracts/compose";
import {
  COMPACTION_OUTCOMES,
  type ContextCompactionRecordedBody,
} from "@heniochos/contracts/harness";
import type { ArtifactRef } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  COMPACTION_CHAIN_KNOBS,
  type ChainConfig,
  type CompactionChain,
  type CompactionNeed,
  type CompactionObservation,
  type CompactionPlan,
  type CompactionStrategy,
  type Finished,
  type PlannerView,
  REACH_TRIGGER,
  SUMMARIZE_OLDEST,
  SUMMARIZE_OLDEST_KNOBS,
  type StatePort,
  type SummaryRequest,
  createCompactionChain,
  dormantKnobs,
  messageDraft,
  pendingSummary,
  printHandle,
  readHandle,
  summarizeOldest,
} from "@heniochos/context";
import { COUNTER, LAYOUTS } from "./fixtures/assembly.fixture.js";
import {
  FIXED_TOKENS,
  ITEM_TOKENS,
  LINEAGE,
  LONG,
  OUTPUT_TOKENS,
  PINNED,
  SHORT,
  WINDOW_TOKENS,
} from "./fixtures/compaction.fixture.js";
import { onTemplate } from "./fixtures/summary.fixture.js";
import { harness, step, toolResult } from "./harness.js";
import { RUN, type Rig, fx, rig } from "./support.js";

type Body = ContextCompactionRecordedBody;
type Check = { readonly name: string; readonly holds: boolean };
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const c = (name: string, holds: boolean): Check => ({ name, holds });
const dec = new TextDecoder();
const encoded = (v: unknown) => {
  const t = canonicalize(v ?? null);
  return t.ok ? t.value : "";
};
/** A text of exactly `n` tokens under the heuristic counter, tagged so each item's bytes differ. */
export const tok = (n: number, tag: string): string => `${tag} `.padEnd(n * 4, "x");
export function must<T>(r: Result<T, Refusal>): T {
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
}

/**
 * Appends `script`'s items to `r`, one per letter: `a` a main model turn, `t` its tool result, `p`
 * a pin; each of `size(i)` tokens. A fresh rig starts with the task.
 */
/** A fixed clock and counting ids, so two rigs fed alike hold identical events (the resume case). */
const fixed = () => {
  let n = 0;
  return {
    clock: { now: () => 1_763_640_000_000 },
    ids: { next: () => `0190a1b2-c3d4-7e5f-8a9b-${(n += 1).toString(16).padStart(12, "0")}` },
  };
};
export async function history(
  script: string,
  size: (i: number) => number = () => ITEM_TOKENS,
  r?: Rig,
): Promise<Rig> {
  const run = r ?? rig();
  const events = await run.events();
  if (events.length === 0) {
    await run.fixture([fx.created(await run.text(tok(ITEM_TOKENS, "task")))]);
  }
  let call = events.filter((e) => e.kind === "model.call.requested").length;
  let effect = events.filter((e) => e.kind === "effects.effect.settled").length;
  for (const [i, k] of [...script].entries()) {
    const text = await run.text(tok(size(i), `${k}${events.length + i}`));
    if (k === "a") {
      call += 1;
      await run.fixture([fx.requested(call, "main")]);
      await run.fixture([fx.completed(call, text)]);
    } else if (k === "t") {
      effect += 1;
      await run.fixture([fx.settled(effect, text)]);
    } else {
      await run.append([
        messageDraft({ purpose: "pin", role: "user", ref: text as never, source: {} }),
      ]);
    }
  }
  return run;
}
/** A request's measure: the view, its handles, each item's tokens from its stored bytes, and the rest. */
export async function observe(
  r: Rig,
  o: { readonly window?: number | "unknown"; readonly fixed?: number } = {},
): Promise<CompactionObservation> {
  const f = await r.fold();
  return {
    view: f.transcript,
    handles: f.handles,
    tokens: (i) => {
      const ref = i.replaced?.replacement ?? i.content;
      const bytes = ref ? r.store.peek(ref.digest) : undefined;
      return bytes ? COUNTER.count(bytes) : 0;
    },
    fixedTokens: o.fixed ?? FIXED_TOKENS,
    window: o.window ?? WINDOW_TOKENS,
    outputTokens: OUTPUT_TOKENS,
    method: COUNTER.method,
  };
}
const used = (obs: CompactionObservation) =>
  obs.fixedTokens +
  obs.view.items.filter((i) => i.covered === undefined).reduce((n, i) => n + obs.tokens(i), 0);
/** The state port's stand-in, typed by the port: a digest of the lineage's seqs and a one-line block (T75a's fold replaces it). */
export const STATE: StatePort = {
  record: ({ lineage }) => {
    const d = digest(lineage.map((e) => e.seq));
    return Promise.resolve(
      ok({
        manifestDigest: (d.ok ? d.value : "sha256:") as never,
        lines: lineage.length,
        overflow: [],
        block: `state: ${lineage.length} facts`,
      }),
    );
  },
};
export function chainOf(
  r: Rig,
  over: Partial<ChainConfig> = {},
  deps: object = {},
): CompactionChain {
  return must(
    createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: WINDOW_TOKENS,
        lineage: LINEAGE,
        origin: RUN,
        ...over,
      },
      { ...r.store, counter: COUNTER, state: STATE, ...deps },
    ),
  );
}
/** One compaction as a driver runs it: the need (the triggers', unless given), the walk and the record, appended. */
export async function compact(
  r: Rig,
  chain: CompactionChain,
  need?: (obs: CompactionObservation) => Result<CompactionNeed | null, Refusal>,
  o: Parameters<typeof observe>[1] = {},
) {
  const obs = await observe(r, o);
  const n = must(need ? need(obs) : chain.needs(obs));
  if (!n) {
    return null;
  }
  const lineage = await r.events();
  const plan = must(chain.plan(obs, n, lineage));
  const done = must(await chain.finish(plan, { lineage }));
  await r.append([done.draft]);
  return { obs, need: n, plan, done, body: done.body };
}
const manual = (target?: number) => ({
  kind: "compact" as const,
  reason: "manual" as const,
  implicit: false,
  ...(target ? { target: { fractionOfWindow: target } } : {}),
});
const recordsOf = async (r: Rig): Promise<Body[]> =>
  (await r.events())
    .filter((e) => e.kind === "context.compaction.recorded")
    .map((e) => e.payload as Body);
const contentRefs = (v: unknown): ArtifactRef[] =>
  typeof v !== "object" || v === null
    ? []
    : "digestDomain" in v && "byteLength" in v
      ? [v as ArtifactRef]
      : Object.values(v).flatMap(contentRefs);
const textOfRef = async (r: Rig, ref: unknown): Promise<string> => {
  const read = await r.store.content(ref as ArtifactRef);
  return read.state === "ok" ? dec.decode(read.bytes) : "";
};
/** A third-party planner that evicts the first turn only: the chain's cheap first component. */
const firstTurn = (instance: string, calls: string[]): CompactionStrategy => ({
  instance,
  kind: "@fixture/context#compact.firstTurn",
  threshold: () => Number.MAX_SAFE_INTEGER,
  trigger: () => null,
  target: () => ({ totalTokens: 0, historyTokens: 0 }),
  plan: (v) => {
    calls.push(instance);
    const cut = v.items.findIndex((x, i) => i >= 4 && x.item.role !== "tool");
    return cut > 0 ? { through: cut - 1, summarize: false } : null;
  },
});
/** The fake model: it rejects a request above `limit` tokens, with the error or the stop, else it answers. */
const fakeModel = (limit: number, rejects: "context_overflow" | "context_window_exceeded") => {
  const seen = { answered: 0, rejected: 0 };
  return {
    seen,
    call: (inputTokens: number) =>
      inputTokens > limit
        ? ((seen.rejected += 1), { kind: "rejected" as const, error: rejects })
        : ((seen.answered += 1), { kind: "answered" as const }),
  };
};
/** The kernel's part, played: a step whose request overflows takes the reactive path and retries. */
async function overflowRun(
  error: "context_overflow" | "context_window_exceeded",
  limit: number,
  overflowAttempts: number,
) {
  const r = await history(LONG);
  const chain = chainOf(r, { limits: { overflowAttempts }, summariser: { role: "compaction" } });
  const model = fakeModel(limit, error);
  let end: unknown = null;
  for (let attempt = 1; ; attempt += 1) {
    const obs = await observe(r);
    const reply = model.call(used(obs));
    if (reply.kind === "answered") {
      break;
    }
    const need = must(
      chain.onOverflow(obs, { inputTokens: used(obs), error: reply.error, attempt }),
    );
    if ("end" in need) {
      end = need.end;
      break;
    }
    const lineage = await r.events();
    const done = must(await chain.finish(must(chain.plan(obs, need, lineage)), { lineage }));
    await r.append([done.draft]);
    if (done.end) {
      end = done.end;
      break;
    }
  }
  return { model: model.seen, end, records: await recordsOf(r) };
}

/** The knobs' effect tests (REQ-KRN-530): two values each, and the observable each yields; a knob a part ignores yields equal ones. */
export interface KnobEffect {
  readonly knob: string;
  readonly values: readonly [JsonObject, JsonObject];
  observe(config: JsonObject, knobs?: KnobRegistration): Promise<string>;
}
const viaComponent =
  (script: string, need?: "manual") =>
  async (config: JsonObject, knobs?: KnobRegistration): Promise<string> => {
    const r = await history(script);
    const chain = chainOf(r, { components: [summarizeOldest("compact-1", config, knobs)] });
    const out = await compact(r, chain, need ? (o) => chain.explicit(o, manual()) : undefined);
    // The declared effect: the record's outcome and tokens.
    return encoded(out ? { outcome: out.body.outcome, tokens: out.body.tokens } : "no-trigger");
  };
const viaChain =
  (run: (chain: CompactionChain, r: Rig) => Promise<unknown>) =>
  async (config: JsonObject, knobs?: KnobRegistration): Promise<string> => {
    const r = await history(LONG);
    const chain = chainOf(r, { limits: config, ...(knobs ? { knobs } : {}) });
    return encoded(await run(chain, r));
  };
export interface Summarised {
  readonly r: Rig;
  readonly chain: CompactionChain;
  readonly plan: CompactionPlan;
  readonly asked: readonly SummaryRequest[];
  readonly finished: Result<Finished, Refusal>;
  readonly body: Body | null;
}
/**
 * One summarising compaction over the long history, as a driver runs it (T76a): the summariser's
 * call answered by `reply`, a repair nudge answered the same while the chain asks one, then the record.
 */
export async function summarised(
  reply: string | readonly string[],
  config: JsonObject = {},
  knobs?: KnobRegistration,
  input: { readonly refused?: true; readonly nudges?: false } = {},
): Promise<Summarised> {
  const replies = typeof reply === "string" ? [reply] : reply;
  const r = await history(LONG);
  const chain = chainOf(r, {
    components: [summarizeOldest("compact-1", config, knobs)],
    summariser: { role: "compaction" },
  });
  const obs = await observe(r);
  const plan = must(chain.plan(obs, must(chain.needs(obs)) as CompactionNeed, await r.events()));
  const asked: SummaryRequest[] = [];
  for (let next = input.refused ? null : chain.summaryRequest(plan), call = 90; next; call += 1) {
    asked.push(next);
    await r.fixture([fx.requested(call, "compaction")]);
    const text = replies[Math.min(asked.length, replies.length) - 1] as string;
    await r.fixture([fx.completed(call, await r.text(text))]);
    next =
      input.nudges === false ? null : must(await chain.nudge(plan, { lineage: await r.events() }));
  }
  const lineage = await r.events();
  const summary = pendingSummary(lineage) ?? undefined;
  const refused = input.refused ? { refused: true as const } : {};
  const finished = await chain.finish(plan, {
    lineage,
    ...(summary ? { summary } : {}),
    ...refused,
  });
  if (finished.ok) {
    await r.append([finished.value.draft]);
  }
  return { r, chain, plan, asked, finished, body: finished.ok ? finished.value.body : null };
}
const viaSummary =
  (reply: string) =>
  async (config: JsonObject, knobs?: KnobRegistration): Promise<string> => {
    const { body, asked } = await summarised(reply, config, knobs);
    // The declared effect: the record's `summary` member, but its event references, and its steps.
    const { call: _call, spanDigest: _span, ...summary } = body?.summary ?? {};
    return encoded({
      summary,
      ops: body?.applied.map((x) => x.op),
      asked: asked.length,
    });
  };
/** One applied compaction, a step, more history, then the trigger again: what the thrash guard sees. */
const reTrigger = async (chain: CompactionChain, r: Rig) => {
  await compact(r, chain);
  await r.fixture([fx.step(1)]);
  await history("atatattatatattatattat", undefined, r);
  return (await compact(r, chain))?.body.failure ?? "no-limit";
};
export const COMPACTION_KNOB_EFFECTS: readonly KnobEffect[] = [
  {
    knob: "trigger",
    values: [{ trigger: "fraction" }, { trigger: "reserve" }],
    observe: viaComponent(SHORT),
  },
  {
    knob: "triggerFractionOfWindow",
    values: [{ triggerFractionOfWindow: 0.8 }, { triggerFractionOfWindow: 0.3 }],
    observe: viaComponent(SHORT),
  },
  {
    knob: "reserve",
    values: [
      { trigger: "reserve", reserve: { share: 0.15, floorTokens: 16_000 } },
      { trigger: "reserve", reserve: { share: 0.15, floorTokens: 1_000 } },
    ],
    observe: viaComponent(SHORT),
  },
  {
    knob: "targetFractionOfWindow",
    values: [{ targetFractionOfWindow: 0.45 }, { targetFractionOfWindow: 0.15 }],
    observe: viaComponent(LONG),
  },
  {
    knob: "keepRecent",
    values: [
      { keepRecent: { tokens: 20_000, maxFractionOfWindow: 0.15 } },
      { keepRecent: { tokens: 20_000, maxFractionOfWindow: 0.05 } },
    ],
    observe: viaComponent(LONG),
  },
  {
    // T76a: the output cap; a reply over it is cut to it, so the summary's tokens differ.
    knob: "summaryMaxTokens",
    values: [{ summaryMaxTokens: 2_000 }, { summaryMaxTokens: 60 }],
    observe: viaSummary(onTemplate({ "Critical Context": tok(400, "long") })),
  },
  {
    // T76a: the template; a reply with one heading is on a one-heading template only.
    knob: "template",
    values: [{}, { template: { headings: ["Goal"] } }],
    observe: viaSummary("## Goal\nFix the date test."),
  },
  {
    // T76a: the repair nudges; an off-template reply is nudged once at the default, never at 0.
    knob: "maxSummaryAttempts",
    values: [{ maxSummaryAttempts: 1 }, { maxSummaryAttempts: 0 }],
    observe: viaSummary("Summary: off the template."),
  },
  {
    // T76: the research-only carrier; off, the record carries no block.
    knob: "stateCarrier",
    values: [{ stateCarrier: "immediate" }, { stateCarrier: "off" }],
    observe: viaChain(async (chain, r) => {
      const body = (await compact(r, chain))?.body;
      return body && { carrier: body.stateCarrier, kinds: body.replacement.map((x) => x.kind) };
    }),
  },
  {
    knob: "maxCompactionsPerTurn",
    values: [{ maxCompactionsPerTurn: 2 }, { maxCompactionsPerTurn: 1 }],
    observe: viaChain(async (chain, r) => {
      await compact(r, chain);
      await history("atatatat", undefined, r);
      return (await compact(r, chain, (o) => chain.explicit(o, manual(0.2))))?.body.outcome;
    }),
  },
  {
    knob: "minSavingsTokens",
    values: [{ minSavingsTokens: 1 }, { minSavingsTokens: 1_000_000 }],
    observe: viaChain(reTrigger),
  },
  {
    knob: "overflowAttempts",
    values: [{ overflowAttempts: 1 }, { overflowAttempts: 0 }],
    observe: viaChain(async (chain, r) =>
      chain.onOverflow(await observe(r), {
        inputTokens: 10_000,
        error: "context_overflow",
        attempt: 1,
      }),
    ),
  },
  {
    knob: "overflowShrink",
    values: [{ overflowShrink: [0.7, 0.5, 0.35] }, { overflowShrink: [0.5] }],
    observe: viaChain(async (chain, r) =>
      chain.onOverflow(await observe(r), {
        inputTokens: 10_000,
        error: "context_overflow",
        attempt: 1,
      }),
    ),
  },
];
/** `registration` with `knob`'s reader replaced by one that ignores it: the mutant an effect test must catch. */
const ignoring = (registration: KnobRegistration, knob: string): KnobRegistration => ({
  ...registration,
  readers: { ...registration.readers, [knob]: () => undefined },
});
const view = (fixedTokens: number): PlannerView => ({
  items: [],
  fixedTokens,
  window: { tokens: WINDOW_TOKENS, provenance: "capability" },
  outputTokens: OUTPUT_TOKENS,
  headTokens: 0,
});

export const COMPACTION_CASES: readonly Scenario[] = [
  scenario("compact.planners-are-model-free-overlays", async () => {
    const r = await history(LONG);
    const spy = { calls: 0, stream: () => ((spy.calls += 1), null) };
    const chain = chainOf(r, {}, { model: spy });
    const before = await r.events();
    const items = (await r.fold()).transcript.items.length;
    const obs = await observe(r);
    const need = must(chain.needs(obs)) as CompactionNeed;
    const strategy = summarizeOldest("compact-1");
    const views = [0, 1].map(() => must(chain.plan(obs, need, before)).covered.map((i) => i.item));
    const out = await compact(r, chain);
    const overflow = must(
      chain.onOverflow(await observe(r), {
        inputTokens: 9_000,
        error: "context_overflow",
        attempt: 1,
      }),
    );
    const after = await r.events();
    const refs = after.flatMap((e) => contentRefs(e.payload));
    const reads = await Promise.all(refs.map((ref) => r.store.content(ref)));
    const fold = (await r.fold()).transcript;
    return [
      c(
        "no planner, trigger or record calls a model: the spy in the chain's seams saw nothing",
        spy.calls === 0 && out !== null && "reason" in overflow && overflow.modelFree,
      ),
      c(
        "the plan is deterministic: the same view plans the same span twice",
        encoded(views[0]) === encoded(views[1]) && strategy.kind === SUMMARIZE_OLDEST,
      ),
      c(
        "compaction is an overlay: every earlier event is unchanged, and every content reference still reads",
        before.every((e, i) => after[i]?.seq === e.seq && after[i]?.hash === e.hash) &&
          reads.length > 0 &&
          reads.every((x) => x.state === "ok"),
      ),
      c(
        "the covered items stay in the view, marked covered, and the head takes their place",
        fold.items.length === items + (out?.body.replacement.length ?? 0) &&
          fold.items.filter((i) => i.covered === 1).length === out?.body.covered?.items &&
          fold.items.findIndex((i) => i.source === "compaction") +
            (out?.body.replacement.length ?? 0) ===
            fold.items.findIndex((i) => i.covered === 1),
      ),
    ];
  }),

  scenario("compact.summary-only-from-a-recorded-call", async () => {
    // Two runs built alike up to the summariser's completed call: one finishes, the other crashes first.
    const build = async () => {
      const r = await history(LONG, undefined, rig(fixed()));
      return { r, chain: chainOf(r, { summariser: { role: "compaction" } }) };
    };
    const a = await build();
    const obs = await observe(a.r);
    const need = must(a.chain.needs(obs)) as CompactionNeed;
    const plan = must(a.chain.plan(obs, need, await a.r.events()));
    const request = a.chain.summaryRequest(plan);
    const unrecorded = await a.chain.finish(plan, { lineage: await a.r.events() });
    const main = (await a.r.events()).find(
      (e) => e.kind === "model.call.completed",
    ) as EventEnvelope;
    const mainCall = await a.chain.finish(plan, {
      lineage: await a.r.events(),
      summary: {
        event: { run: main.stream.ref, seq: main.seq, hash: main.hash } as never,
        call: 1,
        response: (main.payload as { response: ArtifactRef }).response,
      },
    });
    const summarise = async (r: Rig) => {
      await r.fixture([fx.requested(90, "compaction")]);
      // T76a: an on-template reply, which the summariser's template check applies.
      await r.fixture([
        fx.completed(90, await r.text(onTemplate({ Progress: "The tests were fixed." }))),
      ]);
    };
    await summarise(a.r);
    const run = async (r: Rig, chain: CompactionChain) => {
      const o = await observe(r);
      const lineage = await r.events();
      const p = must(chain.plan(o, must(chain.needs(o)) as CompactionNeed, lineage));
      const summary = pendingSummary(lineage) ?? undefined;
      const done = must(await chain.finish(p, { lineage, ...(summary ? { summary } : {}) }));
      await r.append([done.draft]);
      return { body: done.body, seq: (await r.events()).at(-1)?.seq ?? 0, summary };
    };
    const first = await run(a.r, a.chain);
    const b = await build();
    await summarise(b.r);
    // A fresh process after the crash: a new chain, the lineage re-read, the recorded summary reused.
    const resumed = await run(b.r, chainOf(b.r, { summariser: { role: "compaction" } }));
    const replays = await Promise.all([a.r.fold(), a.r.fold()]);
    const heads = replays.map((f) => f.transcript.items.find((i) => i.source === "compaction"));
    const asked = (await b.r.events()).filter(
      (e) =>
        e.kind === "model.call.requested" &&
        (e.payload as { purpose: string }).purpose === "compaction",
    );
    return [
      c(
        "a summarising plan names its request: the covered span, with purpose compaction",
        request?.purpose === "compaction" &&
          request.need.view === "summarize" &&
          request.need.span.from.seq === plan.covered[0]?.item.event.seq,
      ),
      c(
        "with no recorded call, or a main call's response, the summary is refused",
        !unrecorded.ok &&
          unrecorded.error.code === "summary_unrecorded" &&
          !mainCall.ok &&
          mainCall.error.code === "summary_unrecorded",
      ),
      c(
        "the summary is the recorded compaction call's response, committed before the record",
        first.body.outcome === "applied" &&
          first.body.summary !== undefined &&
          first.body.summary.call.seq < first.seq &&
          encoded(first.body.replacement[0]?.ref) === encoded(first.summary?.response) &&
          encoded(first.body.model) === encoded({ role: "compaction" }),
      ),
      c(
        "replay renders the recorded summary, never a new one",
        encoded(heads[0]?.content) === encoded(first.summary?.response) &&
          encoded(heads[0]) === encoded(heads[1]),
      ),
      c(
        "a resume between the summary and the record re-plans and reuses it: the record is identical, with one summariser call",
        encoded(resumed.body) === encoded(first.body) && asked.length === 1,
      ),
    ];
  }),

  scenario("compact.chain-runs-in-order-and-stops-at-target", async () => {
    const r = await history(LONG);
    const calls: string[] = [];
    const seen: PlannerView[] = [];
    const so = summarizeOldest("compact-2");
    const watched: CompactionStrategy = { ...so, plan: (v, n) => (seen.push(v), so.plan(v, n)) };
    const spy: CompactionStrategy = {
      ...firstTurn("compact-3", calls),
      plan: () => (calls.push("compact-3"), null),
    };
    const chain = chainOf(r, { components: [firstTurn("compact-1", calls), watched, spy] });
    const live = (await r.fold()).transcript.items.length;
    const out = await compact(r, chain);
    const records = await recordsOf(r);
    return [
      c("the second component's trigger fires the chain", out?.need.firedBy === "compact-2"),
      c(
        "both run in order, the second over the view the first left: its head first, then fewer items",
        encoded(out?.body.applied.map((s) => s.strategy)) === encoded(["compact-1", "compact-2"]) &&
          seen[0]?.items[0]?.item.source === "compaction" &&
          (seen[0]?.items.length ?? live) < live,
      ),
      c(
        "the chain stops at the firing component's target: the third never plans",
        !calls.includes("compact-3") &&
          (out?.body.tokens.after.value ?? Infinity) - FIXED_TOKENS <=
            (out?.need.target.historyTokens ?? 0),
      ),
      c("one record lists both steps", records.length === 1 && records[0]?.applied.length === 2),
    ];
  }),

  scenario("compact.one-record-per-directive", async () => {
    const r = await history(LONG);
    const chain = chainOf(r, { limits: { maxCompactionsPerTurn: 1 } });
    const directives = [
      await compact(r, chain),
      await compact(r, chain, (o) => chain.explicit(o, manual())),
      await compact(r, chain, (o) => chain.explicit(o, manual(0.01))),
    ];
    await history(LONG, undefined, r);
    directives.push(await compact(r, chain, (o) => chain.explicit(o, manual())));
    const records = await recordsOf(r);
    return [
      c(
        "each directive, implicit or explicit, has exactly one record",
        directives.every((d) => d !== null) && records.length === directives.length,
      ),
      c(
        "each outcome is from the closed set, and applied, skipped, insufficient and failed each occur",
        records.every((x) => (COMPACTION_OUTCOMES as readonly string[]).includes(x.outcome)) &&
          encoded(records.map((x) => x.outcome)) ===
            encoded(["applied", "skipped", "insufficient", "failed"]),
      ),
      c(
        "every record was admitted as a real store admits it: stated, valid against its committed schema, under its size",
        r.written.filter((k) => k === "context.compaction.recorded").length === records.length,
      ),
      c(
        "only the applied record opens an epoch",
        encoded(records.map((x) => x.epoch)) === encoded([1, 1, 1, 1]) &&
          records.slice(1).every((x) => x.covered === null && x.handles.length === 0),
      ),
    ];
  }),

  scenario("compact.eviction-mode-runs-without-a-model", async () => {
    const r = await history(LONG);
    const chain = chainOf(r);
    const obs = await observe(r);
    const need = must(chain.needs(obs)) as CompactionNeed;
    const plan = must(chain.plan(obs, need, await r.events()));
    const out = await compact(r, chain);
    const bound = chainOf(r, { summariser: { role: "compaction" } });
    const overflow = must(
      bound.onOverflow(obs, { inputTokens: 9_000, error: "context_overflow", attempt: 1 }),
    ) as CompactionNeed;
    return [
      c(
        "with no summariser bound, the need is model-free and the plan asks no summary",
        need.modelFree && !plan.summarize && chain.summaryRequest(plan) === null,
      ),
      c(
        "summarize-oldest evicts: one evict step, no model, no summary, a receipt and the state block",
        out?.body.applied[0]?.op === "evict" &&
          out.body.model === "none" &&
          out.body.summary === undefined &&
          encoded(out.body.replacement.map((x) => x.kind)) === encoded(["receipt", "state"]),
      ),
      c(
        "with a summariser bound, the reactive path stays model-free",
        overflow.modelFree && !must(bound.plan(obs, overflow, await r.events())).summarize,
      ),
    ];
  }),

  scenario("compact.window-resolves-per-request-with-provenance", async () => {
    const r = await history(LONG);
    const chain = chainOf(r);
    const at = (window: number | "unknown") => observe(r, { window });
    const small = must(chain.needs(await at(WINDOW_TOKENS)));
    const large = must(chain.needs(await at(2 * WINDOW_TOKENS)));
    const cr = await history(LONG);
    const capability = await compact(cr, chainOf(cr));
    const f = await history(LONG);
    const fallback = await compact(
      f,
      chainOf(f, { window: "unknown", fallbackWindow: WINDOW_TOKENS }),
      undefined,
      { window: "unknown" },
    );
    const none = createCompactionChain(
      {
        components: [summarizeOldest("compact-1")],
        window: "unknown",
        lineage: LINEAGE,
        origin: RUN,
      },
      { ...r.store, counter: COUNTER, state: STATE },
    );
    const unknownRequest = chain.needs(await at("unknown"));
    return [
      c(
        "triggers follow the request's window: it fires at 12,000 tokens and not at 24,000",
        small?.resolved.triggerTokens === 8_800 && large === null,
      ),
      c(
        "a capability window is recorded with provenance capability",
        capability?.body.tokens.window === WINDOW_TOKENS &&
          capability.body.tokens.windowProvenance === "capability",
      ),
      c(
        "with no window, the declared fallback is used and recorded with provenance fallback",
        fallback?.body.tokens.window === WINDOW_TOKENS &&
          fallback.body.tokens.windowProvenance === "fallback",
      ),
      c(
        "with compaction bound, no window and no fallback, construction refuses with a typed reason",
        !none.ok && none.error.code === "window_unresolved",
      ),
      c(
        "and a request with no window and no fallback is refused, never silently uncompacted",
        !unknownRequest.ok && unknownRequest.error.code === "window_unresolved",
      ),
    ];
  }),

  scenario("compact.share-and-floor-trigger", async () => {
    const floor = summarizeOldest("r1", {
      trigger: "reserve",
      reserve: { share: 0.15, floorTokens: 3_000 },
    });
    const share = summarizeOldest("r2", {
      trigger: "reserve",
      reserve: { share: 0.15, floorTokens: 1_000 },
    });
    const fired = floor.trigger(view(8_001));
    return [
      c(
        "the trigger fires when free context falls below the floor, which here exceeds the share",
        floor.trigger(view(8_000)) === null && fired !== null,
      ),
      c(
        "and below the share where the share exceeds the floor",
        share.trigger(view(9_200)) === null && share.trigger(view(9_201)) !== null,
      ),
      c(
        "the need carries the share, the floor and the tokens it fired at",
        fired?.resolved.reserveShare === 0.15 &&
          fired.resolved.reserveFloorTokens === 3_000 &&
          fired.resolved.triggerTokens === 8_001,
      ),
    ];
  }),

  scenario("compact.pins-survive-and-the-receipt-names-the-evicted-history", async () => {
    const r = await history(PINNED);
    const pin = (await r.fold()).transcript.state.pins[0];
    const out = await compact(r, chainOf(r));
    const fold = await r.fold();
    const kept = fold.transcript.items.find((i) => encoded(i.item) === encoded(pin));
    const handle = out?.body.handles[0];
    const receipt = await textOfRef(r, out?.body.replacement[0]?.ref);
    const read = handle ? await readHandle(fold.handles, printHandle(handle.id), r.store) : null;
    const span = read?.ok && read.value.kind === "available" ? dec.decode(read.value.bytes) : "";
    return [
      c(
        "a pin inside the covered span stays live, and the record keeps it",
        kept !== undefined &&
          kept.covered === undefined &&
          encoded(out?.body.covered?.kept) === encoded([pin]),
      ),
      c(
        "the receipt names the hist handle bound in the same record",
        handle?.id.kind === "hist" && receipt.includes(printHandle(handle.id)),
      ),
      c(
        "the handle reads back the evicted history, item by item, without the pin",
        span.includes("[user] task") && span.includes("[assistant] a0") && !span.includes(" p1"),
      ),
    ];
  }),

  scenario("compact.overflow-shrinks-geometrically-and-retries", async () => {
    const error = await overflowRun("context_overflow", 2_200, 1);
    const stop = await overflowRun("context_window_exceeded", 2_200, 1);
    const shrinking = await overflowRun("context_overflow", 1_400, 3);
    const spent = await overflowRun("context_overflow", 1_400, 1);
    const fractions = shrinking.records.map(
      (x) => x.tokens.target / (x.rejected?.inputTokens ?? 1),
    );
    return [
      c(
        "an overflow error, or the window-exceeded stop, takes a model-free compaction and one retry that the model answers",
        [error, stop].every(
          (x) =>
            x.model.rejected === 1 &&
            x.model.answered === 1 &&
            x.end === null &&
            x.records.length === 1 &&
            x.records[0]?.directive.reason === "overflow" &&
            x.records[0].applied[0]?.op === "evict" &&
            x.records[0].model === "none",
        ) && stop.records[0]?.rejected?.error === "context_window_exceeded",
      ),
      c(
        "each attempt's target is a shrinking fraction of its rejected size: 0.7, then 0.5",
        fractions.length === 2 &&
          Math.abs((fractions[0] ?? 0) - 0.7) < 0.001 &&
          Math.abs((fractions[1] ?? 0) - 0.5) < 0.001,
      ),
      c(
        "an unreachable target ends the run failed/context_overflow, recorded insufficient",
        shrinking.records[1]?.outcome === "insufficient" &&
          encoded(shrinking.end) ===
            encoded({ kind: "failed", reason: "context_overflow", cause: "subject" }),
      ),
      c(
        "with its attempts spent the run ends there, and no further model call ever succeeds on the path",
        spent.records.length === 1 &&
          encoded(spent.end) === encoded(shrinking.end) &&
          shrinking.model.answered === 0 &&
          spent.model.answered === 0,
      ),
    ];
  }),

  scenario("compact.directives-implicit-and-explicit", async () => {
    const r = await history(LONG);
    const chain = chainOf(r);
    const out = await compact(r, chain);
    await r.fixture([fx.step(1), fx.requested(40, "main")]);
    await r.fixture([fx.completed(40, await r.text(tok(ITEM_TOKENS, "a40")))]);
    const events = await r.events();
    const recorded = events.findIndex((e) => e.kind === "context.compaction.recorded");
    const stepAt = events.findIndex(
      (e) => e.kind === "model.call.requested" && (e.payload as { call: number }).call === 40,
    );
    const obs = await observe(r);
    const refused = (["_custom", "bogus", "threshold", "overflow"] as const).map((reason) =>
      chain.explicit(obs, { kind: "compact", reason: reason as never, implicit: false }),
    );
    const implicit = chain.explicit(obs, { ...manual(), implicit: true });
    const idle = chain.explicit(obs, { kind: "compact", reason: "idle", implicit: false });
    const explicit = await compact(r, chain, (o) => chain.explicit(o, manual(0.2)));
    return [
      c(
        "threshold compaction is the driver's implicit directive, recorded before the model_step",
        encoded(out?.body.directive) ===
          encoded({ kind: "compact", reason: "threshold", implicit: true }) &&
          recorded >= 0 &&
          recorded < stepAt,
      ),
      c(
        "an explicit directive outside the non-threshold reasons is refused",
        [...refused, implicit].every(
          (x) => !x.ok && x.error.code === "compaction_reason_invalid",
        ) &&
          !idle.ok &&
          idle.error.code === "feature_unavailable",
      ),
      c(
        "a manual directive is explicit, and recorded as such",
        encoded(explicit?.body.directive) === encoded(manual(0.2)),
      ),
    ];
  }),

  scenario("compact.per-turn-cap-and-thrash", async () => {
    const r = await history(LONG);
    await r.fixture([fx.turn(1)]);
    const capped = chainOf(r, { limits: { maxCompactionsPerTurn: 1 } });
    await compact(r, capped);
    await history("atatatat", undefined, r);
    const second = await compact(r, capped, (o) => capped.explicit(o, manual(0.2)));
    await r.fixture([fx.turn(2)]);
    const nextTurn = await compact(r, capped, (o) => capped.explicit(o, manual(0.2)));
    const t = await history(LONG);
    const thrash = await reTrigger(chainOf(t, { limits: { minSavingsTokens: 1_000_000 } }), t);
    const u = await history(LONG);
    const control = await reTrigger(chainOf(u), u);
    const LIMIT = {
      kind: "failed",
      reason: "context_overflow",
      cause: "subject",
      errorClass: "compaction_limit",
    };
    return [
      c(
        "past maxCompactionsPerTurn the run ends failed/context_overflow with errorClass compaction_limit",
        second?.body.outcome === "failed" &&
          encoded(second.body.failure) ===
            encoded({ errorClass: "compaction_limit", limit: "max_compactions_per_turn" }) &&
          encoded(second.done.end) === encoded(LIMIT),
      ),
      c("the cap counts per turn", nextTurn?.body.outcome !== "failed"),
      c(
        "a compaction that saved too little, triggered again at the next step, trips the thrash guard",
        encoded(thrash) === encoded({ errorClass: "compaction_limit", limit: "thrash" }) &&
          control === "no-limit",
      ),
    ];
  }),

  scenario("compact.record-carries-thresholds-window-tokens-and-the-epoch", async () => {
    const h = await harness(LAYOUTS.bounded);
    const first = await step(h, {}, tok(ITEM_TOKENS, "a0"));
    for (let i = 1; i <= 11; i += 1) {
      await toolResult(h, i, tok(ITEM_TOKENS, `t${i}`));
      await step(h, {}, tok(ITEM_TOKENS, `a${i}`));
    }
    const before = (await h.r.fold()).transcript.items.filter((i) => i.covered === undefined);
    const out = await compact(h.r, chainOf(h.r));
    const next = await step(h);
    const b = out?.body;
    return [
      c(
        "it records the resolved thresholds",
        encoded(b?.trigger.resolved) ===
          encoded({
            triggerFractionOfWindow: 0.8,
            triggerTokens: 8_800,
            targetFractionOfWindow: 0.45,
            targetTokens: 5_400,
            keepRecentTokens: 1_800,
          }),
      ),
      c(
        "the window and the token counts carry their provenance",
        b?.tokens.window === WINDOW_TOKENS &&
          b.tokens.windowProvenance === "capability" &&
          b.tokens.before.method === "heuristic" &&
          b.tokens.after.method === "heuristic" &&
          b.tokens.before.value > b.tokens.after.value,
      ),
      c(
        "the strategy, the trigger, the model, the input range by item id and the output",
        b?.applied[0]?.strategy === "compact-1" &&
          b.trigger.firedBy === "compact-1" &&
          b.model === "none" &&
          encoded(b.covered?.from) === encoded(before[0]?.item) &&
          encoded(b.covered?.through) === encoded(out?.plan.covered.at(-1)?.item) &&
          b.covered?.items === out?.plan.covered.length &&
          b.replacement.every((x) => x.ref.digestDomain === "keyed-content@1"),
      ),
      c(
        "the compaction opens epoch 1, and the next AssemblyRecord carries it",
        first.record.epoch === 0 && b?.epoch === 1 && next.record.epoch === 1,
      ),
    ];
  }),

  scenario("compact.knobs-are-declared-and-effect-tested", async () => {
    const effects = await Promise.all(
      COMPACTION_KNOB_EFFECTS.map(async (k) => {
        const reg = SUMMARIZE_OLDEST_KNOBS.knobs.some((x) => x.name === k.knob)
          ? SUMMARIZE_OLDEST_KNOBS
          : COMPACTION_CHAIN_KNOBS;
        const [a, b] = await Promise.all(k.values.map((v) => k.observe(v)));
        const mutant = ignoring(reg, k.knob);
        const [ma, mb] = await Promise.all(k.values.map((v) => k.observe(v, mutant)));
        return { knob: k.knob, effective: a !== b, caught: ma === mb };
      }),
    );
    const declared = [...SUMMARIZE_OLDEST_KNOBS.knobs, ...COMPACTION_CHAIN_KNOBS.knobs];
    return [
      c(
        "every compaction knob is declared with a reader and an effect test the table runs",
        knobParity(SUMMARIZE_OLDEST_KNOBS).length === 0 &&
          knobParity(COMPACTION_CHAIN_KNOBS).length === 0 &&
          encoded(declared.map((k) => k.name).sort()) ===
            encoded(COMPACTION_KNOB_EFFECTS.map((k) => k.knob).sort()),
      ),
      c(
        "each knob's two values change what the record or the reactive path shows",
        effects.every((e) => e.effective),
      ),
      c(
        "and each effect test fails when the part ignores the knob",
        effects.every((e) => e.caught),
      ),
    ];
  }),

  scenario("compact.threshold-knobs-report-dormant", async () => {
    const config = {
      triggerFractionOfWindow: 0.8,
      keepRecent: { tokens: 20_000, maxFractionOfWindow: 0.15 },
    };
    const strategy = summarizeOldest("compact-1", config);
    const reach = (maxInputTokens: number) =>
      dormantKnobs(strategy, config, {
        window: { tokens: 200_000, provenance: "capability" },
        outputTokens: OUTPUT_TOKENS,
        maxInputTokens,
      });
    const dormant = reach(50_000);
    return [
      c(
        "a plan whose budget cannot reach the trigger reports each threshold knob it sets dormant",
        encoded(dormant) ===
          encoded([
            { instance: "compact-1", knob: "triggerFractionOfWindow", precondition: REACH_TRIGGER },
            { instance: "compact-1", knob: "keepRecent", precondition: REACH_TRIGGER },
          ]),
      ),
      c("a plan that can reach it reports none", reach(180_000).length === 0),
    ];
  }),
];
