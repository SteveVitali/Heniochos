import "./no-network.js";
// T94l.1 deliverable 1 (D-T70-8's flow-fact and segment clauses; REQ-SEC-702, -704, -705; ADR-326), over
// the real SQLite store and T94a's sidecar with T94e's scripted exchanges: each model request, the
// summariser's among them, is covered by its context fact before its `model.call.requested` commits,
// each segment ref bound once in the run; no label or captured plaintext reaches a record or a store file;
// a copy of a committed fact is no input; and a request whose facts are refused is never sent.
import { type EventEnvelope, err, refusal } from "@heniochos/contracts";
import { SUMMARY_TEMPLATE } from "@heniochos/context";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import { afterAll, describe, expect, it } from "vitest";
import type { Composed } from "./composed-support.js";
import { call, flowRun, flowWorld, ofKind, storeOf, talk, windowed } from "./flow-support.js";
import { MODEL } from "./composed-support.js";

const worlds: Composed[] = [];
afterAll(() => void worlds.splice(0));
const world = async (label: string) => {
  const k = await flowWorld(label);
  worlds.push(k);
  return k;
};
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
const MARKER = "flow-marker-plaintext-7c1e";
const utf8 = (s: string) => new TextEncoder().encode(s);
/** The digest a content reference names. */
const digestOf = (ref: unknown) => (ref as { digest?: string } | undefined)?.digest;

describe("flow facts on the composed run (AC1)", () => {
  it("commits the three flow kinds, and no label or captured plaintext reaches a record or a store file", async () => {
    const k = await world("flow-kinds");
    const r = await flowRun(k, 60, [[call("shell", "toolu_1", { argv: [TALK[0]] })]], {
      backend: { programs: { [TALK[0] as string]: talk(4, MARKER) } },
      host: { programs: TALK },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const kinds = new Set(r.events.map((e) => e.kind));
    for (const kind of ["flow.label.bound", "flow.derivation.recorded", "flow.context.bound"]) {
      expect(kinds.has(kind)).toBe(true);
    }
    // The tool's output reached the model, so its plaintext was captured and bound.
    expect(new TextDecoder().decode(k.bodies[1])).toContain(MARKER);
    const label = '"sources":[{"provenance":';
    const bodies = JSON.stringify(r.events.map((e) => e.payload));
    expect(bodies).not.toContain(MARKER);
    expect(bodies).not.toContain(label);
    for (const sent of k.bodies) {
      expect(new TextDecoder().decode(sent)).not.toContain(label);
    }
    const scan = scanStoreFiles(storeOf(k), [utf8(MARKER), utf8(label)]);
    expect(scan.files.length).toBeGreaterThan(0);
    expect(scan.findings).toEqual([]);
  });

  it("commits each request's context fact before its record, covering its segments, each ref bound once, the summariser's request among them", async () => {
    const k = await world("flow-cover");
    const r = await flowRun(
      k,
      63,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
        // The summariser's reply on the template: each heading, then a line.
        [{ text: SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n") }],
      ],
      {
        backend: {
          programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
        },
        host: { programs: TALK },
        seams: {
          model: { endpoint: MODEL.endpoint, capabilities: windowed(30_000) },
          summariser: { role: "summariser" },
        },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(ofKind(r.events, "context.compaction.recorded").length).toBeGreaterThan(0);
    const requested = ofKind(r.events, "model.call.requested");
    const contexts = ofKind(r.events, "flow.context.bound");
    expect(requested.length).toBeGreaterThan(3);
    // Each request's context fact, over its stored body, commits before its record.
    for (const q of requested) {
      const body = digestOf((q.payload as { request?: unknown }).request);
      const c = contexts.find(
        (e) => digestOf((e.payload as { derived: { content: unknown } }).derived.content) === body,
      ) as EventEnvelope | undefined;
      expect(c && c.seq < q.seq).toBe(true);
    }
    const covered = r.flow?.requests() ?? [];
    expect(covered.length).toBe(requested.length);
    const factOf = new Map<string, unknown>();
    for (const req of covered) {
      for (const s of req.segments) {
        // Each segment's fact is among the context's inputs, and one ref keeps one fact in the run.
        expect(req.inputs).toContain(s.fact);
        expect(factOf.get(s.key) ?? s.fact).toBe(s.fact);
        factOf.set(s.key, s.fact);
      }
    }
    // Each fact bound for a segment is one root or derivation record; none is bound twice.
    const bound = [...new Set(factOf.values())];
    const records = [
      ...ofKind(r.events, "flow.label.bound"),
      ...ofKind(r.events, "flow.derivation.recorded").filter(
        (e) => (e.payload as { transform: string }).transform !== "retained-state",
      ),
    ];
    expect(records.length).toBe(bound.length);
    // Each context after the first takes the previous one as its prior.
    const priors = contexts.map((e) =>
      digestOf((e.payload as { prior?: { label: unknown } }).prior?.label),
    );
    const labels = contexts.map((e) =>
      digestOf((e.payload as { derived: { label: unknown } }).derived.label),
    );
    expect(priors.slice(1)).toEqual(labels.slice(0, -1));
  });

  it("refuses a copy of a committed fact as an input flow_fact_unauthenticated", async () => {
    const k = await world("flow-copy");
    const r = await flowRun(k, 66, []);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const [first] = r.flow?.requests() ?? [];
    const fact = first?.fact;
    expect(fact && r.flow?.facts.isAuthentic(fact)).toBe(true);
    const copy = { ...fact };
    const content = fact?.labeled.content as never;
    for (const made of [
      await r.flow?.facts.context([copy as never], content),
      await r.flow?.facts.derive("model-output", [copy as never], content),
    ]) {
      expect(made).toMatchObject({ ok: false, error: { code: "flow_fact_unauthenticated" } });
    }
  });

  it("never sends a request whose facts are refused: the run ends model.record_refused", async () => {
    const k = await world("flow-refused");
    const r = await flowRun(k, 67, [], {
      build: {
        flow: {
          labels: () => ({
            seal: async () => err(refusal("store_refused", "the fixture refuses every seal")),
          }),
        },
      },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "failed", errorClass: "model.record_refused" });
    expect(k.bodies).toEqual([]);
    expect(ofKind(r.events, "model.call.requested")).toEqual([]);
    expect(ofKind(r.events, "flow.context.bound")).toEqual([]);
  });
});
