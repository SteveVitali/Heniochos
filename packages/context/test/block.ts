// The context kit's T76 cases (deliverable 3; AC4 and AC5): the code-rendered state block behind the
// real state port, its token budget with overflow moved to handles bound in the same record, the
// research-only carrier, INV-K2-1 and INV-K2-2. They run over the STATE-PRES-1 battery's runner and
// fixture (state-pres.ts), import the part only as `@heniochos/context`, and read no file but the
// committed schemas. Every value is synthetic.
import {
  type EventEnvelope,
  type JsonObject,
  canonicalize,
  check,
  kindTable,
  ok,
} from "@heniochos/contracts";
import { type KnobRegistration, knobParity } from "@heniochos/contracts/compose";
import type { ContextCompactionRecordedBody } from "@heniochos/contracts/harness";
import type { ArtifactRef } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  COMPACTION_CHAIN_KNOBS,
  type CompactionStrategy,
  STATE_BLOCK_KNOBS,
  STATE_INVARIANT_VIOLATED,
  checkCompactionBindings,
  checkStateInvariant,
  createStatePort,
  foldLineage,
  foldTaskState,
  readRequest,
  renderStateBlock,
  stateLines,
  summarizeOldest,
} from "@heniochos/context";
import { COUNTER } from "./fixtures/assembly.fixture.js";
import {
  BLOCK,
  type BatterySubject,
  EVICTION,
  assembler,
  blockPort,
  blockTrace,
  failures,
  firstCompaction,
  must,
  runBattery,
  seedLineage,
  traceOf,
} from "./state-pres.js";
import { committedSchema } from "./support.js";

type Body = ContextCompactionRecordedBody;
type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const dec = new TextDecoder();
const keyOf = (v: unknown): string => {
  const t = canonicalize(v ?? null);
  return t.ok ? t.value : "";
};
const before = (lineage: readonly EventEnvelope[], seq: number) =>
  lineage.filter((e) => e.seq < seq);
const appliedOf = (lineage: readonly EventEnvelope[]) =>
  lineage.filter(
    (e) => e.kind === "context.compaction.recorded" && (e.payload as Body).outcome === "applied",
  );
/** The port's record over the battery fixture's pre-compaction lineage, under `config`'s budgets. */
async function recordOver(
  config: JsonObject,
  knobs?: KnobRegistration,
  seed?: Awaited<ReturnType<typeof seedLineage>>,
) {
  const { t, lineage, state } = seed ?? (await seedLineage());
  const port = must(
    createStatePort(config, { content: (a) => t.h.r.store.content(a), counter: COUNTER }, knobs),
  );
  const view = foldLineage(lineage).transcript;
  const rec = must(await port.record({ lineage, view, overflowFrom: 2 }));
  const lines = must(await stateLines(state, t.h.r.store));
  return { t, lineage, state, rec, lines };
}
/** A third-party component: `summarize-oldest`'s trigger and target, its own eviction plan, and no block of its own. */
const thirdParty = (): CompactionStrategy => {
  const base = summarizeOldest("third-1");
  return {
    ...base,
    kind: "@fixture/context#compact.thirdParty",
    plan: (v, need) => {
      const p = base.plan(v, need);
      return p && { ...p, summarize: false };
    },
  };
};

/** The block knobs' effect tests (REQ-KRN-530): two values each, observed as the port's block and overflow. */
export const STATE_BLOCK_KNOB_EFFECTS: readonly {
  readonly knob: string;
  readonly values: readonly [JsonObject, JsonObject];
}[] = [
  {
    knob: "stateBlockBudgetTokens",
    values: [{ stateBlockBudgetTokens: 2_000 }, { stateBlockBudgetTokens: 60 }],
  },
  { knob: "taskBudgetTokens", values: [{ taskBudgetTokens: 800 }, { taskBudgetTokens: 5 }] },
  {
    knob: "principalBudgetTokens",
    values: [{ principalBudgetTokens: 1_000 }, { principalBudgetTokens: 5 }],
  },
  { knob: "maxPaths", values: [{ maxPaths: 100 }, { maxPaths: 1 }] },
  { knob: "maxListedHandles", values: [{ maxListedHandles: 50 }, { maxListedHandles: 1 }] },
];
const observeBlock = async (
  seed: Awaited<ReturnType<typeof seedLineage>>,
  config: JsonObject,
  knobs?: KnobRegistration,
) => {
  const { rec } = await recordOver(config, knobs, seed);
  return keyOf({ block: rec.block, overflow: rec.overflow });
};

export const BLOCK_CASES: readonly Scenario[] = [
  scenario("state.block-is-code-rendered-and-heads-history", async () => {
    const t = await blockTrace();
    const records = appliedOf(t.lineage);
    const shown = [];
    for (const e of records) {
      const body = e.payload as Body;
      const at = t.h.requests.find((r) => r.seq > e.seq) as EventEnvelope;
      const request = must(await readRequest(t.h.reader, at));
      const history = request.chunks.filter((x) => x.segment.tier === "history");
      const prior = before(t.lineage, e.seq);
      const state = foldTaskState(prior);
      const rendered = renderStateBlock(state, must(await stateLines(state, t.h.r.store)), {
        counter: COUNTER,
        overflowFrom: 2,
      });
      const ref = body.replacement.find((r) => r.kind === "state")?.ref;
      shown.push({
        head: history.slice(0, 2).map((x) => x.segment.source),
        blocks: history.filter((x) => dec.decode(x.bytes).startsWith("<task-state ")).length,
        isRecorded: history[1]?.segment.chunk === ref?.digest,
        isCodeRendered: dec.decode(history[1]?.bytes) === rendered.text,
        head1: dec.decode(history[1]?.bytes).split("\n")[0],
        digest: state.digest,
        epoch: body.epoch,
      });
    }
    const [first, second] = records;
    const view = foldLineage(t.lineage).transcript;
    const firstBlock = view.items.find(
      (i) => i.item.event.seq === first?.seq && i.compaction === "state",
    );
    return [
      c("the run applies at least two compactions", records.length >= 2 && second !== undefined),
      c(
        "after each, the history tier opens with the receipt and then exactly one state block, the one recorded",
        shown.every(
          (s) =>
            keyOf(s.head) === keyOf(["compaction", "compaction"]) && s.blocks === 1 && s.isRecorded,
        ),
      ),
      c(
        "the block is code-rendered from the fold of the lineage before the record, under its digest",
        shown.every(
          (s) =>
            s.isCodeRendered &&
            s.head1 === `<task-state v="1" source="ledger" digest="${s.digest}">`,
        ),
      ),
      c(
        "the next compaction covers the previous block, so the new one supersedes it",
        firstBlock?.covered === (second?.payload as Body | undefined)?.epoch,
      ),
    ];
  }),

  scenario("state.no-strategy-omits-the-block", async () => {
    const subject: BatterySubject = { id: "third-party", components: () => [thirdParty()] };
    const t = await traceOf({ ...BLOCK, subject });
    const body = firstCompaction(t.lineage).payload as Body;
    const carrier = COMPACTION_CHAIN_KNOBS.knobs.find((k) => k.name === "stateCarrier");
    const refused = await traceOf({
      subject: EVICTION,
      state: (h) => ({
        record: async (i, o) => {
          const r = await blockPort(h).record(i, o);
          const { manifestDigest, lines, overflow } = must(r);
          return ok({ manifestDigest, lines, overflow });
        },
      }),
    }).then(
      () => "applied",
      (e: unknown) => (e instanceof Error ? e.message : String(e)),
    );
    return [
      c(
        "a third-party component's compaction still carries the chain's block after the receipt",
        body.stateCarrier === "immediate" &&
          keyOf(body.replacement.map((r) => r.kind)) === keyOf(["receipt", "state"]),
      ),
      c(
        "a port or strategy that leaves the block out is refused, with the carrier on",
        refused === "state_block_missing",
      ),
      c(
        "the carrier is a research-only knob whose default is on",
        (carrier as { researchOnly?: boolean } | undefined)?.researchOnly === true &&
          carrier?.default === "immediate",
      ),
    ];
  }),

  scenario("state.overflow-moves-to-bound-handles", async () => {
    const { rec, lines } = await recordOver({ stateBlockBudgetTokens: 60, taskBudgetTokens: 5 });
    const listed = (rec.listings ?? []).flatMap((l) => l.text.split("\n"));
    const block = rec.block ?? "";
    const counted = (rec.listings ?? []).every((l) =>
      block.includes(` moved to hist:${l.handle.ordinal}; page it with read_handle`),
    );
    const cells = await runBattery({
      ...BLOCK,
      state: (h) => blockPort(h, { stateBlockBudgetTokens: 60 }),
      crashes: ["none"],
      repetitions: 1,
    });
    const t = await traceOf({
      ...BLOCK,
      state: (h) => blockPort(h, { stateBlockBudgetTokens: 60 }),
    });
    const body = firstCompaction(t.lineage).payload as Body;
    const spec = kindTable.find((k) => k.kind === "context.compaction.recorded");
    const text = canonicalize(body);
    return [
      c(
        "over its budget, lines move to listings, each named by one count line in the block",
        (rec.overflow.length ?? 0) > 1 &&
          counted &&
          keyOf(rec.overflow) === keyOf(rec.listings?.map((l) => l.handle)),
      ),
      c(
        "no line is lost: each is in the block or in its class's listing, and S1's head stays",
        lines.every((l) => block.split("\n").includes(l) || listed.includes(l)) &&
          block.split("\n")[1]?.startsWith("task: ") === true,
      ),
      c(
        "the record binds each listing after the span's handle, in the overflow's order",
        body.handles.length === 1 + (body.state?.overflow.length ?? 0) &&
          body.handles.slice(1).every((h, i) => keyOf(h.id) === keyOf(body.state?.overflow[i])) &&
          checkCompactionBindings(body).ok,
      ),
      c(
        "a real store admits the record, and STATE-PRES-1 passes with the overflow, the listings read back",
        check(committedSchema("heniochos/context/compaction-recorded@1"), body).ok &&
          text.ok &&
          new TextEncoder().encode(text.value).length <= (spec?.maxBodyBytes as number) &&
          cells.length === 2 &&
          failures(cells).length === 0,
      ),
    ];
  }),

  scenario("state.inv-k2-1-ends-the-run", async () => {
    const t = await blockTrace();
    const at = firstCompaction(t.lineage);
    const upTo = t.lineage.filter((e) => e.seq <= at.seq);
    const next = t.h.requests.find((r) => r.seq > at.seq) as EventEnvelope;
    const request = must(await readRequest(t.h.reader, next));
    const tampered = upTo.map((e) =>
      e.seq === at.seq
        ? {
            ...e,
            payload: {
              ...(e.payload as Body),
              state: { ...(e.payload as Body).state, manifestDigest: `sha256:${"0".repeat(64)}` },
            },
          }
        : e,
    );
    // T76a's option for the summariser's request: the same lineage rendered with no state block.
    const excluded = must(
      await assembler(t.h, { excludeStateBlock: true })(before(t.lineage, next.seq)),
    );
    const blockChunk = (x: { readonly bytes: Uint8Array }) =>
      dec.decode(x.bytes).startsWith("<task-state ");
    const stripped = { chunks: request.chunks.filter((x) => !blockChunk(x)) };
    return [
      c("it holds on the real run's next request", checkStateInvariant(upTo, request) === null),
      c(
        "a tampered manifest digest ends the run failed/invariant_violated, INV-K2-1",
        keyOf(checkStateInvariant(tampered, request)) === keyOf(STATE_INVARIANT_VIOLATED) &&
          STATE_INVARIANT_VIOLATED.invariant === "INV-K2-1",
      ),
      c(
        "a request without the block, such as one rendered with `excludeStateBlock`, ends it the same way",
        keyOf(checkStateInvariant(upTo, stripped)) === keyOf(STATE_INVARIANT_VIOLATED) &&
          keyOf(checkStateInvariant(upTo, excluded)) === keyOf(STATE_INVARIANT_VIOLATED) &&
          request.chunks.some(blockChunk) &&
          !excluded.chunks.some(blockChunk) &&
          excluded.chunks.length === request.chunks.length - 1,
      ),
      c(
        "the research arm, with the carrier off, checks the digest alone",
        checkStateInvariant(upTo, stripped, { stateCarrier: "off" }) === null &&
          checkStateInvariant(tampered, stripped, { stateCarrier: "off" }) !== null,
      ),
    ];
  }),

  scenario("state.inv-k2-2-binds-every-span", async () => {
    const t = await traceOf({ ...BLOCK, state: (h) => blockPort(h, { maxListedHandles: 1 }) });
    const records = appliedOf(t.lineage);
    const bodies = records.map((e) => e.payload as Body);
    const kept = records.every((e) => {
      const was = Object.keys(foldLineage(before(t.lineage, e.seq)).handles.bound);
      const is = Object.keys(foldLineage(t.lineage.filter((x) => x.seq <= e.seq)).handles.bound);
      return was.every((h) => is.includes(h));
    });
    const lists: boolean[] = [];
    for (const [n, e] of records.entries()) {
      const live = Object.keys(foldLineage(before(t.lineage, e.seq)).handles.bound);
      const body = bodies[n] as Body;
      const blockRef = body.replacement.find((r) => r.kind === "state")?.ref as ArtifactRef;
      const read = await t.h.r.store.content(blockRef);
      const listing = body.handles[1]?.content;
      const more = listing ? await t.h.r.store.content(listing as ArtifactRef) : null;
      const text = [read, more]
        .map((r) => (r?.state === "ok" ? dec.decode(r.bytes) : ""))
        .join("\n");
      lists.push(live.every((h) => text.includes(`handle: ${h} `)));
    }
    const first = bodies[0] as Body;
    // A port whose listings name handles one past the ones the chain binds.
    const shifted = await traceOf({
      ...BLOCK,
      state: (h) => ({
        record: async (i, o) =>
          blockPort(h, { maxListedHandles: 1 }).record(
            { ...i, overflowFrom: (i.overflowFrom ?? 1) + 1 },
            o,
          ),
      }),
    }).then(
      () => "applied",
      (e: unknown) => (e instanceof Error ? e.message : String(e)),
    );
    return [
      c(
        "every applied record binds its span to its first handle, a hist handle, and its overflow after it",
        bodies.length >= 2 && bodies.every((b) => checkCompactionBindings(b).ok),
      ),
      c(
        "a record whose span is unbound, or whose overflow handle is unbound, is refused",
        !checkCompactionBindings({ ...first, handles: [] }).ok &&
          !checkCompactionBindings({
            ...first,
            state: first.state && {
              ...first.state,
              overflow: [{ kind: "hist", ordinal: 99 } as never],
            },
          }).ok,
      ),
      c(
        "the chain refuses a port whose overflow names handles it does not bind",
        shifted === "state_overflow_unbound",
      ),
      c("no compaction unbinds a handle bound before it", kept),
      c("the block, with its S8 listing, names every live handle", lists.every(Boolean)),
    ];
  }),

  scenario("state.block-knobs-are-declared-and-effect-tested", async () => {
    const ignoring = (knob: string): KnobRegistration => ({
      ...STATE_BLOCK_KNOBS,
      readers: { ...STATE_BLOCK_KNOBS.readers, [knob]: () => undefined },
    });
    const seed = await seedLineage();
    const effects = [];
    for (const k of STATE_BLOCK_KNOB_EFFECTS) {
      const [a, b] = [await observeBlock(seed, k.values[0]), await observeBlock(seed, k.values[1])];
      const m = ignoring(k.knob);
      const [ma, mb] = [
        await observeBlock(seed, k.values[0], m),
        await observeBlock(seed, k.values[1], m),
      ];
      effects.push({ effective: a !== b, caught: ma === mb });
    }
    return [
      c(
        "every block knob is declared with a reader and an effect test the table runs",
        knobParity(STATE_BLOCK_KNOBS).length === 0 &&
          keyOf(STATE_BLOCK_KNOBS.knobs.map((k) => k.name).sort()) ===
            keyOf(STATE_BLOCK_KNOB_EFFECTS.map((k) => k.knob).sort()),
      ),
      c(
        "each knob's two values change the block or its overflow",
        effects.every((e) => e.effective),
      ),
      c(
        "and each effect test fails when the port ignores the knob",
        effects.every((e) => e.caught),
      ),
    ];
  }),
];
