// The context kit's T76a cases (deliverable 5; ADR-254): the summariser mode on T75's chain, its usage
// line and charging, and STATE-PRES-1's summariser-stub cells beyond T76's grid case. Each case holds
// T76a's acceptance criteria at the fixture layer by named checks, over support.ts's rig and the
// battery's driver, which plays the kernel's part: it reserves nothing, so the guard's reservation is
// the composition's (D-T75-3). It imports only the part's public entry, `contracts`, testkit and
// fixtures. Every value is synthetic.
import { type EventEnvelope, canonicalize, sumCounts } from "@heniochos/contracts";
import { combineIterations } from "@heniochos/contracts/model";
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import type { ArtifactRef } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  type Chunk,
  SUMMARY_TEMPLATE,
  printHandle,
  readRequest,
  templateRef,
  templateText,
  usageLines,
} from "@heniochos/context";
import { must, summarised, tok } from "./compaction.js";
import {
  costOf,
  onTemplate,
  recordAt,
  SUMMARY_STUBS,
  usageOf,
} from "./fixtures/summary.fixture.js";
import { BLOCK, SUMMARISING, assembler, failures, runBattery, traceOf } from "./state-pres.js";

type Body = ContextCompactionRecordedBody;
type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const dec = new TextDecoder();
const key = (v: unknown) => {
  const t = canonicalize(v ?? null);
  return t.ok ? t.value : "";
};
const text = (x: Chunk) => dec.decode(x.bytes);
const isBlock = (x: Chunk) => x.segment.tier === "history" && text(x).startsWith("<task-state");
const shape = (chunks: readonly Chunk[]) =>
  key(chunks.map((x) => [x.segment.tier, x.segment.source, x.segment.role, text(x)]));
const stubbed = (stub: keyof typeof SUMMARY_STUBS, trigger?: "overflow") =>
  traceOf(
    { ...BLOCK, subject: SUMMARISING, stubs: { [stub]: SUMMARY_STUBS[stub] as never } },
    trigger,
  );
const records = (lineage: readonly EventEnvelope[]) =>
  lineage.filter((e) => e.kind === "context.compaction.recorded");
/** The trace's summariser requests, in order, each read back from the ledger with its event. */
async function summaryRequests(t: Awaited<ReturnType<typeof stubbed>>) {
  const asked = t.lineage.filter(
    (e) =>
      e.kind === "model.call.requested" &&
      (e.payload as { purpose?: string }).purpose === "compaction",
  );
  return Promise.all(asked.map(async (e) => ({ e, read: must(await readRequest(t.h.reader, e)) })));
}
const OFF = "Summary: the tests were fixed.";

export const SUMMARISER_CASES: readonly Scenario[] = [
  scenario("summarise.the-request-holds-the-stable-tier-and-the-span", async () => {
    const t = await stubbed("faithful");
    const asked = await summaryRequests(t);
    const [first, second] = records(t.lineage);
    const at = asked[1];
    const covered = (second?.payload as Body | undefined)?.covered;
    // The second request re-rendered from its own lineage, with and without T76's exclusion option.
    const rerender = (excludeStateBlock: boolean) =>
      assembler(t.h, {
        request: {
          need: {
            view: "summarize",
            span: { from: covered?.from.event as never, through: covered?.through.event as never },
          },
          excludeStateBlock,
          summary: {
            template: templateRef(SUMMARY_TEMPLATE),
            text: templateText(SUMMARY_TEMPLATE),
          },
        },
      })(t.lineage.filter((e) => e.seq < (at?.e.seq ?? 0)));
    const [kept, mutant] = [must(await rerender(true)), must(await rerender(false))];
    const history = (r: { chunks: readonly Chunk[] }) =>
      r.chunks.filter((x) => x.segment.tier === "history");
    return [
      c(
        "each compaction's summariser request is recorded, read back with the summarize view and its tools disabled",
        asked.length === 2 &&
          asked.every(
            ({ read }) =>
              read.record.need === "summarize" &&
              key(read.allowedTools) === key([]) &&
              read.record.tiers.stable.chunks > 0,
          ),
      ),
      c(
        "it holds no context-tier chunk and no state block, the second's included, though its span covers the first's block",
        asked.every(
          ({ read }) => read.record.tiers.context.chunks === 0 && !read.chunks.some(isBlock),
        ) && history(mutant).some(isBlock),
      ),
      c(
        // By position (ADR-254): a seq range misses the second span's tail before the first's head.
        "its span is every covered item, the first's block aside, in the view's order",
        history(asked[0]?.read ?? kept).length - 1 === (first?.payload as Body).covered?.items &&
          history(asked[1]?.read ?? kept).length - 1 === (covered?.items ?? 0) - 1,
      ),
      c(
        "its history is the covered span, which for the second starts at the first's head, then the template",
        asked.every(({ read }) => {
          const last = history(read).at(-1);
          return (
            last?.segment.source === "framework" &&
            key(last.segment.ref) === key(templateRef(SUMMARY_TEMPLATE))
          );
        }) && history(asked[1]?.read ?? kept)[0]?.segment.source === "compaction",
      ),
      c(
        "re-rendered from its lineage with the exclusion option it is the recorded request; without it the block is in",
        shape(kept.chunks) === shape(at?.read.chunks ?? []) &&
          shape(mutant.chunks) !== shape(kept.chunks),
      ),
    ];
  }),

  scenario("summarise.the-output-cap-the-nudge-and-the-fallback", async () => {
    const capped = await summarised(onTemplate({ "Critical Context": tok(400, "long") }), {
      summaryMaxTokens: 60,
    });
    const nudged = await summarised([OFF, onTemplate({ Progress: "The tests were fixed." })]);
    const fallen = await summarised(OFF);
    const early = await summarised(OFF, {}, undefined, { nudges: false });
    const replies = (await nudged.r.events()).filter((e) => e.kind === "model.call.completed");
    const response = (e: EventEnvelope | undefined) =>
      (e?.payload as { response: ArtifactRef }).response;
    const head = capped.body?.replacement[0];
    const cappedText = dec.decode(capped.r.store.peek(head?.ref.digest ?? "") ?? new Uint8Array());
    return [
      c(
        "the request carries summaryMaxTokens as its output cap, and a reply over it is cut to it",
        capped.asked[0]?.maxOutputTokens === 60 &&
          capped.body?.summary?.tokens.value === 60 &&
          head?.kind === "summary" &&
          onTemplate({ "Critical Context": tok(400, "long") }).startsWith(cappedText),
      ),
      c(
        "an off-template reply gets one repair nudge: a second compaction call naming the reply and the missing headings",
        nudged.asked.length === 2 &&
          nudged.asked[1]?.attempt === 2 &&
          nudged.asked[1].purpose === "compaction" &&
          nudged.asked[1].assembly.summary.nudge?.reply.seq === replies.at(-2)?.seq &&
          (nudged.asked[1].assembly.summary.nudge?.text.includes("## Goal") ?? false),
      ),
      c(
        "an on-template reply to the nudge is applied as the summary, with two attempts",
        nudged.body?.applied[0]?.op === "summarize" &&
          nudged.body.summary?.attempts === 2 &&
          nudged.body.summary.fallback === undefined &&
          key(nudged.body.replacement[0]?.ref) === key(response(replies.at(-1))),
      ),
      c(
        "a second off-template reply falls back to eviction: its attempts and fallback recorded, an evict step, no summary item",
        fallen.asked.length === 2 &&
          fallen.body?.summary?.attempts === 2 &&
          fallen.body.summary.fallback === "evict" &&
          fallen.body.applied[0]?.op === "evict" &&
          key(fallen.body.model) === key({ role: "compaction" }) &&
          key(fallen.body.replacement.map((x) => x.kind)) === key(["receipt", "state"]),
      ),
      c(
        "a record of an off-template reply with its nudge unasked is refused",
        !early.finished.ok && early.finished.error.code === "summary_off_template",
      ),
    ];
  }),

  scenario("summarise.an-update-replaces-the-earlier-summary", async () => {
    const t = await stubbed("faithful");
    const [first, second] = records(t.lineage).map((e) => ({ e, body: e.payload as Body }));
    const read = async (ref: unknown) => {
      const r = await t.h.r.store.content(ref as ArtifactRef);
      return r.state === "ok" ? dec.decode(r.bytes) : "";
    };
    const [earlier, later] = await Promise.all(
      [first, second].map((x) => read(x?.body.replacement[0]?.ref)),
    );
    const next = t.h.requests.find((e) => e.seq > (second?.e.seq ?? Infinity));
    const request = next ? must(await readRequest(t.h.reader, next)) : null;
    const history = (request?.chunks ?? []).filter((x) => x.segment.tier === "history").map(text);
    const hist = second?.body.handles[0];
    const replay = must(await t.render(t.lineage.filter((e) => e.seq < (next?.seq ?? 0))));
    return [
      c(
        "both compactions apply a summary, each update's size in summary.tokens",
        [first, second].every(
          (x) => x?.body.applied[0]?.op === "summarize" && (x.body.summary?.tokens.value ?? 0) > 0,
        ),
      ),
      c(
        "the next main request holds one summary, the new one; the earlier is not rendered verbatim",
        history.filter((h) => h.startsWith("## Goal")).length === 1 &&
          history.includes(later ?? "") &&
          !history.some((h) => h.includes(earlier ?? "-")),
      ),
      c(
        "the earlier summary is inside the hist handle the second record binds and the request names",
        (await read(hist?.content)).includes(earlier ?? "-") &&
          history.some((h) => h.includes(printHandle(hist?.id ?? { kind: "hist", ordinal: 0 }))),
      ),
      c(
        "a replay renders the same request from the lineage alone, with no new summariser call",
        shape(replay.chunks) === shape(request?.chunks ?? []) &&
          (await summaryRequests(t)).length === 2,
      ),
    ];
  }),

  scenario("summarise.usage-is-its-own-line-and-charges-no-step", async () => {
    const iterations = [
      { identity: "it-1", inclusion: "excluded" as const, usage: recordAt(21) },
      { identity: "it-2", inclusion: "included" as const, usage: recordAt(22) },
    ];
    const resolved = [
      usageOf(21, "compaction", { input: "500", output: "100" }),
      usageOf(22, "compaction", { input: "50", output: "10" }),
    ];
    const compaction = usageOf(20, "compaction", { input: "3000", output: "400" }, iterations);
    const calls = [
      {
        usage: usageOf(10, "main", { input: "1000", output: "200" }),
        cost: costOf(10, "main", ["90", "88"]),
      },
      { usage: compaction, iterations: resolved, cost: costOf(20, "compaction", ["30", "31"]) },
      {
        usage: usageOf(30, "compaction", { input: "800", output: "100" }),
        cost: costOf(30, "compaction", ["12", "11"]),
      },
    ];
    const lines = must(usageLines(calls));
    const unproven = usageLines([
      { ...calls[2], cost: costOf(30, "compaction", ["0", "0"]) } as never,
    ]);
    const total = (r: (typeof resolved)[number]) => sumCounts([r.input.total, r.output.total]);
    const combined = combineIterations(
      sumCounts([compaction.input.total, compaction.output.total]),
      [
        { ...iterations[0], tokens: total(resolved[0] as never) },
        { ...iterations[1], tokens: total(resolved[1] as never) },
      ] as never,
    );
    const steps = async (r: { events(): Promise<EventEnvelope[]> }) =>
      (await r.events()).filter((e) => e.kind === "ledger.step.opened").length;
    const run = await summarised(onTemplate({ Progress: "The tests were fixed." }));
    const refused = await summarised(OFF, {}, undefined, { refused: true });
    const value = (v: unknown) => (v as { value?: unknown }).value;
    return [
      c(
        "compaction is its own line beside main's, purpose compaction, its two calls each one model call",
        key(Object.keys(lines).sort()) === key(["compaction", "main"]) &&
          value(lines.compaction?.charge.model_calls) === "2" &&
          value(lines.main?.charge.model_calls) === "1",
      ),
      c(
        "its tokens add the excluded iteration once and not the included one, as combineIterations does",
        value(combined) === "4000" &&
          value(lines.compaction?.tokens) === "4900" &&
          value(lines.main?.tokens) === "1200",
      ),
      c(
        "its cost is the calls' cost records, checked and summed by valuation, reported apart from estimated",
        key(value(lines.compaction?.cost?.reported)) ===
          key({ currency: "USD", amount: { coefficient: "42", scale: 2 } }) &&
          key(value(lines.compaction?.cost?.estimated)) ===
            key({ currency: "USD", amount: { coefficient: "42", scale: 2 } }) &&
          !unproven.ok &&
          unproven.error.code === "zero_spend_unproven",
      ),
      c(
        "a charge has no step member, and a summarising compaction opens no step",
        key(Object.keys(lines.compaction?.charge ?? {}).sort()) ===
          key(["input_tokens", "model_calls", "output_tokens", "total_tokens"]) &&
          (await steps(run.r)) === 0,
      ),
      c(
        "a refused reservation evicts: model { role }, an evict step, no summary member, no call, and the record is admitted",
        refused.asked.length === 0 &&
          key(refused.body?.model) === key({ role: "compaction" }) &&
          refused.body?.applied[0]?.op === "evict" &&
          refused.body.summary === undefined &&
          refused.r.written.includes("context.compaction.recorded"),
      ),
    ];
  }),

  scenario("summarise.the-stub-cells-apply-nudge-and-resume", async () => {
    const [faithful, empty, overflow] = await Promise.all([
      stubbed("faithful"),
      stubbed("empty"),
      stubbed("faithful", "overflow"),
    ]);
    const first = (t: typeof faithful) => records(t.lineage)[0]?.payload as Body | undefined;
    const asked = await summaryRequests(empty);
    const nudge = asked[1]?.read.chunks.filter((x) => x.segment.tier === "history").slice(-3) ?? [];
    const boundary = await runBattery({
      ...BLOCK,
      subject: SUMMARISING,
      stubs: { empty: SUMMARY_STUBS.empty as never },
      triggers: ["threshold"],
      crashes: ["before-nudge"],
    });
    return [
      c(
        "the faithful stub's cells apply a summary",
        first(faithful)?.applied[0]?.op === "summarize" &&
          first(faithful)?.summary?.fallback === undefined,
      ),
      c(
        "the empty stub's cells run the nudge, recorded with the reply it repairs, and the fallback",
        first(empty)?.summary?.fallback === "evict" &&
          first(empty)?.summary?.attempts === 2 &&
          key(nudge.map((x) => [x.segment.source, x.segment.role])) ===
            key([
              ["framework", "user"],
              ["model", "assistant"],
              ["framework", "user"],
            ]),
      ),
      c(
        "on the overflow trigger the summarising plan is model-free: no summariser call, model none",
        overflow.lineage.every(
          (e) => (e.payload as { purpose?: string }).purpose !== "compaction",
        ) && records(overflow.lineage).every((e) => (e.payload as Body).model === "none"),
      ),
      c(
        "a crash after the empty stub's first reply resumes with the nudge's call alone, to the uncrashed record (X)",
        boundary.length === 1 &&
          failures(boundary).length === 0 &&
          boundary.every(
            (x) => x.deterministic && x.checks.some((k) => k.id === "X" && k.outcome === "passed"),
          ),
      ),
    ];
  }),
];
