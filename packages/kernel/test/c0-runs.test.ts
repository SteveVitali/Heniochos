import "./no-network.js";
// T79's run methods and frames (spec §9.6 REQ-DX-202, -203, -208, -216, REQ-POS-309): `runs/start` by
// digest, tag and inline over content-addressed definitions (AC1), the closed frame set with nothing
// published before its commit and INJ-01r's slow subscriber (AC2, AC8), and every C0 method served
// with the protocol-only subset over one recorded transcript (AC6). The real kernel over the suite's
// test ledger; every other part a stand-in (c0-support.ts).
import { readFileSync } from "node:fs";
import { type Digest, type EventEnvelope, digest } from "@heniochos/contracts";
import {
  ENGINE_METHODS,
  type EngineBinding,
  type EngineFrame,
  type EngineRequest,
  type EngineTranscript,
  FRAME_TYPES,
  replayTranscript,
} from "@heniochos/contracts/engine";
import { describe, expect, it } from "vitest";
import { c0Methods } from "../src/index.js";
import { type World, c0World, gate, nextTurn, ref, until, viewOf } from "./c0-support.js";
import { RUN_ID, SCOPE } from "./support.js";

const DOC = { kind: "agent-definition", apiVersion: "heniochos/v1", name: "coder" } as const;
const docDigest = (d: object) => (digest(d) as { value: Digest }).value;
async function recordsOf(w: World, run = w.started[0]) {
  const out: EventEnvelope[] = [];
  for await (const e of w.r.ledger.reader.events(run as never)) {
    out.push(e);
  }
  return out;
}
const started = (res: Awaited<ReturnType<World["call"]>>) =>
  res.result?.receipt?.result as {
    run: { run: string };
    header: { seq: number };
    definition: Digest;
  };

describe("runs/start and definitions (AC1; REQ-DX-203, REQ-DX-216)", () => {
  it("starts a run by digest, by tag and inline (stored first), each recording the digest it used", async () => {
    const w = await c0World();
    const stored = await w.definitions.put(DOC);
    const d = docDigest(DOC);
    expect(stored.ok && stored.value.digest).toBe(d);
    expect((await w.definitions.tag("coding", d, null)).ok).toBe(true);
    const inline = { ...DOC, name: "inline-coder" };
    const answers = [
      await w.call("runs/start", { operationId: "op-d", definition: { digest: d } }),
      await w.call("runs/start", { operationId: "op-t", definition: { tag: "coding" } }),
      await w.call("runs/start", { operationId: "op-i", definition: { inline } }),
    ];
    expect(answers.map((a) => a.result?.class)).toEqual(["success", "success", "success"]);
    expect(answers.map((a) => started(a).definition)).toEqual([d, d, docDigest(inline)]);
    expect((await w.definitions.get(docDigest(inline)))?.document).toEqual(inline);
    for (const [i, a] of answers.entries()) {
      const records = await recordsOf(w, w.started[i]);
      const bound = records.find((e) => e.kind === "compose.plan.bound")?.payload as {
        binding: { definitionDigest: string };
      };
      expect(bound.binding.definitionDigest).toBe(started(a).definition);
      // The header cursor is the header group's last record.
      const end = records.find((e) => e.kind === "ledger.run.started") as EventEnvelope;
      expect(started(a).header).toEqual({ run: w.started[i], seq: end.seq });
    }
  });
  it("answers only after the header group commits, with the header cursor (a commit-delay fake)", async () => {
    const w = await c0World();
    const held = gate();
    const createRun = w.r.ledger.createRun.bind(w.r.ledger);
    w.r.ledger.createRun = async (...args) => (await held.opened, createRun(...args));
    let answered = false;
    const pending = w
      .call("runs/start", { operationId: "op-1", definition: { inline: DOC } })
      .then((x) => ((answered = true), x));
    await until(() => w.trail.some((t) => t.startsWith("launch:")));
    for (let i = 0; i < 20; i += 1) {
      await nextTurn();
    }
    expect(answered).toBe(false);
    expect(await recordsOf(w)).toEqual([]);
    held.open();
    const a = await pending;
    const records = await recordsOf(w);
    expect(records.map((e) => e.kind).slice(0, 2)).toEqual([
      "ledger.run.created",
      "compose.plan.bound",
    ]);
    expect(started(a).header.seq).toBe(records.find((e) => e.kind === "ledger.run.started")?.seq);
  });
  it("never changes a stored definition's bytes, moves a name only by compare-and-set, and refuses an unknown one", async () => {
    const w = await c0World();
    const mutable: Record<string, unknown> = { ...DOC };
    const first = await w.definitions.put(mutable);
    mutable.name = "changed";
    const d = docDigest(DOC);
    expect((await w.definitions.get(d))?.document).toEqual(DOC);
    expect(() => {
      ((first.ok && first.value.document) as Record<string, unknown>).name = "x";
    }).toThrow();
    const other = await w.definitions.put({ ...DOC, name: "other" });
    const o = (other.ok && other.value.digest) as Digest;
    expect((await w.definitions.tag("coding", d, null)).ok).toBe(true);
    const stale = await w.definitions.tag("coding", o, null);
    expect(!stale.ok && stale.error.code).toBe("conflict");
    expect((await w.definitions.tag("coding", o, d)).ok).toBe(true);
    expect(await w.definitions.pointer("coding")).toBe(o);
    const unknown = await w.call("runs/start", {
      operationId: "op-u",
      definition: { tag: "nope" },
    });
    expect(unknown.result).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "not_found" },
    });
    expect(w.trail.some((t) => t.startsWith("launch:"))).toBe(false);
  });
});

describe("the other run methods (REQ-DX-202)", () => {
  it("answers outcome-unknown for a run whose header records another digest, and unavailable when no header commits", async () => {
    const w = await c0World({ misbind: true });
    const d = docDigest(DOC);
    await w.definitions.put(DOC);
    const other = await w.call("runs/start", { operationId: "op-1", definition: { digest: d } });
    expect(other.result).toMatchObject({ class: "outcome-unknown" });
    w.r.ledger.createRun = () => Promise.reject(new Error("the store is down"));
    const down = await w.call("runs/start", { operationId: "op-2", definition: { digest: d } });
    expect(down.result).toMatchObject({
      class: "unavailable",
      refusal: { code: "ledger_unavailable" },
    });
  });
  it("lists, refuses close (no C0 run is keep-open), refuses a cancel of an ended run, and refuses a run it does not drive", async () => {
    const w = await c0World();
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    await until(async () => (await recordsOf(w)).some((e) => e.kind === "ledger.run.completed"));
    const run = w.started[0];
    expect((await w.call("runs/list", {})).result).toEqual({ runs: [run] });
    expect((await w.call("runs/list", { after: 1 })).result).toEqual({ runs: [] });
    const close = await w.call("runs/close", { operationId: "op-c", run });
    expect(close.result).toMatchObject({ refusal: { code: "not_keep_open" } });
    // The ended run's handle is dropped, so the engine drives it no more.
    const send = await w.call("runs/send", { operationId: "op-s", run, input: TEXT });
    expect(send.result).toMatchObject({ refusal: { code: "run_not_driven" } });
    w.host.hold({
      run,
      exit: new Promise(() => undefined),
      cancel: () => Promise.resolve(),
    } as never);
    const cancel = await w.call("runs/cancel", { operationId: "op-x", run, reason: "stop" });
    expect(cancel.result).toMatchObject({ refusal: { code: "closed" } });
  });
  it("watches a run from its head, and sends the host's heartbeat", async () => {
    const w = await c0World({ hold: true });
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    const head = (await recordsOf(w)).length;
    const s = await w.call("runs/watch", {});
    const id = (s.result as { subscription: string }).subscription;
    const reading = w.framesOf(id, isEnd);
    await nextTurn();
    w.streams.heartbeat();
    w.release();
    const frames = await reading;
    expect(frames.map((f) => f.type)).toContain("heartbeat");
    const events = frames.filter((f) => f.type === "event");
    expect(events.every((f) => f.event.seq > head)).toBe(true);
    expect(frames.at(-1)).toMatchObject({ type: "end" });
  });
});

// T99a (REQ-ARCH-911, NFT-6; ADR-389): each run page past its 1024 cap, five times by a different amount.
describe("the run pages past their cap (T99a)", () => {
  it("answers runs/list, runs/events and runs/receipts a page at limit 1024, and engine/invalid_params with no page at five limits past it", async () => {
    const w = await c0World();
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    await until(async () => (await recordsOf(w)).some((e) => e.kind === "ledger.run.completed"));
    const pages = [
      ["runs/list", "runs", {}],
      ["runs/events", "events", { run: w.started[0] }],
      ["runs/receipts", "receipts", {}],
    ] as const;
    for (const [method, page, params] of pages) {
      const control = await w.call(method, { ...params, limit: 1024 });
      expect([method, control.error, Array.isArray(control.result?.[page])]).toEqual([
        method,
        undefined,
        true,
      ]);
      for (const limit of [1025, 1026, 1100, 2048, 65_536]) {
        const past = await w.call(method, { ...params, limit });
        const data = (past.error?.data ?? {}) as {
          code: string;
          refusal?: { code: string; path: unknown };
        };
        expect([
          method,
          limit,
          past.result,
          data.code,
          data.refusal?.code,
          data.refusal?.path,
        ]).toEqual([
          method,
          limit,
          undefined,
          "engine/invalid_params",
          "invalid_params",
          ["params"],
        ]);
      }
    }
  });
});

/** Subscribes the owner to the first run from `from`, and reads its frames until `stop` holds. */
async function subscribed(w: World, stop: (f: EngineFrame[]) => boolean, from?: number) {
  const s = await w.call("runs/subscribe", {
    runs: [w.started[0]],
    ...(from === undefined ? {} : { from: [{ run: w.started[0], seq: from }] }),
  });
  const id = (s.result as { subscription: string }).subscription;
  return { id, frames: await w.framesOf(id, stop) };
}
const isEnd = (f: EngineFrame[]) => f.some((x) => x.type === "end" || x.type === "evicted");

describe("frames (AC2, AC8; REQ-DX-208, REQ-POS-309)", () => {
  it("sends only frames of the closed set: every event frame a committed record, a delta naming the cursor it follows, and no captured content", async () => {
    const w = await c0World({ hold: true });
    await w.call("runs/start", {
      operationId: "op-1",
      definition: { inline: DOC },
      task: { parts: [{ kind: "text", text: "captured-task-T79-fixture" }] },
    });
    const s = await w.call("runs/subscribe", { runs: [w.started[0]] });
    const id = (s.result as { subscription: string }).subscription;
    const reading = w.framesOf(id, isEnd);
    await until(() => w.trail.some((t) => t.startsWith("launch:")));
    await nextTurn();
    w.streams.delta(w.started[0] as never, { kind: "progress", tokens: 3 });
    w.release();
    const frames = await reading;
    const records = await recordsOf(w);
    expect(frames.every((f) => (FRAME_TYPES as readonly string[]).includes(f.type))).toBe(true);
    const events = frames.filter((f) => f.type === "event");
    expect(events.map((f) => f.event)).toEqual(records);
    expect(events.map((f) => f.cursor.seq)).toEqual(records.map((e) => e.seq));
    const delta = frames.find((f) => f.type === "delta");
    expect(delta?.type === "delta" && delta.after.seq).toBeGreaterThan(0);
    expect(frames.at(-1)).toMatchObject({ type: "end", reason: "completed" });
    // The byte scan: no frame, event body or error carries the run's captured content.
    const errors = await w.call("runs/events", { run: { ...w.started[0], run: "missing" } });
    const scanned = JSON.stringify([frames, records, errors, w.receipts.receipts]);
    expect(scanned).not.toContain("captured-task-T79-fixture");
    expect(w.r.ledger.contents.some((c) => JSON.stringify(c).length > 2)).toBe(true);
    w.streams.close(id);
  });
  it("shows no observer a fact before its durable commit (a commit-delay fake)", async () => {
    const w = await c0World();
    const held = gate();
    const createRun = w.r.ledger.createRun.bind(w.r.ledger);
    let appends = 0;
    w.r.ledger.createRun = async (...args) => {
      const opened = await createRun(...args);
      if (!opened.ok) {
        return opened;
      }
      const writer = opened.value;
      const append: typeof writer.append = async (...a) => (
        (appends += 1) === 1 && (await held.opened),
        writer.append(...a)
      );
      return {
        ok: true,
        value: Object.assign(Object.create(writer) as object, { append }),
      } as never;
    };
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    const s = await w.call("runs/subscribe", { runs: [w.started[0]] });
    const id = (s.result as { subscription: string }).subscription;
    const seen: EngineFrame[] = [];
    const reading = (async () => {
      for await (const f of w.streams.frames(id)) {
        seen.push(f);
      }
    })();
    await until(() => appends === 1);
    for (let i = 0; i < 20; i += 1) {
      await nextTurn();
    }
    const header = await recordsOf(w);
    expect(seen.filter((f) => f.type === "event").length).toBe(header.length);
    held.open();
    await reading;
    const all = await recordsOf(w);
    expect(all.length).toBeGreaterThan(header.length);
    expect(seen.filter((f) => f.type === "event").map((f) => f.event)).toEqual(all);
  });
  it("INJ-01r: a slow subscriber past its bounded queue is told slow, then evicted at its last cursor, and a resubscription from it replays the rest once", async () => {
    const w = await c0World({ queue: 6, turns: [{ text: "a" }, { text: "b" }] });
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    await until(async () => (await recordsOf(w)).some((e) => e.kind === "ledger.run.completed"));
    const records = await recordsOf(w);
    const s = await w.call("runs/subscribe", { runs: [w.started[0]] });
    const id = (s.result as { subscription: string }).subscription;
    // The client reads two frames, then stalls while the replay fills its queue.
    const it = w.streams.frames(id)[Symbol.asyncIterator]();
    const first = [(await it.next()).value, (await it.next()).value] as EngineFrame[];
    await until(() => false);
    const rest: EngineFrame[] = [];
    for (let n = await it.next(); !n.done; n = await it.next()) {
      rest.push(n.value);
    }
    expect(rest.map((f) => f.type)).toContain("slow");
    const evicted = rest.at(-1) as Extract<EngineFrame, { type: "evicted" }>;
    expect(evicted.type).toBe("evicted");
    const last = first.filter((f) => f.type === "event").at(-1);
    expect(evicted.resumeFrom).toEqual(last?.type === "event" && last.cursor);
    const again = await subscribed(w, isEnd, evicted.resumeFrom.seq);
    const delivered = [...first, ...again.frames].filter((f) => f.type === "event");
    expect(delivered.map((f) => f.type === "event" && f.event.seq)).toEqual(
      records.map((e) => e.seq),
    );
  });
  it("resyncs a cursor past the head, and refuses a subscription to an unknown run", async () => {
    const w = await c0World();
    await w.call("runs/start", { operationId: "op-1", definition: { inline: DOC } });
    await until(async () => (await recordsOf(w)).some((e) => e.kind === "ledger.run.completed"));
    const head = (await recordsOf(w)).length;
    const { frames } = await subscribed(w, isEnd, head + 5);
    expect(frames[0]).toMatchObject({
      type: "resync",
      reason: "store_changed",
      resumeFrom: { seq: head },
    });
    const unknown = await w.call("runs/subscribe", { runs: [{ ...w.started[0], run: "nope" }] });
    expect(unknown.error?.data.code).toBe("engine/not_found");
  });
});

describe("the C0 method set (AC6; REQ-DX-202)", () => {
  it("serves every registered C0 method with a handler, and refuses a set that lacks one", async () => {
    const w = await c0World();
    for (const m of ENGINE_METHODS) {
      const res = await w.call(m.name, {});
      const code = res.error?.data.code ?? (res.result as { refusal?: { code: string } }).refusal;
      expect(code, m.name).not.toBe("engine/feature_unavailable");
    }
    expect(() => c0Methods({})).toThrow(/no handler serves runs\/start/);
  });
  it("passes the protocol-only conformance subset over one recorded transcript, and the replay catches a changed response", async () => {
    const transcript = JSON.parse(
      readFileSync(new URL("./fixtures/c0.transcript.json", import.meta.url), "utf8"),
    ) as EngineTranscript;
    expect(new Set(transcript.exchanges.map((x) => x.request.method))).toEqual(
      new Set(PROTOCOL_ONLY),
    );
    const report = await replayTranscript(await conformant(), transcript);
    expect(report).toEqual({
      passed: true,
      exchanges: transcript.exchanges.length,
      mismatches: [],
    });
    const changed = structuredClone(transcript) as unknown as { exchanges: { response: object }[] };
    (changed.exchanges[2] as { response: object }).response = {};
    const bad = await replayTranscript(await conformant(), changed as never);
    expect(bad.mismatches.map((m) => m.index)).toEqual([2]);
  });
});

/** REQ-DX-202's protocol-only subset. */
const PROTOCOL_ONLY = [
  "server/discover",
  "runs/start",
  "runs/send",
  "runs/cancel",
  "runs/get",
  "runs/events",
  "runs/subscribe",
  "approvals/list",
  "approvals/answer",
  "content/read",
];
const RUN0 = { scope: SCOPE, run: RUN_ID };
/** The transcript's requests, ids fixed: the subset in a run's order, then a replay and a refusal. */
export const conformanceRequests = (): EngineRequest[] =>
  [
    ["server/discover", {}],
    ["runs/start", { operationId: "op-start", definition: { inline: DOC } }],
    ["runs/get", { run: RUN0 }],
    ["runs/events", { run: RUN0, limit: 2 }],
    ["runs/subscribe", { runs: [RUN0] }],
    ["approvals/list", {}],
    [
      "approvals/answer",
      { operationId: "op-answer", approval: "approval-1", binding: H("b"), answer: "deny" },
    ],
    ["content/read", { ref: ref("1") }],
    ["runs/send", { operationId: "op-send", run: RUN0, input: TEXT, whenBusy: "steer" }],
    ["runs/cancel", { operationId: "op-cancel", run: RUN0, reason: "stop" }],
    ["runs/send", { operationId: "op-send", run: RUN0, input: TEXT, whenBusy: "steer" }],
    ["runs/get", {}],
  ].map(([method, params], i) => ({ jsonrpc: "2.0", id: i + 1, method, params }) as EngineRequest);
const TEXT = { parts: [{ kind: "text", text: "also run the tests" }] };
const H = (c: string) => `sha256:${c.repeat(64)}`;
/**
 * The owner's binding over a world on a fixed clock: the run's first model call held, so each read
 * sees one committed position; one pending approval; one stored item.
 */
async function conformant(): Promise<EngineBinding> {
  const w = await c0World({ fixed: true, hold: true });
  w.contents.set(ref("1").digest, {
    state: "ok",
    bytes: new TextEncoder().encode("hello"),
    mediaType: "text/plain",
    losses: [],
  });
  const binding = w.engine.bind(w.owner);
  return async (request, options) => {
    const res = await binding(request, options);
    if (request.method === "runs/start") {
      await until(async () => (await recordsOf(w)).some((e) => e.kind === "model.call.requested"));
      w.world.views.push(viewOf("approval-1", w.started[0] as never, "routine"));
    }
    return res;
  };
}
