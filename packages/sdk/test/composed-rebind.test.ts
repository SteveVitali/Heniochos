import "./no-network.js";
// T94n.1 deliverable 4, the resumed run's rebind (D-T70-8's rebind clause; REQ-SEC-702, -704, -705;
// ADR-336, replacing ADR-326 decision 7), after an engine restart over SQLite: a fresh composition takes
// the run over, and `finish` re-admits its committed flow facts in record order before its first request.
// Each root is bound from its sealed label, then recovered; each derivation and context is derived again
// over its rebound inputs, so the next context takes the rebound prior, each model turn's segment its own
// call's fact, and no ref is bound twice. A source whose erasure scope reads erased refuses the resume.
import { type ContentRef, type EventEnvelope, type RunRef, ok } from "@heniochos/contracts";
import { SUMMARY_TEMPLATE, readRequest } from "@heniochos/context";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type Composed, MODEL, eventsOf, ofKind } from "./composed-support.js";
import { call, talk, windowed } from "./flow-support.js";
import { evictedAfter, resumedBy } from "./recovery-support.js";
import { bodyOf, isRequestDecision, requestOf } from "./request-check-support.js";

const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
const FLOW = new Set(["flow.label.bound", "flow.derivation.recorded", "flow.context.bound"]);
type Labeled = { readonly content: ContentRef; readonly label: ContentRef };
type Flowed = {
  readonly transform?: string;
  readonly labeled?: Labeled;
  readonly derived?: Labeled;
  readonly inputs?: readonly Labeled[];
  readonly prior?: Labeled;
};
const flowOf = (e: EventEnvelope) => e.payload as Flowed;
const made = (e: EventEnvelope) => (flowOf(e).labeled ?? flowOf(e).derived) as Labeled;
const digest = (l: Labeled | undefined) => l?.label.digest;
/** The run's model with a window its chain reaches, and a summariser. */
const windowedSeams = (d: ComposedRunDeps): ComposedRunDeps => ({
  ...d,
  seams: {
    ...d.seams,
    model: { endpoint: MODEL.endpoint, capabilities: windowed(30_000) },
    summariser: { role: "summariser" },
  },
});
/** A sealed label, read from the store. */
async function labelOf(k: Composed, ref: ContentRef | undefined): Promise<Record<string, unknown>> {
  const store = k.c.store();
  const got = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
  expect(got).toMatchObject({ state: "ok" });
  return JSON.parse(new TextDecoder().decode((got as { bytes: Uint8Array }).bytes)) as never;
}
/** The rebind's records: the flow records that follow the takeover's own, before the kernel's first. */
function rebound(events: readonly EventEnvelope[]): {
  readonly before: EventEnvelope[];
  readonly rebind: EventEnvelope[];
  readonly next: EventEnvelope[];
} {
  const taken = events.findIndex((e) => e.kind === "ledger.run.resumed");
  const from = events.findIndex((e, i) => i > taken && FLOW.has(e.kind));
  const to = events.findIndex((e, i) => i > from && !FLOW.has(e.kind));
  const sent = events.findIndex((e, i) => i > to && e.kind === "model.call.requested");
  return {
    before: events.slice(0, taken).filter((e) => FLOW.has(e.kind)),
    rebind: events.slice(from, to),
    next: events.slice(to, sent).filter((e) => FLOW.has(e.kind)),
  };
}

describe("the resumed run's rebind (AC4; REQ-SEC-702, -704, -705)", () => {
  it("rebinds the prior with its readers and edges, derives each turn from its own call's fact, and binds no ref twice", async () => {
    // Stopped as its next model request is sent, after three model calls and the summariser's.
    const s = await evictedAfter(
      "rebind-prior",
      99,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
        [{ text: SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n") }],
      ],
      {
        backend: {
          programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
        },
        host: { programs: TALK },
        edit: (q, d) => [q, windowedSeams(d)],
      },
    );
    const r = await resumedBy(s, [], { deps: windowedSeams });
    expect(r.exit).toMatchObject({ outcome: { kind: "completed" } });
    const { before, rebind, next } = rebound(r.events);
    expect(ofKind(before, "flow.derivation.recorded").map((e) => flowOf(e).transform)).toContain(
      "compaction",
    );
    // Each root bound from its sealed label, then recovered, keeping its source, readers, integrity,
    // coverage and provenance; each original label read as its rebound fact's.
    const as = new Map<string | undefined, string | undefined>();
    const roots = ofKind(before, "flow.label.bound");
    expect(ofKind(rebind, "flow.label.bound")).toHaveLength(roots.length);
    for (const root of roots) {
      const at = rebind.findIndex(
        (e) =>
          e.kind === "flow.label.bound" &&
          made(e).content.digest === made(root).content.digest &&
          (e.payload as { source: string }).source === (root.payload as { source: string }).source,
      );
      const recovered = rebind[at + 1] as EventEnvelope;
      expect([flowOf(recovered).transform, digest(flowOf(recovered).inputs?.[0])]).toEqual([
        "recovery",
        digest(made(rebind[at] as EventEnvelope)),
      ]);
      const [was, now] = [
        await labelOf(r.k, made(root).label),
        await labelOf(r.k, made(rebind[at] as EventEnvelope).label),
      ];
      const kept = (l: Record<string, unknown>) => [
        l.integrity,
        l.coverage,
        l.readers,
        (l.sources as { provenance: ContentRef }[]).map((x) => x.provenance.digest),
      ];
      expect(kept(now)).toEqual(kept(was));
      as.set(digest(made(root)), digest(made(recovered)));
    }
    // Each derivation and context again, in record order, over the rebound facts of its own inputs and
    // prior: each model turn from its own call's, each summary from the latest, as on the fresh run.
    const derived = before.filter((e) => e.kind !== "flow.label.bound");
    const again = rebind.filter(
      (e) => e.kind !== "flow.label.bound" && flowOf(e).transform !== "recovery",
    );
    expect(again.map((e) => [e.kind, flowOf(e).transform, made(e).content.digest])).toEqual(
      derived.map((e) => [e.kind, flowOf(e).transform, made(e).content.digest]),
    );
    for (const [i, e] of derived.entries()) {
      const twin = again[i] as EventEnvelope;
      expect([flowOf(twin).inputs?.map(digest), digest(flowOf(twin).prior)]).toEqual([
        flowOf(e).inputs?.map((x) => as.get(digest(x))),
        flowOf(e).prior && as.get(digest(flowOf(e).prior)),
      ]);
      // A sealed label is content-addressed: two facts with one label are rebound to one label.
      expect(as.get(digest(made(e))) ?? digest(made(twin))).toBe(digest(made(twin)));
      as.set(digest(made(e)), digest(made(twin)));
    }
    // The first resumed request takes the rebound prior and binds no ref the rebind bound.
    const [context] = ofKind(next, "flow.context.bound");
    const latest = ofKind(rebind, "flow.context.bound").at(-1) as EventEnvelope;
    expect(digest(flowOf(context as EventEnvelope).prior)).toBe(digest(made(latest)));
    const owned = (e: EventEnvelope) =>
      e.kind === "flow.label.bound" ||
      ["model-output", "compaction"].includes(flowOf(e).transform ?? "");
    const bound = new Set(rebind.filter(owned).map((e) => made(e).content.digest));
    expect(next.filter(owned).filter((e) => bound.has(made(e).content.digest))).toEqual([]);
  });

  it("reuses the last full request before the stop by reference at the resumed run's first request (T94n.6 AC5; REQ-KRN-507, REQ-RUN-219)", async () => {
    // Stopped as its next main request is sent, its revision-2 record committed, after three main calls
    // and the summariser's: each command dispatched and settled, the sandbox's probe recorded.
    const s = await evictedAfter(
      "rebind-reuse",
      98,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
        [{ text: SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n") }],
      ],
      {
        backend: {
          programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
        },
        host: { programs: TALK },
        edit: (q, d) => [q, windowedSeams(d)],
      },
    );
    expect(s.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
    const run = s.request.run as RunRef;
    const stopped = await eventsOf(s.k, run);
    const count = (kind: string) => ofKind(stopped, kind).length;
    expect(["effects.effect.dispatched", "effects.effect.settled"].map(count)).toEqual([3, 3]);
    expect(count("sandbox.probe.recorded")).toBeGreaterThan(0);
    // The last full request recorded before the stop, read back, and its listed chunks, each stored then.
    const read = async (k: Composed, e: EventEnvelope) => {
      const store = k.c.store();
      const back = store.ok ? await readRequest(store.value.ledger.reader as never, e) : undefined;
      if (!back?.ok) {
        throw new Error("the request does not read back");
      }
      const request = (e.payload as { request: ContentRef }).request;
      const { chunks } = (await labelOf(k, request)) as { chunks: { digest: string }[] };
      return { ...back.value, request, chunks };
    };
    const prior = await read(s.k, ofKind(stopped, "model.call.requested").at(-1) as EventEnvelope);
    const n = prior.record.boundaries.context;
    expect([prior.record.need, n > 0]).toEqual(["full", true]);
    const stored = s.k.c.store();
    for (const c of prior.chunks.slice(0, n)) {
      const got = stored.ok
        ? await stored.value.ledger.reader.content({ ...prior.request, ...c } as never)
        : undefined;
      expect(got?.state).toBe("ok");
    }
    const r = await resumedBy(s, [], { deps: windowedSeams });
    expect(r.exit).toMatchObject({ outcome: { kind: "completed" } });
    const taken = r.events.find((e) => e.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const first = r.events.find((e) => e.seq > taken && e.kind === "model.call.requested");
    const now = await read(r.k, first as EventEnvelope);
    // Its stable and context chunks by reference, the same digests listed: no blob stored for them again.
    expect(now.record.prefixReuse).toEqual({ from: prior.from, chunks: n, renderMismatch: false });
    expect(now.chunks.slice(0, n)).toEqual(prior.chunks.slice(0, n));
    // Its flow fact joins its call: the resumed request's decision names that fact's body.
    const { call: c, attempt } = first?.payload as { call: number; attempt: number };
    expect(r.events.filter(isRequestDecision).map(requestOf)).toContainEqual({
      call: c,
      attempt,
      digest: bodyOf(r.events, first as EventEnvelope),
    });
  });

  it("refuses a resume whose source reads erased source_erased at the root's recover: nothing sent, the lease released, the run left open", async () => {
    const s = await evictedAfter("rebind-erased", 89, [
      [call("shell", "toolu_1", { argv: [TALK[0]] })],
    ]);
    const run = s.request.run as RunRef;
    const before = await eventsOf(s.k, run);
    // The run's own erasure scope, which every provenance it captured names.
    const { origin, erasureScope, epoch } = made(
      ofKind(before, "flow.label.bound")[0] as EventEnvelope,
    ).content;
    const r = await resumedBy(s, [], {
      deps: (d) => erasedAfterGate(d, { scope: { scope: origin, erasureScope }, epoch }),
    });
    expect(r.exit).toMatchObject({ kind: "resume_refused", refusal: { code: "source_erased" } });
    const since = r.events.slice(before.length);
    expect(since[0]?.kind).toBe("ledger.run.resumed");
    expect(since.map((e) => e.kind)).not.toContain("model.call.requested");
    expect(ofKind(since, "flow.context.bound")).toEqual([]);
    expect(since.some((e) => /^ledger\.run\.(completed|failed|cancelled)$/u.test(e.kind))).toBe(
      false,
    );
    // The lease was released: the next takeover, with the scope readable, reads `released` and runs.
    const again = await resumedBy(s, [], { after: r.k });
    expect(
      ofKind(again.events, "ledger.run.resumed").map(
        (e) => (e.payload as { reason: string }).reason,
      ),
    ).toEqual(["released", "released"]);
    expect(again.exit).toMatchObject({ outcome: { kind: "completed" } });
  });
});

/**
 * `d` whose store's system stream, once the resume's broker connects (after the generation gate has read
 * it), also reads `erasure` applied, as if it was applied between the gate and the rebind. The scope's
 * content stays readable, so only a source's currency reads erased.
 */
function erasedAfterGate(
  d: ComposedRunDeps,
  erasure: { readonly scope: object; readonly epoch: number },
): ComposedRunDeps {
  let armed = false;
  const applied = {
    kind: "ledger.erasure.applied",
    seq: Number.MAX_SAFE_INTEGER,
    payload: { ...erasure, state: "applied" },
  } as unknown as EventEnvelope;
  return {
    ...d,
    composition: {
      ...d.composition,
      egress: (start, deps) => ((armed = true), d.composition.egress(start, deps)),
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const { reader } = s.value.ledger;
        const stream = async function* (...a: Parameters<typeof reader.stream>) {
          yield* reader.stream(...a);
          const [ref] = a as unknown as [{ kind: string; ref: { stream?: string } }];
          if (armed && ref.kind === "control" && ref.ref.stream === "maintenance") {
            yield applied;
          }
        };
        const wrapped = new Proxy(reader, {
          get: (t, key) => (key === "stream" ? stream : bound(t, key)),
        });
        return ok({
          ...s.value,
          ledger: new Proxy(s.value.ledger, {
            get: (t, key) => (key === "reader" ? wrapped : bound(t, key)),
          }),
        });
      },
    },
  };
}
const bound = (t: object, key: string | symbol) => {
  const v: unknown = Reflect.get(t, key, t);
  return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
};
