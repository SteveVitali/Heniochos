import "./no-network.js";
// T94n.6 AC2 to AC5 (deliverables 3 and 4; D-T66-5's recorder clauses; D-T94g.1-1's cut 2; REQ-POS-204,
// REQ-RUN-208, REQ-SEC-203; ADR-355), over the real SQLite store and sidecar with the scripted transport:
// - every main and summariser `model.call.requested` is revision 2, valid against its committed schema,
//   and reads back from the ledger alone: `requestParts` over its chunks rebuilds the body sent, block for
//   block, the summariser's under its `allowedTools` form, with no tool definitions and no tool choice;
// - its `request` is the keyed chunk manifest, each listed content chunk its segment's, and the stored
//   assembly and each structural chunk recompute from their bytes; each staged blob commits with its record;
// - each call's `model-request` decision binds its flow fact's body, the bytes the transport sent, and a
//   retried attempt has its own record, assembly, fact and decision;
// - AC4's fresh run: each `full` request reuses the previous one's stable and context chunks, and
//   `checkPrefixStability` finds nothing; AC5's two runs in one conversation: no reuse across runs.
// Fake credentials only; every root is temporary.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { type EventEnvelope, check, digest } from "@heniochos/contracts";
import {
  type RecordedRequest,
  type RequestParts,
  SUMMARY_TEMPLATE,
  checkPrefixStability,
  readRequest,
  requestParts,
} from "@heniochos/context";
import { describe, expect, it } from "vitest";
import { type Composed, MODEL, ofKind, runScripted } from "./composed-support.js";
import { call, flowRun, flowWorld, talk, twoRuns, windowed } from "./flow-support.js";
import { writersWith } from "./recovery-support.js";
import { bodyOf, isRequestDecision, payloadOf, requestOf } from "./request-check-support.js";

const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
const REQUESTED_2 = JSON.parse(
  readFileSync(
    new URL("../../contracts/schemas/model/call-requested.2.json", import.meta.url),
    "utf8",
  ),
) as Record<string, unknown>;
const text = new TextDecoder();
/** Three main calls, the summariser's once the window fills, then a main call after it. */
const SUMMARISED = [
  [call("shell", "toolu_1", { argv: [TALK[0]] })],
  [call("shell", "toolu_2", { argv: [TALK[1]] })],
  [call("shell", "toolu_3", { argv: [TALK[2]] })],
  [{ text: SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n") }],
];
const TALKING = {
  backend: { programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])) },
  host: { programs: TALK },
  seams: {
    model: { endpoint: MODEL.endpoint, capabilities: windowed(30_000) },
    summariser: { role: "summariser" },
  },
};
type Record2 = {
  readonly call: number;
  readonly attempt: number;
  readonly purpose: string;
  readonly request: { readonly digest: string; readonly byteLength: number };
  readonly assembly: { readonly digest: string; readonly byteLength: number };
};
const payload = (e: EventEnvelope) => e.payload as Record2;
const valueOf = <T>(r: { readonly ok: true; readonly value: T } | { readonly ok: false }) =>
  r.ok ? r.value : undefined;
const readerOf = (k: Composed) => {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  return store.value.ledger.reader;
};
/** A record's flow fact: the last `flow.context.bound` before it, which the hook commits first. */
const factOf = (events: readonly EventEnvelope[], e: EventEnvelope) =>
  events.findLast((x) => x.kind === "flow.context.bound" && x.seq < e.seq);
/** The body sent for a record, read back from its flow fact's `derived.content`. */
async function sentOf(k: Composed, events: readonly EventEnvelope[], e: EventEnvelope) {
  const fact = factOf(events, e)?.payload as { derived: { content: never } } | undefined;
  const read = fact ? await readerOf(k).request(fact.derived.content) : undefined;
  return read?.ok ? read.value : undefined;
}
/** Every request of `events`, read back from the ledger alone. */
async function readAll(k: Composed, events: readonly EventEnvelope[]): Promise<RecordedRequest[]> {
  const out: RecordedRequest[] = [];
  for (const e of ofKind(events, "model.call.requested")) {
    const back = await readRequest(readerOf(k) as never, e);
    if (!back.ok) {
      throw new Error(back.error.code);
    }
    out.push(back.value);
  }
  return out;
}
/** A stored item's bytes. */
async function bytesOf(k: Composed, ref: unknown): Promise<Uint8Array | undefined> {
  const read = await readerOf(k).content(ref as never);
  return read.state === "ok" ? read.bytes : undefined;
}
/** The parts a request rebuilds as, in the Messages body's form: consecutive turns of one role merged, a tool message a user turn of results, the tools under `allowedTools` (ADR-309 decision 5). */
function asBody(p: RequestParts) {
  const messages: { role: string; content: unknown[] }[] = [];
  for (const m of p.messages) {
    const role = m.role === "assistant" ? "assistant" : "user";
    const content = m.content.map((c) =>
      c.type === "tool_call"
        ? {
            type: "tool_use",
            id: c.call,
            name: c.name,
            input: JSON.parse(c.argumentsJson) as never,
          }
        : c.type === "tool_result"
          ? {
              type: "tool_result",
              tool_use_id: c.call,
              content: c.content.map((x) => (x.type === "text" ? x.text : "")).join(""),
              ...(c.isError ? { is_error: true } : {}),
            }
          : c,
    );
    const last = messages.at(-1);
    if (last?.role === role) {
      last.content.push(...content);
    } else {
      messages.push({ role, content });
    }
  }
  const tools = p.tools
    .filter((t) => p.allowedTools?.includes(t.surfaceName) ?? true)
    .map((t) => ({
      name: t.surfaceName,
      description: t.description,
      // The Messages rendering's rule (T101e, ADR-418), written here since the renderers' is private: a top-level allOf, anyOf or oneOf left out.
      input_schema:
        "schema" in t.input
          ? Object.fromEntries(
              Object.entries(t.input.schema).filter(
                ([k]) => !["allOf", "anyOf", "oneOf"].includes(k),
              ),
            )
          : undefined,
    }));
  return { system: p.system, messages, ...(tools.length > 0 ? { tools } : {}) };
}

describe("every composed call at revision 2, read back (AC2)", () => {
  it("records each main and summariser call at revision 2, read back and rebuilt from the ledger alone as the body sent", async () => {
    const k = await flowWorld("recorded-rebuild");
    const r = await flowRun(k, 64, SUMMARISED, TALKING);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const requested = ofKind(r.events, "model.call.requested");
    const purposes = requested.map((e) => payload(e).purpose);
    const summary = purposes.indexOf("compaction");
    // The summariser's call between two main steps.
    expect([summary > 0, purposes.lastIndexOf("main") > summary]).toEqual([true, true]);
    expect(requested).toHaveLength(k.bodies.length);
    for (const [i, e] of requested.entries()) {
      expect([e.schema.id, check(REQUESTED_2, JSON.parse(JSON.stringify(e.payload))).ok]).toEqual([
        "heniochos/model/call-requested@2",
        true,
      ]);
      const back = await readRequest(readerOf(k) as never, e);
      const parts = back.ok ? requestParts(back.value.chunks, back.value.allowedTools) : back;
      if (!back.ok || !parts.ok) {
        throw new Error(JSON.stringify(back.ok ? parts : back));
      }
      const body = JSON.parse(text.decode(k.bodies[i])) as Record<string, unknown>;
      // The system text, each message block for block, and the tools sent, from the ledger alone.
      expect(asBody(parts.value)).toEqual({
        system: body.system,
        messages: body.messages,
        ...(body.tools ? { tools: body.tools } : {}),
      });
      expect(back.value.record.need).toBe(i === summary ? "summarize" : "full");
      if (i === summary) {
        expect([back.value.allowedTools, body.tools, body.tool_choice]).toEqual([
          [],
          undefined,
          undefined,
        ]);
      }
      // The body sent resolves byte for byte from the call's flow fact, the last before its record.
      expect(await sentOf(k, r.events, e)).toEqual(k.bodies[i]);
    }
  });
});

describe("the digests and the seam with the request decision (AC3)", () => {
  it("keys each request, lists its segments' chunks, recomputes its assembly and structural chunks, commits them with the record, and binds each decision to the body sent", async () => {
    const k = await flowWorld("recorded-digests");
    // Before each record's group: neither its manifest nor its assembly is in the store yet.
    const early: boolean[] = [];
    const r = await flowRun(k, 65, SUMMARISED, {
      ...TALKING,
      edit: (q, d) => [
        q,
        writersWith(d, async (group) => {
          for (const draft of group.filter((x) => x.kind === "model.call.requested")) {
            const p = draft.payload as Record2;
            early.push(
              (await bytesOf(k, p.request)) !== undefined ||
                (await bytesOf(k, p.assembly)) !== undefined,
            );
          }
          return "append" as const;
        }),
      ],
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const requested = ofKind(r.events, "model.call.requested");
    expect(early).toEqual(requested.map(() => false));
    const decided = r.events.filter(isRequestDecision).map(requestOf);
    for (const [i, e] of requested.entries()) {
      const p = payload(e);
      expect(p.request.digest).toMatch(/^hmac-sha256:/u);
      const assembly = (await bytesOf(k, p.assembly)) as Uint8Array;
      const stored = JSON.parse(text.decode(assembly)) as {
        segments: { class: string; chunk: string }[];
      };
      expect([
        `sha256:${createHash("sha256").update(assembly).digest("hex")}`,
        valueOf(digest(stored)),
      ]).toEqual([p.assembly.digest, p.assembly.digest]);
      const manifest = JSON.parse(text.decode(await bytesOf(k, p.request))) as {
        chunks: { digest: string; byteLength: number }[];
      };
      expect(manifest.chunks).toHaveLength(stored.segments.length);
      for (const [at, s] of stored.segments.entries()) {
        const listed = manifest.chunks[at] as { digest: string; byteLength: number };
        if (s.class === "content") {
          expect(listed.digest).toBe(s.chunk);
        } else {
          const bytes = await bytesOf(k, { ...p.request, ...listed });
          const value = JSON.parse(text.decode(bytes)) as unknown;
          expect(valueOf(digest(value))).toBe(s.chunk);
        }
      }
      // The call's decision binds its flow fact's body, whose bytes the transport sent.
      expect(decided).toContainEqual({
        call: p.call,
        attempt: p.attempt,
        digest: bodyOf(r.events, e),
      });
      expect(await sentOf(k, r.events, e)).toEqual(k.bodies[i]);
    }
    expect(decided).toHaveLength(requested.length);
  });

  it("gives a retried attempt its own record, assembly, flow fact and decision, binding its own body", async () => {
    const k = await flowWorld("recorded-retried");
    const r = await runScripted(
      k,
      66,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        { blocks: [{ text: "Too long." }], stop: "model_context_window_exceeded" },
      ],
      {
        backend: TALKING.backend,
        host: TALKING.host,
        seams: { model: TALKING.seams.model },
      },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    expect(ofKind(events, "kernel.retry.scheduled").map((e) => payloadOf(e).errorClass)).toEqual([
      "context_overflow",
    ]);
    const requested = ofKind(events, "model.call.requested");
    const retried = requested.find((e) => payload(e).attempt === 2) as EventEnvelope;
    const both = requested.filter((e) => payload(e).call === payload(retried).call);
    expect(both.map((e) => [e.schema.id, payload(e).attempt])).toEqual([
      ["heniochos/model/call-requested@2", 1],
      ["heniochos/model/call-requested@2", 2],
    ]);
    // Each attempt reads back from its own record, after its own flow fact, under its own decision.
    const [first, second] = both as [EventEnvelope, EventEnvelope];
    expect((factOf(events, second)?.seq ?? 0) > first.seq).toBe(true);
    for (const e of both) {
      const back = await readRequest(readerOf(k) as never, e);
      expect(back.ok && back.value.from.seq).toBe(e.seq);
      const decisions = events
        .filter(isRequestDecision)
        .map(requestOf)
        .filter((d) => d.call === payload(e).call && d.attempt === payload(e).attempt);
      expect(decisions).toEqual([
        { call: payload(e).call, attempt: payload(e).attempt, digest: bodyOf(events, e) },
      ]);
      expect(await sentOf(k, events, e)).toEqual(k.bodies[requested.indexOf(e)]);
    }
  });
});

describe("the prior and the prefix rule (AC4; REQ-KRN-503, -505, REQ-POS-324)", () => {
  it("records each full request's reuse of the run's previous full request, and the prefix check finds nothing", async () => {
    const k = await flowWorld("recorded-prefix");
    const r = await flowRun(k, 67, SUMMARISED, TALKING);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const requests = await readAll(k, r.events);
    const full = requests.filter((q) => q.record.need === "full");
    expect(full.length).toBeGreaterThan(3);
    expect(full.map((q) => q.record.prefixReuse)).toEqual([
      undefined,
      ...full.slice(0, -1).map((q) => ({
        from: q.from,
        chunks: q.record.boundaries.context,
        renderMismatch: false,
      })),
    ]);
    expect(checkPrefixStability(requests, r.events)).toEqual([]);
  });
});

describe("chunk reuse, only its own run's (AC5; REQ-KRN-507)", () => {
  it("reuses no other run's request: a run's first request records no reuse, and every reuse names its own run", async () => {
    const k = await flowWorld("recorded-two-runs");
    const [a, b] = await twoRuns(k, 68);
    expect([a?.outcome, b?.outcome]).toMatchObject([{ kind: "completed" }, { kind: "completed" }]);
    expect(a?.reuse).toEqual([undefined]);
    expect(b?.reuse).toHaveLength(2);
    expect(b?.reuse[0]).toBeUndefined();
    expect(b?.reuse[1]).toMatchObject({ from: { run: { run: b?.run } }, renderMismatch: false });
  });
});
