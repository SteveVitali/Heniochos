// The context kit's assembler cases, for T76's kit to run (T66 deliverable 5; the cases-module pattern of
// cases.ts). Each holds one of T66's acceptance criteria at the fixture layer by named checks, over the
// run harness in harness.ts. They import only the part's public entry, `contracts` and fixtures, so a
// kit can take them over as they are; the package suite runs them now (assembly.test.ts).
import { type EventEnvelope, canonicalize, check, kindTable } from "@heniochos/contracts";
import type { ToolDeclaration } from "@heniochos/contracts/model";
import type { ArtifactRef, EventDraft } from "@heniochos/contracts/run";
import { createFakeLedger, seededRandom } from "@heniochos/testkit";
import type { Scenario } from "@heniochos/testkit";
import {
  type Assembled,
  CONTEXT_KNOBS,
  type Chunk,
  type NoticeProvider,
  type RecordedRequest,
  assemble,
  checkPrefixStability,
  editDrafts,
  lastRequest,
  readRequest,
  requestParts,
  toolSetChange,
} from "@heniochos/context";
import {
  CHANGED,
  DECLARATIONS,
  LAYOUTS,
  MORE_SKILLS,
  STABLE,
} from "./fixtures/assembly.fixture.js";
import {
  type Harness,
  harness,
  inputs,
  next,
  record,
  recordSurface,
  recorded,
  step,
  textOf,
  toolResult,
} from "./harness.js";
import { RUN, SCOPE, committedSchema, fx } from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({ id, run });
const c = (name: string, holds: boolean): Check => ({ name, holds });
const json = (v: unknown) => {
  const t = canonicalize(v);
  return t.ok ? t.value : "";
};
const tierOf = (
  a: Pick<Assembled, "chunks" | "record">,
  tier: "stable" | "context" | "history" | "volatile",
) =>
  a.chunks.slice(
    a.record.tiers[tier].first,
    a.record.tiers[tier].first + a.record.tiers[tier].chunks,
  );
const texts = (cs: readonly Chunk[]) => cs.map((x) => textOf(x.bytes));
const digests = (cs: readonly Chunk[]) => cs.map((x) => x.segment.chunk).join();
const names = (cs: readonly Chunk[]) =>
  cs
    .filter((x) => x.segment.role === "tools")
    .map((x) => (JSON.parse(textOf(x.bytes)) as ToolDeclaration).surfaceName);
const ITEMS: NoticeProvider = {
  id: "notice-1",
  render: (view) => ({ key: "items", text: `History items so far: ${view.items.length}` }),
};
/** A compaction overlay covering every live history item but the last, opening the next epoch. */
async function compact(h: Harness): Promise<void> {
  const view = (await h.r.fold()).transcript;
  const covered = view.items
    .filter((i) => i.covered === undefined)
    .slice(0, -1)
    .map((i) => i.item);
  await h.r.fixture([
    fx.compaction(view.epoch + 1, covered, await h.r.text("Summary of the work so far."), []),
  ]);
}

export const ASSEMBLY_CASES: readonly Scenario[] = [
  scenario("assembly.stable-tier", async () => {
    const [a, b] = [await harness(LAYOUTS.bounded), await harness(LAYOUTS.bounded)];
    const a1 = await step(a);
    await toolResult(a, 1, "tests pass");
    const a2 = await step(a);
    const b1 = await step(b);
    const stable = tierOf(a1, "stable");
    const system = stable.filter((x) => x.segment.role === "system");
    return [
      c(
        "two runs of one plan render byte-identical stable tiers with equal plain digests",
        json(texts(stable)) === json(texts(tierOf(b1, "stable"))) &&
          digests(stable) === digests(tierOf(b1, "stable")) &&
          stable.every((x) => x.segment.chunk.startsWith("sha256:")),
      ),
      c(
        "tool declarations come first, in the surface's canonical order",
        json(names(stable)) === json(DECLARATIONS.map((d) => d.surfaceName)) &&
          stable.slice(0, DECLARATIONS.length).every((x) => x.segment.role === "tools"),
      ),
      c(
        "framework text follows the author text",
        system.map((x) => x.segment.source).join() === "plan,framework" &&
          JSON.parse(textOf(system[0]?.bytes ?? new Uint8Array())) === STABLE.system &&
          a1.parts.system[0]?.text === STABLE.system,
      ),
      c(
        "every stable segment is structural, from the plan or the framework",
        stable.every(
          (x) =>
            x.segment.class === "structural" && ["plan", "framework"].includes(x.segment.source),
        ),
      ),
      c(
        "no later step changes a stable-tier byte",
        json(texts(tierOf(a2, "stable"))) === json(texts(stable)),
      ),
    ];
  }),

  scenario("assembly.context-tier", async () => {
    const h = await harness(LAYOUTS.bounded);
    const a1 = await step(h);
    const ctx = tierOf(a1, "context");
    const [root, nested, skills, host] = texts(ctx);
    const flat = await step(await harness(LAYOUTS.append));
    const unknown = await step(await harness(LAYOUTS.unknown));
    await toolResult(h, 1, "a long tool output");
    await step(h);
    await compact(h);
    const a3 = await step(h);
    h.context = { ...h.context, skills: MORE_SKILLS };
    const a4 = await step(h);
    const nextRun = await harness(LAYOUTS.bounded);
    nextRun.context = { ...nextRun.context, skills: MORE_SKILLS };
    const n1 = await step(nextRun);
    return [
      c(
        "rendered at run start as content chunks with keyed digests",
        ctx.length === 4 &&
          ctx.every(
            (x) => x.segment.class === "content" && x.segment.chunk.startsWith("hmac-sha256:"),
          ),
      ),
      c(
        "holds the instruction set, a skills index and the host snapshot",
        ctx.map((x) => x.segment.source).join() ===
          "instructions,instructions,instructions,runtime" &&
          skills?.startsWith("Skills (metadata only") === true &&
          host?.startsWith("Host:") === true,
      ),
      c(
        "instruction files in K5's order, each tagged with path, scope and digest; the excluded file is absent",
        root?.startsWith(
          `<instructions path="AGENTS.md" scope="." actions="read,write" digest="sha256:${"1".repeat(64)}"`,
        ) === true &&
          nested?.startsWith('<instructions path="src/AGENTS.md" scope="src"') === true &&
          !texts(ctx).some((t) => t.includes("docs/AGENTS.md")),
      ),
      c(
        "the skills index holds metadata only, and only valid skills",
        skills ===
          "Skills (metadata only; a skill loads on demand):\n- lint (repo/lint): Run the repository's linter and report findings.",
      ),
      c(
        "placement follows K2's default: a second system block where blocks cache hierarchically, else a leading user message",
        a1.parts.system.length === 2 + 4 &&
          ctx.every((x) => x.segment.role === "system") &&
          tierOf(flat, "context").every((x) => x.segment.role === "user") &&
          flat.parts.messages[0]?.content.length === 4 &&
          tierOf(unknown, "context").every((x) => x.segment.role === "user"),
      ),
      c(
        "a compaction leaves the instruction files untouched",
        a3.record.epoch === 1 && digests(tierOf(a3, "context")) === digests(ctx),
      ),
      c(
        "a skills-index change mid-run shows only in the next run",
        digests(tierOf(a4, "context")) === digests(ctx) &&
          a4.record.prefixReuse?.renderMismatch === true &&
          !texts(a4.chunks).some((t) => t.includes("release-notes")) &&
          texts(tierOf(n1, "context")).some((t) =>
            t.includes("- release-notes (repo/release-notes)"),
          ),
      ),
    ];
  }),

  scenario("assembly.volatile-notices", async () => {
    const h = await harness(LAYOUTS.bounded, { notices: [ITEMS], stepTime: true });
    const args = await inputs(h);
    const [first, again] = [await assemble(...args), await assemble(...args)];
    if (!first.ok || !again.ok) {
      return [c("assembles", false)];
    }
    const a1 = first.value;
    await record(h, a1);
    const a2 = await step(h);
    const [read] = await recorded(h);
    const events = await h.r.events();
    const at = args[2].step.at;
    return [
      c(
        "notices come only after the last history chunk, as one trailing user message",
        a1.chunks.every(
          (x, i) => (x.segment.tier === "volatile") === i >= a1.record.boundaries.history,
        ) && a1.parts.messages.at(-1)?.content.length === 2,
      ),
      c(
        "a notice never enters history: no event carries it, and the next request's history does not hold it",
        !events.some((e) => e.kind.startsWith("context.")) &&
          !texts(tierOf(a2, "history")).some((t) => t.startsWith("History items so far")),
      ),
      c(
        "the same ledger state and recorded inputs give the same notice bytes",
        json(texts(tierOf(a1, "volatile"))) === json(texts(tierOf(again.value, "volatile"))),
      ),
      c(
        "each notice is in the request-body chunk list",
        json(texts(tierOf(read as RecordedRequest, "volatile"))) ===
          json(texts(tierOf(a1, "volatile"))),
      ),
      c(
        "the step-time notice holds the step's recorded time, and the record names each notice",
        texts(tierOf(a1, "volatile"))[1] === `Step time: ${at}` &&
          json(a1.record.notices) ===
            json([
              { provider: "notice-1", key: "items" },
              { provider: "assembler-1", key: "step-time" },
            ]),
      ),
    ];
  }),

  scenario("context.step-time", async () => {
    const off = await step(await harness(LAYOUTS.bounded));
    const on = await step(await harness(LAYOUTS.bounded, { stepTime: true }));
    const knob = CONTEXT_KNOBS.knobs[0];
    const stamp = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/u;
    return [
      c(
        "the knob is declared, default off, with this effect test",
        knob?.name === "stepTime" &&
          knob.default === false &&
          knob.effectTest === "context.step-time",
      ),
      c(
        "off, no tier holds a time",
        off.record.tiers.volatile.chunks === 0 && !texts(off.chunks).some((t) => stamp.test(t)),
      ),
      c(
        "on, the step's recorded time is the one notice",
        on.record.tiers.volatile.chunks === 1 && stamp.test(texts(tierOf(on, "volatile"))[0] ?? ""),
      ),
    ];
  }),

  scenario("assembly.segments-and-rebuild", async () => {
    const h = await harness(LAYOUTS.bounded, { notices: [ITEMS] });
    const built: Assembled[] = [await step(h)];
    await toolResult(h, 1, "tool output");
    await h.r.fixture([
      {
        kind: "context.message.appended",
        schema: { id: "heniochos/context/message-appended@1", digest: "sha256:0" },
        payload: {
          purpose: "deployment_facts",
          role: "user",
          ref: await h.r.text("A deployment fact."),
          source: {},
        },
      } as EventDraft,
    ]);
    built.push(await step(h));
    await compact(h);
    built.push(await step(h));
    const segments = built.flatMap((a) => a.chunks.map((x) => x.segment));
    const sources = new Set(segments.map((s) => s.source));
    const rebuilt = [];
    for (const [i, e] of h.requests.entries()) {
      const r = await readRequest(h.reader, e);
      const parts = r.ok ? requestParts(r.value.chunks, r.value.allowedTools) : r;
      rebuilt.push(
        parts.ok &&
          json(parts.value) === json(built[i]?.parts) &&
          r.ok &&
          json(r.value.record) === json(built[i]?.record),
      );
    }
    const corrupt = await (async () => {
      const r = await readRequest(h.reader, h.requests[0] as EventEnvelope);
      if (r.ok) {
        h.r.store.set(
          {
            digest: r.value.chunks[r.value.record.boundaries.stable]?.segment.chunk,
          } as ArtifactRef,
          "corrupt",
        );
      }
      return readRequest(h.reader, h.requests[0] as EventEnvelope);
    })();
    return [
      c(
        "every segment carries the seven fields and validates against its committed schema",
        segments.every((s) => check(committedSchema("heniochos/assembly-segment@1"), s).ok),
      ),
      c(
        "every record validates against its committed schema",
        built.every((a) => check(committedSchema("heniochos/assembly-record@1"), a.record).ok),
      ),
      c(
        "over every source, only plan and framework segments are structural",
        [
          "plan",
          "framework",
          "instructions",
          "runtime",
          "principal",
          "model",
          "tool",
          "context",
          "compaction",
          "notice",
        ].every((s) => sources.has(s as never)) &&
          segments.every(
            (s) => (s.class === "structural") === (s.source === "plan" || s.source === "framework"),
          ),
      ),
      c(
        "the record rides on model.call.requested, revision 2, by its stored assembly",
        h.requests.every(
          (e) =>
            e.schema.id === "heniochos/model/call-requested@2" &&
            check(committedSchema(e.schema.id), e.payload).ok,
        ) &&
          kindTable.find((k) => k.kind === "model.call.requested")?.versions.toString() === "1,2",
      ),
      c(
        "each request of the run rebuilds byte for byte from the ledger alone",
        rebuilt.length === 3 && rebuilt.every(Boolean),
      ),
      c(
        "a chunk that does not read back refuses the rebuild",
        !corrupt.ok && corrupt.error.code === "request_unreadable",
      ),
    ];
  }),

  scenario("assembly.boundaries", async () => {
    const h = await harness(LAYOUTS.bounded);
    const a1 = await step(h);
    for (let e = 1; e <= 20; e += 1) {
      await toolResult(h, e, `result ${e}`);
    }
    const a2 = await step(h);
    await toolResult(h, 21, "one more");
    const a3 = await step(h);
    const flat = await harness(LAYOUTS.append);
    await step(flat);
    for (let e = 1; e <= 20; e += 1) {
      await toolResult(flat, e, `result ${e}`);
    }
    const f2 = await step(flat);
    const all = await recorded(h);
    const { tiers, boundaries } = a2.record;
    const misplaced = {
      ...(all[1] as RecordedRequest),
      record: { ...a2.record, boundaries: { ...boundaries, history: boundaries.history - 1 } },
    };
    return [
      c(
        "the record exposes the three tier-end boundaries",
        boundaries.stable === tiers.stable.chunks &&
          boundaries.context === boundaries.stable + tiers.context.chunks &&
          boundaries.history === boundaries.context + tiers.history.chunks &&
          tiers.volatile.first === boundaries.history,
      ),
      c(
        "more than 19 positions appended since the last request place the lookback guard at its history end",
        boundaries.lookbackGuard === a1.record.boundaries.history,
      ),
      c(
        "fewer place none, and a dialect without a bounded lookback never does",
        a3.record.boundaries.lookbackGuard === undefined &&
          f2.record.boundaries.lookbackGuard === undefined,
      ),
      c(
        "nothing but volatile notices follows the last boundary",
        checkPrefixStability(all, await h.r.events()).length === 0,
      ),
      c(
        "a request with history after its last boundary is found",
        checkPrefixStability([misplaced], await h.r.events()).some(
          (f) => f.code === "content_after_boundary",
        ),
      ),
    ];
  }),

  scenario("assembly.prefix-stability", async () => {
    const random = seededRandom(66);
    const h = await harness(LAYOUTS.bounded);
    let effect = 0;
    for (let n = 0; n < 12; n += 1) {
      for (let k = Math.floor(random.next() * 4); k > 0; k -= 1) {
        await toolResult(
          h,
          (effect += 1),
          `output ${effect} `.repeat(1 + Math.floor(random.next() * 50)),
        );
      }
      const roll = random.next();
      if (n > 0 && roll < 0.2) {
        await compact(h);
      } else if (n > 0 && roll < 0.35) {
        const view = (await h.r.fold()).transcript;
        const binding = {
          schema: { id: "heniochos/fixture/instructions@1", digest: `sha256:${"0".repeat(64)}` },
          digest: `sha256:${"2".repeat(64)}`,
        };
        const edit = editDrafts(view, [
          {
            op: "refresh_prefix",
            tiers: ["context"],
            binding,
            reason: "instruction_change",
          } as never,
        ]);
        if (edit.ok) {
          await h.r.append(edit.value);
        }
      }
      await step(h);
    }
    const events = await h.r.events();
    const run = await recorded(h);
    const epochs = new Set(run.map((r) => r.record.epoch));
    const opened = new Set(events.filter((e) => e.kind.startsWith("context.")).map((e) => e.kind));
    const sameEpoch = run.findIndex((r, i) => i > 0 && r.record.epoch === run[i - 1]?.record.epoch);
    const injected = run.map((r, i): RecordedRequest =>
      i === sameEpoch
        ? {
            ...r,
            chunks: r.chunks.map((x, j) =>
              j === r.record.boundaries.stable
                ? { ...x, segment: { ...x.segment, chunk: `hmac-sha256:${"9".repeat(64)}` } }
                : x,
            ),
          }
        : r,
    );
    const unrecorded = await (async () => {
      const args = await inputs(h);
      const prior = args[2].prior as RecordedRequest;
      const shifted = {
        ...prior,
        chunks: prior.chunks.map((x, j) =>
          j === prior.record.boundaries.context
            ? { ...x, segment: { ...x.segment, chunk: `hmac-sha256:${"8".repeat(64)}` } }
            : x,
        ),
      };
      return assemble(args[0], args[1], { ...args[2], prior: shifted as RecordedRequest });
    })();
    const view = (await h.r.fold()).transcript;
    const target = view.items.find((i) => i.source !== "principal" && i.covered === undefined);
    const replaced = target
      ? editDrafts(view, [
          {
            op: "replace",
            item: target.item,
            replacement: await h.r.text("[redacted by the principal]"),
            reason: "redaction",
          } as never,
        ])
      : undefined;
    if (replaced?.ok) {
      await h.r.append(replaced.value);
    }
    const after = await step(h);
    const big = await harness(LAYOUTS.bounded);
    await step(big);
    await toolResult(big, 1, "x".repeat(5_000));
    const sent = tierOf(await step(big), "history").filter((x) => x.segment.source === "tool");
    const bigRun = await recorded(big);
    const recapped = bigRun.map((r, i): RecordedRequest =>
      i === 1
        ? {
            ...r,
            chunks: r.chunks.map((x) =>
              x.segment.source === "tool" ? { ...x, bytes: x.bytes.slice(0, 1_000) } : x,
            ),
          }
        : r,
    );
    return [
      c(
        "over a seeded run, each epoch's non-volatile chunk list is a prefix of the next, and each new epoch is recorded",
        checkPrefixStability(run, events).length === 0 && epochs.size > 2 && opened.size === 2,
      ),
      c(
        "an earlier byte changed with no compaction or edit record fails the conformance test",
        sameEpoch > 0 &&
          checkPrefixStability(injected, events).some(
            (f) => f.code === "prefix_changed_without_record",
          ),
      ),
      c(
        "a new epoch that no recorded compaction or edit opens fails it too",
        checkPrefixStability(
          run.map((r, i) =>
            i === sameEpoch ? { ...r, record: { ...r.record, epoch: r.record.epoch + 1 } } : r,
          ),
          events,
        ).some((f) => f.code === "epoch_unrecorded"),
      ),
      c(
        "the assembler refuses such a request itself",
        !unrecorded.ok && unrecorded.error.code === "prefix_unstable",
      ),
      c(
        "the same change with a recorded edit opens a new epoch, and the check holds",
        after.record.epoch === view.epoch + 1 &&
          checkPrefixStability(await recorded(h), await h.r.events()).length === 0,
      ),
      c(
        "a tool result renders as its persisted blob, so its cap is the one applied before persistence",
        sent.length === 1 &&
          sent[0]?.bytes.length === 5_000 &&
          checkPrefixStability(bigRun, await big.r.events()).length === 0 &&
          checkPrefixStability(recapped, await big.r.events()).some(
            (f) => f.code === "tool_result_recapped",
          ),
      ),
    ];
  }),

  scenario("assembly.tool-set-change", async () => {
    const h = await harness(LAYOUTS.append);
    const a1 = await step(h);
    const s2 = await recordSurface(h, CHANGED);
    const nothing = toolSetChange((await h.r.fold()).transcript, s2, LAYOUTS.append);
    const a2 = await step(h);
    const a3 = await step(h);
    const appended = tierOf(a2, "history").filter((x) => x.segment.role === "tools");
    const b = await harness(LAYOUTS.bounded);
    await step(b);
    const t2 = await recordSurface(b, CHANGED);
    const refused = await next(b);
    const edit = toolSetChange((await b.r.fold()).transcript, t2, LAYOUTS.bounded);
    await b.r.append(edit.ok ? edit.value : []);
    const b2 = await step(b);
    return [
      c(
        "append-only: nothing more is recorded than the surface itself",
        nothing.ok && nothing.value.length === 0,
      ),
      c(
        "the stable tier is unchanged",
        digests(tierOf(a2, "stable")) === digests(tierOf(a1, "stable")),
      ),
      c(
        "the addition is appended after the earlier history, and keeps its position",
        names(appended).join() === "web__fetch" &&
          a2.chunks.indexOf(appended[0] as Chunk) >= a1.record.boundaries.history &&
          digests(a3.chunks.slice(0, a2.record.boundaries.history)) ===
            digests(a2.chunks.slice(0, a2.record.boundaries.history)),
      ),
      c(
        "the removal is an allowed-tools restriction with the declarations kept",
        a2.parts.tools.map((t) => t.surfaceName).join() === "fs__read,shell,web__fetch" &&
          a2.parts.allowedTools?.join() === "fs__read,web__fetch",
      ),
      c(
        "the run stays in one epoch and the check holds",
        a2.record.epoch === 0 &&
          checkPrefixStability(await recorded(h), await h.r.events()).length === 0,
      ),
      c(
        "without append support the change is refused until it is recorded",
        !refused.ok && refused.error.code === "tool_change_unrecorded",
      ),
      c(
        "and is then a `refresh_prefix` edit that opens a new epoch and re-renders the stable tier",
        edit.ok &&
          edit.value.length === 1 &&
          json((edit.value[0]?.payload as { edit: unknown }).edit) ===
            json({
              op: "refresh_prefix",
              tiers: ["stable"],
              binding: { schema: t2.schema, digest: t2.surface },
              reason: "tool_set_change",
            }) &&
          b2.record.epoch === 1 &&
          names(tierOf(b2, "stable")).join() === "fs__read,web__fetch" &&
          b2.parts.allowedTools === undefined &&
          checkPrefixStability(await recorded(b), await b.r.events()).length === 0,
      ),
    ];
  }),

  scenario("assembly.resume", async () => {
    const h = await harness(LAYOUTS.bounded);
    await step(h);
    await toolResult(h, 1, "partial output");
    const a2 = await step(h);
    // A fresh process: the prior comes from the ledger alone.
    const resumed = await step(h);
    h.stable = { ...STABLE, system: "A system prompt the changed code renders." };
    const rerendered = await step(h);
    const prefix = (a: Assembled) => digests(a.chunks.slice(0, a.record.boundaries.context));
    const fork = createFakeLedger({ scope: SCOPE });
    await fork.sink(RUN).append([
      {
        ...fx.created({ digest: "x" } as never),
        payload: { specVersion: "heniochos/ledger@1", forkOf: { run: RUN, seq: 1 } },
      } as EventDraft,
    ]);
    const forked = await lastRequest(
      { events: (run, o) => fork.events(run, o), content: (r) => h.r.store.content(r) },
      RUN,
    );
    return [
      c(
        "a resumed run reuses the recorded stable and context chunks by reference",
        prefix(resumed) === prefix(a2) &&
          json(resumed.record.prefixReuse) ===
            json({
              from: { run: RUN, seq: h.requests[1]?.seq, hash: h.requests[1]?.hash },
              chunks: a2.record.boundaries.context,
              renderMismatch: false,
            }),
      ),
      c(
        "a forced re-render that disagrees records the mismatch, and the request carries the recorded bytes",
        rerendered.record.prefixReuse?.renderMismatch === true &&
          prefix(rerendered) === prefix(a2) &&
          !texts(rerendered.chunks).some((t) => t.includes("changed code")),
      ),
      c(
        "no fork path is built: a fork's reuse is refused typed",
        !forked.ok && forked.error.code === "feature_unavailable",
      ),
    ];
  }),
];
