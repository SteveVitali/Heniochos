// The context kit's T67 cases, for T76's kit to run (T67 deliverable 5; the cases-module pattern of
// assembly.ts): token accounting and static-tier budgets, the static-prefix refusal at admission,
// the four `ContextNeed` views, and the budget notice. They import only the part's public entry,
// `contracts` and fixtures, so a kit can take them over as they are; the package suite runs them
// now (budgets.test.ts). SD-198's helper is `instructions`', which `context` cannot import: these
// cases call a recording stand-in that returns scripted verdicts and computes nothing, and the
// boundary under the real helper is `tooling/test/static-prefix.test.mjs`, over the built packages.
import {
  type EventEnvelope,
  type Refusal,
  type Result,
  canonicalize,
  check,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { TokenCount } from "@heniochos/contracts/harness";
import type { BudgetVector } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  type AdmissionDeps,
  type Assembled,
  type AssemblyInput,
  type BudgetWarning,
  type Chunk,
  type ChunkCounter,
  type NoticeProvider,
  type StaticPrefixCheck,
  admitContext,
  assemble,
  bindHandles,
  budgetNotice,
  checkPrefixStability,
} from "@heniochos/context";
import { COUNTER, LAYOUTS } from "./fixtures/assembly.fixture.js";
import {
  CEILINGS,
  COST_WARNING,
  ENVELOPE_FIGURES,
  MARKERS,
  MULTIBYTE,
  OUTPUTS,
  PREVIEW_BYTES,
  PROMPT,
  TOKENIZER,
  WARNING,
} from "./fixtures/budgets.fixture.js";
import {
  type Harness,
  harness,
  inputs,
  next,
  record,
  recorded,
  step,
  textOf,
  toolResult,
} from "./harness.js";
import { committedSchema, fx, itemOf, spec } from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
type Tier = "stable" | "context" | "history" | "volatile";
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({ id, run });
const c = (name: string, holds: boolean): Check => ({ name, holds });
const json = (v: unknown) => {
  const t = canonicalize(v);
  return t.ok ? t.value : "";
};
const tierOf = (a: Pick<Assembled, "chunks" | "record">, tier: Tier) =>
  a.chunks.slice(
    a.record.tiers[tier].first,
    a.record.tiers[tier].first + a.record.tiers[tier].chunks,
  );
const texts = (cs: readonly Chunk[]) => cs.map((x) => textOf(x.bytes));
const sum = (cs: readonly Chunk[]) => cs.reduce((n, x) => n + x.segment.tokens.value, 0);
const encoder = new TextEncoder();
const ref = (e: EventEnvelope) => ({ run: e.stream.ref, seq: e.seq, hash: e.hash });

/**
 * A recording stand-in for SD-198's helper: it keeps each call and returns its scripted verdicts in
 * turn.
 */
function recorder(verdicts: readonly Result<unknown, Refusal>[]) {
  const calls: { readonly prefix: TokenCount | "unknown"; readonly ceilings: BudgetVector }[] = [];
  const check: StaticPrefixCheck = (prefix, ceilings) => {
    calls.push({ prefix, ceilings });
    return verdicts[(calls.length - 1) % verdicts.length] ?? ok(null);
  };
  return { calls, check };
}
const DENIAL = refusal("budget_insufficient", "the scripted verdict refuses", ["input_tokens"]);
const INSUFFICIENT = err(DENIAL);
const admissionDeps = (h: Harness, checkStaticPrefix: StaticPrefixCheck): AdmissionDeps => ({
  ...h.r.store,
  counter: COUNTER,
  checkStaticPrefix,
});
const runInputs = (h: Harness) => ({ stable: h.stable, surfaces: h.surfaces, context: h.context });
/** A notice on every request, so a view that drops notices shows it. */
const STEADY: NoticeProvider = {
  id: "notice-1",
  render: () => ({ key: "steady", text: "A steady notice." }),
};

/**
 * Settles `effect` with `text` and binds its `out` handle in the settle, as the tools part does
 * (DK2-3).
 */
async function spilled(h: Harness, effect: number, text: string): Promise<void> {
  const fold = await h.r.fold();
  const content = await h.r.text(text);
  const at = (await h.r.events()).at(-1) as EventEnvelope;
  const bound = bindHandles(fold.handles, [spec("out", itemOf(at), content)]);
  if (!bound.ok) {
    throw new Error(bound.error.code);
  }
  await h.r.fixture([fx.settled(effect, content, bound.value[0])]);
}
/** A run with two recorded steps and three tool results between them, one with a bound handle. */
async function withHistory(options: Parameters<typeof harness>[1] = {}): Promise<Harness> {
  const h = await harness(LAYOUTS.bounded, options);
  await step(h);
  await toolResult(h, 1, OUTPUTS[0]);
  await spilled(h, 2, OUTPUTS[1]);
  await toolResult(h, 3, MULTIBYTE);
  await step(h);
  return h;
}
/**
 * Assembles and records the next request for `need`, with the same view rendered `full` for
 * comparison.
 */
async function stepWith(
  h: Harness,
  need: NonNullable<AssemblyInput["need"]>,
  counter: ChunkCounter = COUNTER,
) {
  const [config, base, input] = await inputs(h, { need });
  const deps = { ...base, counter };
  const [a, whole] = [
    await assemble(config, deps, input),
    await assemble(config, deps, { ...input, need: { view: "full" } }),
  ];
  if (!a.ok || !whole.ok) {
    throw new Error(a.ok ? "full view refused" : a.error.code);
  }
  await record(h, a.value);
  return { a: a.value, whole: whole.value };
}
/** A `fresh` view's prompt, committed as the step directive that names it commits it. */
async function promptOf(h: Harness) {
  const prompt = await h.r.text(PROMPT);
  h.r.store.confirm({ prompt });
  return prompt as never;
}
/** The span from the first tool result to the last, as a `summarize` view names it. */
async function toolSpan(h: Harness) {
  const tools = (await h.r.fold()).transcript.items.filter((i) => i.source === "tool");
  return {
    from: tools[0]?.item.event as never,
    through: tools.at(-1)?.item.event as never,
  };
}
/** One `metadata_only` descriptor line: its label, kind, size and the decoded preview. */
const LINE = /^- (.+): (\w+) (\w+), (\d+) bytes; preview (".*")$/u;
const parseLines = (descriptor: string) =>
  descriptor
    .split("\n")
    .slice(1)
    .map((l) => LINE.exec(l))
    .map((m) => ({
      label: m?.[1],
      bytes: Number(m?.[4]),
      preview: m ? (JSON.parse(m[5] ?? '""') as string) : undefined,
    }));

/**
 * Per-tier and per-source counts that sum to the estimate, with the counter's method and error
 * bound.
 */
function accounted(a: Assembled, counter: ChunkCounter): boolean {
  const { record } = a;
  const tiers = (["stable", "context", "history", "volatile"] as const).map((t) => ({
    range: record.tiers[t],
    chunks: tierOf(a, t),
  }));
  const sources = new Set(a.chunks.map((x) => x.segment.source));
  const bySource = Object.entries(record.bySource);
  return (
    tiers.every((t) => t.range.tokens.value === sum(t.chunks)) &&
    tiers.reduce((n, t) => n + t.range.tokens.value, 0) === record.estimate.inputTokens &&
    bySource.length === sources.size &&
    bySource.every(([s, n]) => n.value === sum(a.chunks.filter((x) => x.segment.source === s))) &&
    bySource.reduce((n, [, v]) => n + v.value, 0) === record.estimate.inputTokens &&
    [...tiers.map((t) => t.range.tokens), ...bySource.map(([, v]) => v)].every(
      (x) => x.method === counter.method,
    ) &&
    record.estimate.method === counter.method &&
    record.estimate.errorBound === counter.errorBound &&
    check(committedSchema("heniochos/assembly-record@1"), record).ok
  );
}

export const BUDGET_CASES: readonly Scenario[] = [
  scenario("budgets.token-accounting", async () => {
    const h = await withHistory();
    const counted = async (on: Harness, need: NonNullable<AssemblyInput["need"]>) =>
      (await stepWith(on, need, TOKENIZER)).a;
    const set: Assembled[] = [await counted(h, { view: "full" })];
    set.push(await counted(h, { view: "fresh", prompt: await promptOf(h) }));
    set.push(await counted(h, { view: "metadata_only", previewBytes: PREVIEW_BYTES }));
    set.push(await counted(h, { view: "summarize", span: await toolSpan(h) }));
    set.push(await counted(await harness(LAYOUTS.bounded, { stepTime: true }), { view: "full" }));
    return [
      c(
        "every assembly records its need's view",
        set.map((a) => a.record.need).join() === "full,fresh,metadata_only,summarize,full",
      ),
      c(
        "every assembly's tier and source counts sum to its estimate, with the counter's method and error bound",
        set.every((a) => accounted(a, TOKENIZER)),
      ),
      c(
        "the fixture set covers every tier and more than one source",
        set.some((a) => a.record.tiers.volatile.chunks > 0) &&
          set.every((a) => Object.keys(a.record.bySource).length > 1),
      ),
    ];
  }),

  scenario("budgets.static-tier-budgets", async () => {
    const h = await harness(LAYOUTS.bounded);
    const stand = recorder([ok(null)]);
    const deps = admissionDeps(h, stand.check);
    const admit = (budgets: { readonly stable?: number; readonly context?: number }) =>
      admitContext({ layout: h.config.layout, budgets }, deps, runInputs(h), CEILINGS);
    const open = await admit({});
    if (!open.ok) {
      return [c("admits with no declared budget", false)];
    }
    const { stable, context } = open.value.tiers;
    const first = await step(h);
    const at = await admit({ stable: stable.value, context: context.value });
    const overStable = await admit({ stable: stable.value - 1, context: context.value });
    const overContext = await admit({ stable: stable.value, context: context.value - 1 });
    const refused = [overStable, overContext];
    return [
      c(
        "admission counts each static tier as the first request renders it",
        stable.value === first.record.tiers.stable.tokens.value &&
          context.value === first.record.tiers.context.tokens.value &&
          stable.value > 0 &&
          context.value > 0,
      ),
      c("a static tier at its declared budget is admitted", at.ok),
      c(
        "a tier one token over its budget is refused `static_budget_exceeded`, naming the tier",
        !overStable.ok &&
          overStable.error.code === "static_budget_exceeded" &&
          json(overStable.error.path) === '["stable"]' &&
          overStable.error.reason.includes("stable") &&
          !overContext.ok &&
          overContext.error.code === "static_budget_exceeded" &&
          json(overContext.error.path) === '["context"]',
      ),
      c(
        "each refusal has T2's `Refusal` shape",
        refused.every((r) => !r.ok && check(committedSchema("heniochos/refusal@1"), r.error).ok),
      ),
      c(
        "a budget breach refuses before the static-prefix check is asked",
        stand.calls.length === 2,
      ),
    ];
  }),

  scenario("budgets.static-prefix-admission", async () => {
    const h = await harness(LAYOUTS.bounded);
    const first = await step(h);
    const stand = recorder([ok(null), INSUFFICIENT]);
    const deps = admissionDeps(h, stand.check);
    const config = { layout: h.config.layout };
    const admitted = await admitContext(config, deps, runInputs(h), CEILINGS);
    const refused = await admitContext(config, deps, runInputs(h), CEILINGS);
    const expected =
      first.record.tiers.stable.tokens.value + first.record.tiers.context.tokens.value;
    // Every configuration of verdict, ceilings and budgets: admission only admits or refuses.
    const grid = [];
    for (const verdict of [ok(null), INSUFFICIENT]) {
      for (const ceilings of [{}, { steps: 1 }, CEILINGS, { model_calls: 3, input_tokens: 1 }]) {
        for (const budgets of [{}, { stable: 0 }, { context: 1_000_000 }]) {
          const one = recorder([verdict]);
          grid.push(
            await admitContext(
              { ...config, budgets },
              admissionDeps(h, one.check),
              runInputs(h),
              ceilings,
            ),
          );
        }
      }
    }
    return [
      c(
        "admission reports the static prefix's size: the stable and context tiers' tokens",
        admitted.ok &&
          admitted.value.staticPrefix.value === expected &&
          admitted.value.staticPrefix.method === COUNTER.method &&
          admitted.value.errorBound === COUNTER.errorBound,
      ),
      c(
        "each admission calls the static-prefix check once, with that size and the run's ceilings",
        stand.calls.length === 2 &&
          stand.calls.every(
            (x) => json(x.prefix) === json({ value: expected, method: COUNTER.method }),
          ) &&
          stand.calls.every((x) => x.ceilings === CEILINGS),
      ),
      c("the check's refusal is the admission's, typed", !refused.ok && refused.error === DENIAL),
      c(
        "no configuration yields a warning: every outcome admits with the report alone or refuses (A-09)",
        grid.length === 24 &&
          grid.every((r) =>
            r.ok
              ? json(Object.keys(r.value).sort()) === '["errorBound","staticPrefix","tiers"]'
              : r.error.kind === "refused",
          ) &&
          grid.some((r) => r.ok) &&
          !grid.some((r) => /warn/iu.test(json(r))),
      ),
    ];
  }),

  scenario("needs.views", async () => {
    const h = await withHistory({ notices: [STEADY] });
    const full = await step(h);
    const fresh = (await stepWith(h, { view: "fresh", prompt: await promptOf(h) })).a;
    const { a: meta, whole } = await stepWith(h, {
      view: "metadata_only",
      previewBytes: PREVIEW_BYTES,
    });
    const span = await toolSpan(h);
    const summary = (await stepWith(h, { view: "summarize", span })).a;
    const empty = await next(h, {
      need: { view: "summarize", span: { from: span.through, through: span.from } },
    });
    const after = await step(h);
    const descriptor = texts(tierOf(meta, "history"));
    const lines = parseLines(descriptor[0] ?? "");
    const stream = [...meta.chunks.map((x) => textOf(x.bytes)), json(meta.parts)].join("\n");
    const sameStatic = (a: Assembled) =>
      json(texts(tierOf(a, "stable"))) === json(texts(tierOf(full, "stable"))) &&
      json(texts(tierOf(a, "context"))) === json(texts(tierOf(full, "context")));
    return [
      c(
        "`full` renders every live history item as recorded",
        OUTPUTS.every((o) => texts(tierOf(full, "history")).includes(o)) &&
          texts(tierOf(full, "history")).includes(MULTIBYTE),
      ),
      c(
        "`fresh` renders the stable and context tiers and the one prompt in place of history",
        sameStatic(fresh) &&
          json(texts(tierOf(fresh, "history"))) === json([PROMPT]) &&
          tierOf(fresh, "history")[0]?.segment.role === "user",
      ),
      c(
        "`metadata_only` renders the stable and context tiers and one descriptor in place of history",
        sameStatic(meta) &&
          tierOf(meta, "history").length === 1 &&
          descriptor[0]?.startsWith("History (metadata only;") === true,
      ),
      c(
        "the descriptor lists every live span with its size, and the bound handle as its label",
        json(lines.map((l) => l.bytes)) ===
          json(tierOf(whole, "history").map((x) => x.bytes.length)) &&
          lines.some((l) => l.label === "out:1") &&
          lines.some((l) => l.label?.startsWith("item ") === true),
      ),
      c(
        "every preview is the span's own leading bytes, at most the bound, cut on a character boundary",
        lines.every(
          (l) =>
            l.preview !== undefined &&
            encoder.encode(l.preview).length <= PREVIEW_BYTES &&
            !l.preview.includes("�"),
        ) &&
          lines.some((l) => l.preview === `ab${"é".repeat(7)}`) &&
          lines.some((l) => l.preview === OUTPUTS[0].slice(0, PREVIEW_BYTES)),
      ),
      c(
        "a byte scan of the rendered request finds no span content past the preview bound",
        MARKERS.every((m) => !stream.includes(m)) && !OUTPUTS.some((o) => stream.includes(o)),
      ),
      c(
        "`summarize` is the stable tier with tools disabled and the span, with no context tier or notice",
        json(texts(tierOf(summary, "stable"))) === json(texts(tierOf(full, "stable"))) &&
          summary.record.tiers.context.chunks === 0 &&
          summary.record.tiers.volatile.chunks === 0 &&
          [full, fresh, meta].every((a) => a.record.tiers.volatile.chunks === 1) &&
          json(texts(tierOf(summary, "history"))) === json([OUTPUTS[0], OUTPUTS[1], MULTIBYTE]) &&
          json(summary.parts.allowedTools) === "[]",
      ),
      c(
        "a `summarize` span that covers no live item is refused `span_unknown`",
        !empty.ok && empty.error.code === "span_unknown",
      ),
      c(
        "the prefix rule holds over the `full` requests around the other views",
        after.record.need === "full" &&
          checkPrefixStability(await recorded(h), await h.r.events()).length === 0,
      ),
    ];
  }),

  scenario("notices.budget", async () => {
    const run = async (warning: "steps" | "cost" | "none") => {
      const held = { warning: null as BudgetWarning | null };
      const h = await harness(LAYOUTS.bounded, {
        notices: [budgetNotice("budget-1", () => held.warning)],
      });
      await step(h);
      if (warning !== "none") {
        const figures = warning === "steps" ? WARNING : COST_WARNING;
        await h.r.fixture([
          {
            kind: "budget.limit.warned",
            schema: {
              id: "heniochos/fixture/budget.limit.warned@1",
              digest: `sha256:${"0".repeat(64)}`,
            },
            payload: { dimension: figures.dimension },
          } as never,
        ]);
        const e = (await h.r.events()).at(-1) as EventEnvelope;
        held.warning = { event: ref(e) as never, ...figures };
      }
      const args = await inputs(h);
      const [a, b] = [await assemble(...args), await assemble(...args)];
      return a.ok && b.ok ? { a: a.value, b: b.value, seq: held.warning?.event.seq } : undefined;
    };
    const [one, two, cost, none] = [
      await run("steps"),
      await run("steps"),
      await run("cost"),
      await run("none"),
    ];
    if (!one || !two || !cost || !none) {
      return [c("assembles", false)];
    }
    const notice = texts(tierOf(one.a, "volatile"));
    const nonVolatile = (a: Assembled) =>
      texts([...tierOf(a, "stable"), ...tierOf(a, "context"), ...tierOf(a, "history")]).join("\n");
    const figure = new RegExp(
      `\\b(?:${ENVELOPE_FIGURES.join("|").replaceAll(".", "\\.")})\\b`,
      "u",
    );
    return [
      c(
        "the warning renders one remaining-budget notice in the volatile tier",
        json(notice) === json(["Budget: 3853 steps used, 964 steps remaining."]) &&
          tierOf(one.a, "volatile").every((x) => x.segment.source === "notice") &&
          json(one.a.record.notices) ===
            json([{ provider: "budget-1", key: `budget-steps-${one.seq ?? 0}` }]),
      ),
      c(
        "the same warning and figures render byte-identical notices across runs and renders",
        json(texts(tierOf(two.a, "volatile"))) === json(notice) &&
          json(texts(tierOf(one.b, "volatile"))) === json(notice),
      ),
      c(
        "a cost warning renders its exact decimals",
        json(texts(tierOf(cost.a, "volatile"))) ===
          json(["Budget: 0.0731 USD used, 0.0269 USD remaining."]),
      ),
      c(
        "with a warning present, no other tier carries a ceiling, reservation or cost figure",
        [one.a, cost.a].every(
          (a) =>
            !figure.test(nonVolatile(a)) &&
            !/budget|ceiling|reserv|cost|USD/iu.test(nonVolatile(a)),
        ),
      ),
      c(
        "with no warning, no notice is rendered",
        none.a.record.tiers.volatile.chunks === 0 && none.a.record.notices.length === 0,
      ),
    ];
  }),
];
