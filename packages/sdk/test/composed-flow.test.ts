import "./no-network.js";
// T94l.1 deliverable 1 (D-T70-8's flow-fact and segment clauses; REQ-SEC-702, -704, -705; ADR-326), over
// the real SQLite store and T94a's sidecar with T94e's scripted exchanges: each model request, the
// summariser's among them, is covered by its context fact before its `model.call.requested` commits,
// each segment ref bound once in the run; no label or captured plaintext reaches a record or a store file;
// a copy of a committed fact is no input; and a request whose facts are refused is never sent.
import { mkdirSync, writeFileSync } from "node:fs";
import { type EventEnvelope, err, refusal } from "@heniochos/contracts";
import { SUMMARY_TEMPLATE } from "@heniochos/context";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import * as sdk from "@heniochos/sdk";
import { afterAll, describe, expect, it } from "vitest";
import type { RunFlow } from "../src/defaults/run-flow.js";
import {
  ASKED,
  approvalWorld,
  resumeAsking,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import type { Composed } from "./composed-support.js";
import {
  call,
  flowRun,
  flowWorld,
  fullJoin,
  ofKind,
  storeOf,
  talk,
  watchFrames,
  windowed,
} from "./flow-support.js";
import { MODEL, eventsOf, runScripted } from "./composed-support.js";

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
    const ipc = watchFrames();
    const k = await world("flow-kinds").finally(() => ipc.stop());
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
    // The sidecar's frames, both ways: its import and broker traffic is there, and neither is in it.
    const frames = Buffer.concat(ipc.frames);
    for (const there of ["heniochos/custody-sidecar@1", "placement"]) {
      expect([there, frames.includes(there)]).toEqual([there, true]);
    }
    expect([frames.includes(MARKER), frames.includes(label)]).toEqual([false, false]);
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
    // Each record's context fact is the last before it, no other record between them, over the body the
    // transport sent for that request, byte for byte (T94n.6; ADR-355).
    const store = k.c.store();
    for (const [i, q] of requested.entries()) {
      const c = contexts.findLast((e) => e.seq < q.seq);
      expect(requested.filter((e) => e.seq > (c?.seq ?? Infinity) && e.seq < q.seq)).toEqual([]);
      const body = (c?.payload as { derived: { content: unknown } } | undefined)?.derived.content;
      const sent =
        store.ok && body ? await store.value.ledger.reader.request(body as never) : undefined;
      expect(sent?.ok && sent.value).toEqual(k.bodies[i]);
    }
    const covered = r.flow?.requests() ?? [];
    expect(covered.length).toBe(requested.length);
    const factOf = new Map<string, unknown>();
    const earlier: unknown[] = [];
    for (const req of covered) {
      for (const s of req.segments) {
        // Each segment's fact is among the context's inputs, or a segment of an earlier request, which
        // the context joins through its prior (ADR-391); and one ref keeps one fact in the run.
        expect([...req.inputs, ...earlier]).toContain(s.fact);
        expect(factOf.get(s.key) ?? s.fact).toBe(s.fact);
        factOf.set(s.key, s.fact);
      }
      earlier.push(...req.segments.map((s) => s.fact));
    }
    // One ref names several chunks, and each has its own fact.
    const chunksOf = new Map<string, Set<unknown>>();
    for (const [key, fact] of factOf) {
      const ref = key.slice(0, key.lastIndexOf("|"));
      chunksOf.set(ref, (chunksOf.get(ref) ?? new Set()).add(fact));
    }
    expect(Math.max(...[...chunksOf.values()].map((x) => x.size))).toBeGreaterThan(1);
    expect([...chunksOf.values()].reduce((n, x) => n + x.size, 0)).toBe(factOf.size);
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
    // And each label is the full join of every segment so far (ADR-391).
    expect(fullJoin(r.flow as RunFlow)).toEqual([]);
  });

  it("binds each segment by the source table, and joins past a record's inputs through intermediate derivations, dropping none", async () => {
    const k = await world("flow-table");
    let flow: RunFlow | undefined;
    const bound: unknown[] = [];
    const table = [
      ["principal", "endorsed", undefined, "principal"],
      ["principal", "untrusted", undefined, "principal-quote"],
      ["tool", "untrusted", undefined, "builtin-tool"],
      ["framework", "endorsed", undefined, "package-tool"],
      ["notice", "endorsed", undefined, "package-tool"],
      ["runtime", "endorsed", undefined, "host-tool"],
      ["verify", "untrusted", undefined, "builtin-tool"],
      ["participant", "untrusted", undefined, "external"],
      ["context", "endorsed", "skill_loaded", "external"],
      ["context", "endorsed", "_mcp_summary", "mcp-tool"],
      ["context", "endorsed", "deployment_facts", "host-tool"],
      ["context", "endorsed", "constructor", "unknown"],
      ["instructions", "untrusted", undefined, "unknown"],
      ["model", "unknown", undefined, "unknown"],
      ...Array.from({ length: 26 }, () => ["tool", "endorsed", undefined, "builtin-tool"] as const),
    ] as const;
    k.before = async () => {
      if (bound.length > 0 || !flow) {
        return;
      }
      const chunks = table.map(([source, trust], n) => ({
        segment: { source, trust, tier: "history", ref: { seq: 9000 + n }, chunk: `c${String(n)}` },
        bytes: utf8(`table row ${String(n)}`),
      }));
      const lineage = table.map(([, , purpose], n) => ({
        seq: 9000 + n,
        payload: purpose ? { purpose } : {},
      }));
      const body = flow.requests()[0]?.fact.labeled.content as never;
      bound.push(await flow.request(90, chunks as never, body, lineage as never));
    };
    const r = await flowRun(k, 69, [], { build: { flow: { observe: (f) => (flow = f) } } });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(bound).toMatchObject([{ ok: true }]);
    const req = r.flow?.requests().find((q) => q.call === 90);
    const sourceOf = new Map(
      ofKind(r.events, "flow.label.bound").map((e) => {
        const p = e.payload as { labeled: { content: unknown }; source: string };
        return [digestOf(p.labeled.content), p.source];
      }),
    );
    expect(req?.segments.map((s) => sourceOf.get(digestOf(s.fact.labeled.content)))).toEqual(
      table.map((row) => row[3]),
    );
    // 40 facts and the prior pass one record's 32 inputs: the intermediates' inputs are exactly the 40.
    const joins = ofKind(r.events, "flow.derivation.recorded")
      .map(
        (e) =>
          e.payload as {
            transform: string;
            inputs: { label: unknown }[];
            derived: { label: unknown };
          },
      )
      .filter((p) => p.transform === "retained-state");
    expect(joins.map((p) => p.inputs.length)).toEqual([32, 8]);
    expect(joins.flatMap((p) => p.inputs.map((i) => digestOf(i.label)))).toEqual(
      req?.segments.map((x) => digestOf(x.fact.labeled.label)),
    );
    // And the context fact joins every intermediate.
    const context = ofKind(r.events, "flow.context.bound")
      .map((e) => e.payload as { inputs: { label: unknown }[]; derived: { label: unknown } })
      .find((c) => digestOf(c.derived.label) === digestOf(req?.fact.labeled.label));
    expect(context?.inputs.map((i) => digestOf(i.label))).toEqual(
      joins.map((p) => digestOf(p.derived.label)),
    );
  });

  it("binds an instruction file by its committed label, and one whose label cannot be read unknown", async () => {
    const k = await world("flow-labels");
    mkdirSync(`${k.w.root}/workspace/sub`, { recursive: true });
    writeFileSync(`${k.w.root}/workspace/AGENTS.md`, "flow fixture root guidance\n");
    writeFileSync(`${k.w.root}/workspace/sub/AGENTS.md`, "flow fixture nested guidance\n");
    let reads = 0;
    const r = await flowRun(k, 78, [], {
      build: {
        flow: {
          content: (read) => (ref, o) =>
            (reads += 1) === 2 ? Promise.reject(new RangeError("unreadable")) : read(ref, o),
        },
      },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const kinds = ofKind(r.events, "flow.label.bound").map((e) => {
      const p = e.payload as { source: string; integrity: string };
      return `${p.source} ${p.integrity}`;
    });
    expect(kinds.filter((x) => /^(?:repository|unknown) /u.test(x))).toEqual([
      "repository untrusted",
      "unknown unknown",
    ]);
    expect(reads).toBe(2);
  });

  it("rebinds a resumed run's facts: its next context takes the rebound prior, and a turn from before the restart derives from its own call's rebound fact (ADR-336)", async () => {
    const k = await approvalWorld("flow-resumed");
    const first = await startAsking(k, 79, [[call("shell", "toolu_1", { argv: [ASKED] })]]);
    await until(first, suspended);
    first.started.run.handle.stop("evicted");
    expect(await first.exit()).toMatchObject({ kind: "suspended", stop: "evicted" });
    const r = await resumeAsking(first, [], { channel: false });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    const resumed = events.find((e) => e.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const sent = events.find((e) => e.seq > resumed && e.kind === "model.call.requested");
    const after = events.filter((e) => e.seq > resumed && e.seq < (sent?.seq ?? 0));
    // The rebind's context for the first call, then the next request's, which takes it as its prior.
    const label = (e: EventEnvelope | undefined, at: "derived" | "prior") =>
      digestOf((e?.payload as Record<string, { label: unknown } | undefined>)[at]?.label);
    const [rebound, context] = ofKind(after, "flow.context.bound");
    expect(label(context, "prior")).toBe(label(rebound, "derived"));
    // The first call's model turn derives from that call's rebound fact.
    const turns = ofKind(after, "flow.derivation.recorded").filter(
      (e) => (e.payload as { transform: string }).transform === "model-output",
    );
    expect(
      turns.map((e) => digestOf((e.payload as { inputs: { label: unknown }[] }).inputs[0]?.label)),
    ).toEqual([label(rebound, "derived")]);
    // And no model turn is bound as a root, by any fact's sealed provenance.
    const store = k.c.store();
    const read = async (ref: unknown): Promise<Record<string, never>> => {
      const got = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
      expect(got).toMatchObject({ state: "ok" });
      return JSON.parse(new TextDecoder().decode((got as { bytes?: Uint8Array }).bytes)) as never;
    };
    const roots: unknown[] = [];
    for (const e of ofKind(events, "flow.label.bound")) {
      const p = e.payload as { source: string; labeled: { label: unknown } };
      const { sources } = await read(p.labeled.label);
      const [from] = sources as unknown as { provenance: unknown }[];
      if (((await read(from?.provenance)).source as unknown) === "model") {
        roots.push(p.source);
      }
    }
    expect(roots).toEqual([]);
  });

  it("takes no probe from the public input: one set on the request or the deps has no effect", async () => {
    expect(["startRun", "runFlow", "FlowProbe"].filter((name) => name in sdk)).toEqual([]);
    expect(sdk.startComposedRun).toHaveLength(2);
    const k = await world("flow-public");
    const flow = { labels: () => ({ seal: async () => err(refusal("store_refused", "unused")) }) };
    const r = await runScripted(k, 80, [], {
      edit: (request, deps) => [
        { ...request, flow } as never,
        { ...deps, flow, seams: { ...deps.seams, flow } } as never,
      ],
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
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
