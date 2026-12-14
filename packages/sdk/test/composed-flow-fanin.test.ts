import "./no-network.js";
// FIX.6 (ADR-391; REQ-SEC-704 as a part), over T94l.1's flow fixtures: each request's context fact names
// only the segment facts no earlier context of the run's chain joined, with the previous context as its
// prior, so a run's flow records a step stay flat while every label stays the full join (`fullJoin`):
// over a long run, across a redaction and a resume, and for a request with nothing new or one refused at
// its context. The fixture backend and scripted exchanges only; fake credentials; no network.
import { type EventEnvelope, type Refusal, type Result, err, refusal } from "@heniochos/contracts";
import { joinFlowLabels } from "@heniochos/contracts/authority";
import type { FlowFact } from "@heniochos/authority";
import { afterAll, describe, expect, it } from "vitest";
import type { CoveredRequest, RunFlow } from "../src/defaults/run-flow.js";
import {
  ASKED,
  approvalWorld,
  resumeAsking,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { CHECK, type Composed, eventsOf, resultsOf, runOf } from "./composed-support.js";
import { call, flowRun, flowWorld, fullJoin, ofKind, redactFirst, talk } from "./flow-support.js";

const worlds: Composed[] = [];
afterAll(() => void worlds.splice(0));
const world = async (label: string) => {
  const k = await flowWorld(label);
  worlds.push(k);
  return k;
};
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"] as const;
const shell = (n: number, program: string = TALK[0]) => [
  call("shell", `toolu_${String(n)}`, { argv: [program] }),
];
// Each program's bytes its own: a capture of a redacted output's bytes is not a new output.
const talking = {
  backend: { programs: Object.fromEntries(TALK.map((p, i) => [p, talk(4, "xyz"[i] ?? "w")])) },
  host: { programs: TALK },
};
const utf8 = (s: string) => new TextEncoder().encode(s);
/** Each fact's place in the order first given, so a case compares facts by identity. */
const idOf = () => {
  const ids = new Map<FlowFact, number>();
  return (f: FlowFact) => ids.get(f) ?? (ids.set(f, ids.size), ids.size - 1);
};
/** Each request's facts that are no segment of an earlier covered request, in order, or its first fact when none is new. */
function fresh(covered: readonly CoveredRequest[]): FlowFact[][] {
  const seen = new Set<FlowFact>();
  return covered.map((q) => {
    const own = [...new Set(q.segments.map((s) => s.fact))];
    const out = own.filter((f) => !seen.has(f));
    for (const f of own) {
      seen.add(f);
    }
    return out.length > 0 ? out : own.slice(0, 1);
  });
}
const inputsOf = (payload: unknown) => (payload as { inputs?: unknown[] }).inputs ?? [];

describe("the flow context's fan-in (FIX.6)", () => {
  it("names only new facts over 41 requests: no retained-state derivation, the groups and inputs a step flat, every label the full join (AC1)", async () => {
    const k = await world("fanin-growth");
    const r = await flowRun(
      k,
      81,
      Array.from({ length: 40 }, (_, i) => shell(i + 1)),
      talking,
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const covered = r.flow?.requests() ?? [];
    const requested = ofKind(r.events, "model.call.requested");
    expect([requested.length, covered.length]).toEqual([41, 41]);
    const derived = ofKind(r.events, "flow.derivation.recorded").map((e) => e.payload);
    expect(
      derived.filter((p) => (p as { transform: string }).transform === "retained-state"),
    ).toEqual([]);
    const id = idOf();
    expect(covered.map((q) => q.inputs.map(id))).toEqual(fresh(covered).map((x) => x.map(id)));
    // Step k's records run from request k's record to request k + 1's.
    const steps = requested
      .slice(1)
      .map((q, i) => r.events.filter((e) => e.seq >= (requested[i]?.seq ?? 0) && e.seq < q.seq));
    const flows = steps.map((s) =>
      s.filter((e) => e.kind.startsWith("flow.")).map((e) => e.payload),
    );
    const groups = steps.map((s) => new Set(s.map((e) => e.commit)).size);
    const inputs = flows.map((s) => s.reduce((n: number, p) => n + inputsOf(p).length, 0));
    const most = (xs: readonly number[], from: number, to: number) =>
      Math.max(...xs.slice(from - 1, to));
    expect(most(groups, 31, 40)).toBeLessThanOrEqual(most(groups, 2, 11));
    expect(most(inputs, 31, 40)).toBeLessThanOrEqual(most(inputs, 2, 11));
    expect(fullJoin(r.flow as RunFlow)).toEqual([]);
    // For the PR, never asserted: each step's commit groups, summed inputs and flow-record payload bytes.
    const bytes = flows.map((s) => utf8(JSON.stringify(s)).length);
    process.stdout.write(`FIX.6 AC1 steps 1 to 40: ${JSON.stringify({ groups, inputs, bytes })}\n`);
  });

  it("names a redacted output's re-rendered chunk as new and no fact of an earlier request, its old fact joined through the prior (AC3)", async () => {
    const k = await world("fanin-redacted");
    let n = 0;
    k.before = async () => {
      n += 1;
      if (n === 2) {
        await redactFirst(k, runOf(82));
      }
    };
    const r = await flowRun(
      k,
      82,
      [shell(1, TALK[0]), shell(2, TALK[1]), shell(3, TALK[2])],
      talking,
    );
    k.before = undefined;
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(resultsOf(k, 2)[0]).toBe(
      "result toolu_1: [placeholder reason=content_state state=redacted]",
    );
    // The redacted output's segments, by its settled event's hash in their keys.
    const hash = ofKind(r.events, "effects.effect.settled")[0]?.hash ?? "none";
    const [first, before, after] = r.flow?.requests() ?? [];
    const output = (q: CoveredRequest | undefined) =>
      (q?.segments ?? []).filter((s) => s.key.includes(hash)).map((s) => s.fact);
    const earlier = new Set(
      [...(first?.segments ?? []), ...(before?.segments ?? [])].map((s) => s.fact),
    );
    const [old] = output(before);
    const shown = output(after);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.filter((f) => earlier.has(f) || !after?.inputs.includes(f))).toEqual([]);
    expect(after?.inputs.filter((f) => earlier.has(f))).toEqual([]);
    expect(old && !after?.segments.some((s) => s.fact === old)).toBe(true);
    const label = (f: FlowFact | undefined) => (f ? r.flow?.facts.label(f) : undefined);
    const now = label(after?.fact);
    expect(now && joinFlowLabels([now, label(old) ?? now])).toEqual(now);
    expect(fullJoin(r.flow as RunFlow)).toEqual([]);
  });

  it("re-joins a resumed run's segment facts once, over the rebound prior, and only new ones after (AC4)", async () => {
    const k = await approvalWorld("fanin-resumed");
    // A placed call first, so the parked run's record holds its admitted probe (ADR-288) and the
    // resumed run's own call is placed.
    const first = await startAsking(k, 83, [
      shell(1, CHECK),
      [call("shell", "toolu_2", { argv: [ASKED] })],
    ]);
    await until(first, suspended);
    first.started.run.handle.stop("evicted");
    expect(await first.exit()).toMatchObject({ kind: "suspended", stop: "evicted" });
    let flow: RunFlow | undefined;
    const r = await resumeAsking(first, [shell(3, CHECK)], {
      channel: false,
      build: { flow: { observe: (f) => (flow = f) } },
    });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    const resumed = events.find((e) => e.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const sent = events.find((e) => e.seq > resumed && e.kind === "model.call.requested");
    const window = events.filter((e) => e.seq > resumed && e.seq < (sent?.seq ?? 0));
    // The rebind's last context, then the first request's own, which takes it as its prior.
    const digest = (e: EventEnvelope | undefined, at: "derived" | "prior") =>
      (e?.payload as Record<string, { label: { digest: string } } | undefined>)[at]?.label.digest;
    const [rebound, own] = ofKind(window, "flow.context.bound").slice(-2);
    const covered = flow?.requests() ?? [];
    const [one, two] = covered;
    expect(covered.length).toBeGreaterThanOrEqual(2);
    expect([digest(own, "prior"), one?.prior?.labeled.label.digest]).toEqual([
      digest(rebound, "derived"),
      digest(rebound, "derived"),
    ]);
    expect(one?.fact.labeled.label.digest).toBe(digest(own, "derived"));
    const id = idOf();
    expect(one?.inputs.map(id)).toEqual([...new Set(one?.segments.map((s) => s.fact))].map(id));
    const before = new Set(one?.segments.map((s) => s.fact));
    expect(two?.inputs.filter((f) => before.has(f))).toEqual([]);
    expect(fullJoin(flow as RunFlow)).toEqual([]);
  });

  it("names a request's first fact again when nothing is new, and marks nothing for a request refused at its context (AC5)", async () => {
    const k = await world("fanin-direct");
    let flow: RunFlow | undefined;
    let strict = false;
    const asked = new Map<number, Result<FlowFact, Refusal>>();
    let moved: number[] = [];
    // History-tier tool results with their own refs and chunks, as the flow-table case's rows are.
    const rows = (from: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        segment: {
          source: "tool",
          trust: "untrusted",
          tier: "history",
          ref: { seq: from + i },
          chunk: `c${String(from + i)}`,
        },
        bytes: utf8(`fan-in row ${String(from + i)}`),
      }));
    const [a, b, c] = [rows(9100, 3), rows(9200, 2), rows(9300, 40)];
    const tally = async () => {
      const events = await eventsOf(k, runOf(84));
      return ["flow.label.bound", "flow.context.bound"].map((kind) => ofKind(events, kind).length);
    };
    k.before = async () => {
      if (!flow || asked.size > 0) {
        return;
      }
      const run = flow;
      const body = run.requests()[0]?.fact.labeled.content as never;
      const ask = async (n: number, chunks: typeof a) => {
        const lineage = chunks.map((x) => ({ seq: x.segment.ref.seq, payload: {} }));
        asked.set(n, await run.request(n, chunks as never, body, lineage as never));
      };
      await ask(91, a);
      await ask(92, a);
      strict = true;
      const before = await tally();
      await ask(93, [...a, ...b]);
      moved = (await tally()).map((n, i) => n - (before[i] ?? 0));
      strict = false;
      await ask(94, [...a, ...b]);
      await ask(95, c);
      await ask(96, c);
    };
    const r = await flowRun(k, 84, [], {
      build: {
        flow: {
          // While `strict`, a label of many sources is refused, so a context over the prior is.
          labels: (store) => ({
            seal: async (label, o) =>
              strict && label.sources.length > 1
                ? err(refusal("label_unsealed", "the fixture seals no label of many sources"))
                : store.seal(label, o),
          }),
          observe: (f) => (flow = f),
        },
      },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(fullJoin(r.flow as RunFlow)).toEqual([]);
    expect([...asked].map(([n, x]) => [n, x.ok ? "ok" : x.error.code])).toEqual([
      [91, "ok"],
      [92, "ok"],
      [93, "label_unsealed"],
      [94, "ok"],
      [95, "ok"],
      [96, "ok"],
    ]);
    const q = new Map((r.flow?.requests() ?? []).map((x) => [x.call, x]));
    const id = idOf();
    const facts = (call: number, from = 0) =>
      (q.get(call)?.segments ?? []).slice(from).map((s) => s.fact);
    expect(q.get(91)?.inputs.map(id)).toEqual(facts(91).map(id));
    // Nothing new: A's first fact again, over request 91's context; no context names no input.
    expect(q.get(92)?.inputs.map(id)).toEqual(facts(91).slice(0, 1).map(id));
    expect(q.get(92)?.prior).toBe(q.get(91)?.fact);
    const contexts = ofKind(r.events, "flow.context.bound");
    expect(contexts.filter((e) => inputsOf(e.payload).length === 0)).toEqual([]);
    // Refused at its context: B's two roots commit, no context does, and it is not covered.
    expect(moved).toEqual([2, 0]);
    expect(q.has(93)).toBe(false);
    // So request 94 names B's two facts, over request 92's context.
    expect(q.get(94)?.prior).toBe(q.get(92)?.fact);
    expect(q.get(94)?.inputs.map(id)).toEqual(facts(94, 3).map(id));
    expect(facts(94, 3)).toHaveLength(2);
    // C again names its first fact; its 40 new facts composed once, through two retained-state derivations.
    expect(q.get(96)?.inputs.map(id)).toEqual(facts(95).slice(0, 1).map(id));
    const retained = ofKind(r.events, "flow.derivation.recorded")
      .map((e) => e.payload as { transform: string; inputs: unknown[] })
      .filter((p) => p.transform === "retained-state");
    expect(retained.map((p) => p.inputs.length)).toEqual([32, 8]);
  });
});
