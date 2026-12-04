import "./no-network.js";
// T94g.1 (ADR-310) on the composed run over SQLite, with T94e's scripted exchanges under the run's route
// base: the projection over the plan's assembler, each earlier step's text, calls and answers in the body
// the model receives (deliverable 7), the kernel's own rejections recorded through the plane's
// `rejected`, the chain and the state port bound from the plan (deliverable 4), and the `context`
// producer. Fake credentials only; every root is temporary; no real sandbox-exec.
import { type EventEnvelope, type RunRef, err, refusal } from "@heniochos/contracts";
import { createGovernance } from "@heniochos/ledger";
import { SUMMARY_TEMPLATE, foldLineage } from "@heniochos/context";
import {
  ABLATE_COMPACTION,
  referenceCodingDefinition,
  resumeComposedRun,
  startComposedRun,
} from "@heniochos/sdk";
import { afterAll, describe, expect, it } from "vitest";
import {
  BIG,
  type Block,
  CAPABILITIES,
  CHECK,
  type Composed,
  MODEL,
  ROUTE_PATH,
  backend,
  bodyTurns,
  composed,
  depsOf,
  eventsOf,
  exchange,
  install,
  ofKind,
  requestOf,
  resultsOf,
  runOf,
  runScripted,
  type ScriptOptions,
  seamsFor,
} from "./composed-support.js";

const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const call = (tool: string, id: string, input: object): Block => ({ tool, id, input });
const TASK = "Fix the failing test in src/a.txt.";
const worlds: Composed[] = [];
afterAll(() => void worlds.splice(0));
async function world(label: string): Promise<Composed> {
  const k = await composed(label);
  install(k.w, kinds);
  worlds.push(k);
  return k;
}
/** The run's spec with a task, as a principal gives one. */
const tasked: ScriptOptions["edit"] = (request, deps) => [
  { ...request, spec: { ...request.spec, task: { parts: [{ kind: "text", text: TASK }] } } },
  deps,
];
/** Each block of request `i`'s body, in order, across its messages. */
const blocksOf = (k: Composed, i: number) => bodyTurns(k, i).flatMap((m) => m.blocks);
const kindsOf = (events: readonly EventEnvelope[] | undefined) => (events ?? []).map((e) => e.kind);

describe("the composed run's message projection and earlier steps (AC2, AC7)", () => {
  it("sends each earlier step's text, calls and answers, a rejected call's typed error among them, each on its call's id", async () => {
    const k = await world("context-steps");
    const r = await runScripted(
      k,
      70,
      [
        [
          { text: "Reading the file." },
          call("read", "toolu_1", { path: "src/a.txt" }),
          call("no_such_tool", "toolu_2", {}),
        ],
      ],
      { edit: tasked, backend: { files: { "src/a.txt": "a\n" } } },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const blocks = blocksOf(k, 1);
    expect(blocks.some((b) => b.includes(TASK))).toBe(true);
    const at = blocks.indexOf("text Reading the file.");
    expect(blocks.slice(at, at + 3)).toEqual([
      "text Reading the file.",
      "use toolu_1 read",
      "use toolu_2 no_such_tool",
    ]);
    const results = resultsOf(k, 1);
    expect(results[0]).toMatch(/^result toolu_1: /u);
    expect(results[1]).toMatch(/^result toolu_2 error: \{.*"rejection":"unknown_tool"/u);
    // Read back from the ledger: the P-transcript's items are the answers the body carries.
    const items = foldLineage(r.events ?? []).transcript.items;
    expect(items.filter((i) => i.role === "tool").map((i) => i.answer?.kind ?? i.source)).toEqual(
      expect.arrayContaining(["tool", "rejected"]),
    );
  });

  it("records each call the kernel rejects itself through the plane's rejected, and answers it on its call's id", async () => {
    const k = await world("context-rejected");
    const cases: [string, Parameters<typeof runScripted>[2][number], ScriptOptions][] = [
      ["unparseable", [{ tool: "read", id: "toolu_1", json: '{"path":' }], {}],
      [
        "truncated_arguments",
        { blocks: [call("read", "toolu_1", { path: "src/a.txt" })], stop: "max_tokens" },
        {},
      ],
      [
        "unknown_tool",
        [call("write", "toolu_1", { path: "n.txt", content: "n\n" })],
        { edit: (q, d) => [{ ...q, mode: "read-only" }, d] },
      ],
    ];
    for (const [i, [rejection, turn, o]] of cases.entries()) {
      const from = k.bodies.length;
      const r = await runScripted(k, 71 + i, [turn], {
        ...o,
        backend: { files: { "src/a.txt": "a\n" } },
      });
      expect(r.exit?.outcome, rejection).toMatchObject({ kind: "completed" });
      const recorded = ofKind(r.events ?? [], "tools.call.rejected").map(
        (e) => (e.payload as { rejection: string }).rejection,
      );
      expect(recorded, rejection).toEqual([rejection]);
      expect(blocksOf(k, from + 1), rejection).toContain(
        "use toolu_1 read".replace("read", rejection === "unknown_tool" ? "write" : "read"),
      );
      const [result] = resultsOf(k, from + 1);
      expect(result, rejection).toMatch(new RegExp(`^result toolu_1 error: .*"${rejection}"`, "u"));
    }
  });

  it("sends a failed validation's settle as the user's text, unpaired, and the request passes the wire check", async () => {
    const k = await world("context-validation");
    let round = 0;
    // The test command fails its first round (exit 1, one failed assertion) and passes its second.
    const check = async () => {
      round += 1;
      const failed = round === 1 ? 1 : 0;
      return {
        kind: "completed",
        completion: {
          environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
          exit: { kind: "code", code: failed },
          ms: 1,
        },
        stdout: new Blob([`${JSON.stringify({ executed: 1, failed })}\n`]).stream(),
        stderr: new Blob([]).stream(),
      };
    };
    const r = await runScripted(k, 74, [], { backend: { programs: { [CHECK]: check as never } } });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(k.bodies.length).toBeGreaterThan(1);
    expect(resultsOf(k, 1)).toEqual([]);
    expect(blocksOf(k, 1).some((b) => b.startsWith("text ") && b.includes('"failed":1'))).toBe(
      true,
    );
  });
});

/** A program whose output is `n` characters of `c`, as a command's stdout. */
const talk = (n: number, c: string) => async (): Promise<unknown> => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([c.repeat(n)]).stream(),
  stderr: new Blob([]).stream(),
});
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
/** The summariser's reply on the template: each heading, then a line. */
const ON_TEMPLATE = SUMMARY_TEMPLATE.headings.map((h) => `## ${h}\nThe span's ${h}.`).join("\n");
/** The model's capability record with a stated window, so the chain's threshold is reachable. */
const windowed = (tokens: number) =>
  [
    {
      ...(CAPABILITIES as object),
      limits: { contextTokens: tokens, maxOutputTokens: 256 },
    },
  ] as never;
const compacting = (
  o: { readonly summariser?: boolean; readonly window?: number } = {},
): ScriptOptions =>
  ({
    backend: {
      programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
    },
    host: { programs: TALK },
    seams: {
      model: { endpoint: MODEL.endpoint, capabilities: windowed(o.window ?? 30_000) },
      ...(o.summariser === false ? {} : { summariser: { role: "summariser" } }),
    },
  }) as ScriptOptions;

describe("the chain and the state port bound from the plan (AC4)", () => {
  it("summarises at the trigger with no fallback, the summariser's request passing the wire check, the next body holding the head", async () => {
    const k = await world("context-summary");
    const r = await runScripted(
      k,
      80,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
        [{ text: ON_TEMPLATE }],
      ],
      compacting(),
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const [record] = ofKind(r.events ?? [], "context.compaction.recorded");
    const body = record?.payload as {
      directive: object;
      outcome: string;
      fallback?: string;
      summary?: { attempts: number };
    };
    expect([body.directive, body.outcome, body.fallback, body.summary?.attempts]).toEqual([
      { kind: "compact", reason: "threshold", implicit: true },
      "applied",
      undefined,
      1,
    ]);
    // The record commits before the next main request, under `compact`'s instance (ADR-309 decision 10).
    const seqOf = (kind: string, n: number) => ofKind(r.events ?? [], kind)[n]?.seq ?? 0;
    expect(record && record.seq < seqOf("model.call.requested", 4)).toBe(true);
    const compact = r.started?.producers.find((p) => p.part === "context");
    expect([compact?.instance !== undefined, record?.producer]).toEqual([true, compact]);
    // The call ordinals: the summariser's call takes its own between two main calls (ADR-309 decision 6).
    const purposes = ofKind(r.events ?? [], "model.call.requested").map(
      (e) => (e.payload as { call: number; purpose: string }).purpose,
    );
    expect(purposes).toEqual(["main", "main", "main", "compaction", "main"]);
    // The summariser's request carries no tool definitions and no tool choice, and it was sent.
    const sent = JSON.parse(new TextDecoder().decode(k.bodies[3])) as Record<string, unknown>;
    expect(["tools" in sent, "tool_choice" in sent]).toEqual([false, false]);
    expect(blocksOf(k, 3).filter((b) => b.startsWith("use "))).toEqual([
      "use toolu_1 shell",
      "use toolu_2 shell",
    ]);
    // The next main body holds the head's text, then the kept turn paired.
    const next = blocksOf(k, 4);
    expect(next.some((b) => b.startsWith(`text ## ${SUMMARY_TEMPLATE.headings[0]}`))).toBe(true);
    expect(next.slice(-2)).toEqual([
      "use toolu_3 shell",
      expect.stringMatching(/^result toolu_3: "c/u),
    ]);
    // The two response forms (ADR-310): the summariser's is its text, a main call's the stored turn.
    const store = k.c.store();
    const responses = await Promise.all(
      ofKind(r.events ?? [], "model.call.completed").map(async (e) => {
        const ref = (e.payload as { response: unknown }).response;
        const read = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
        return read?.state === "ok" ? new TextDecoder().decode(read.bytes) : "";
      }),
    );
    expect(responses[3]?.startsWith(`## ${SUMMARY_TEMPLATE.headings[0]}`)).toBe(true);
    // The main call after the summariser's is keyed by its own ordinal: its response is the stored turn.
    expect(JSON.parse(responses[4] ?? "{}")).toMatchObject({ v: "heniochos/model/response@1" });
    expect(JSON.parse(responses[0] ?? "{}")).toMatchObject({
      v: "heniochos/model/response@1",
      role: "assistant",
      content: [{ type: "tool_call", call: "toolu_1", name: "shell" }],
    });
  });

  it("keys the state check on the kernel's call ordinal when a refused summariser reservation skips one", async () => {
    const k = await world("context-skipped");
    const d = referenceCodingDefinition({ model: MODEL });
    // Three model calls: the summariser's reservation, the fourth, is refused and the compaction evicts.
    const capped = {
      ...d,
      plan: {
        ...d.plan,
        bindings: {
          ...d.plan.bindings,
          envelope: { profile: "default@1", set: { budget: { model_calls: 3 } } },
        },
      },
    } as typeof d;
    install(
      k.w,
      capped.plan.components.map((c) => c.declaration.kind),
    );
    const r = await runScripted(
      k,
      79,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        [call("shell", "toolu_3", { argv: [TALK[2]] })],
      ],
      { ...compacting(), definition: capped },
    );
    const [record] = ofKind(r.events ?? [], "context.compaction.recorded");
    const body = record?.payload as { outcome: string; model?: object; summary?: object };
    expect([body.outcome, body.model !== undefined, body.summary]).toEqual([
      "applied",
      true,
      undefined,
    ]);
    // INV-K2-1 held for call 5, which the lineage cannot give: the run ends on the guard's ceiling.
    expect(r.exit?.outcome).toMatchObject({ kind: "budget_exhausted" });
  });

  it("answers an overflow with a model-free compaction and a retried step", async () => {
    const k = await world("context-overflow");
    const r = await runScripted(
      k,
      81,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
        { blocks: [{ text: "Too long." }], stop: "model_context_window_exceeded" },
      ],
      compacting({ summariser: false }),
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const records = ofKind(r.events ?? [], "context.compaction.recorded").map(
      (e) => e.payload as { directive: { reason: string }; outcome: string },
    );
    expect(records.map((b) => [b.directive.reason, b.outcome])).toEqual([["overflow", "applied"]]);
    const retries = ofKind(r.events ?? [], "kernel.retry.scheduled").map(
      (e) => (e.payload as { errorClass: string }).errorClass,
    );
    expect(retries).toEqual(["context_overflow"]);
    // The retry withdraws the overflow's response (ADR-337): the retried attempt's request (the
    // fourth) no longer carries it.
    expect(blocksOf(k, 3).filter((b) => b.includes("Too long."))).toEqual([]);
    // The retried attempt (purpose `retry`) keeps its call's first purpose: its response is the stored turn.
    const store = k.c.store();
    const last = ofKind(r.events ?? [], "model.call.completed").at(-1);
    const ref = (last?.payload as { response: unknown } | undefined)?.response;
    const read = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
    expect(read?.state === "ok" && new TextDecoder().decode(read.bytes)).toContain(
      '"v":"heniochos/model/response@1"',
    );
  });

  it("ends a run past maxCompactionsPerTurn failed/context_overflow with errorClass compaction_limit", async () => {
    const k = await world("context-limit");
    const turns = [0, 1, 2, 0, 1, 2, 0, 1].map((t, i) => [
      call("shell", `toolu_${String(i + 1)}`, { argv: [TALK[t] as string] }),
    ]);
    const r = await runScripted(k, 82, turns, compacting({ summariser: false }));
    expect(r.exit?.outcome).toMatchObject({
      kind: "failed",
      reason: "context_overflow",
      errorClass: "compaction_limit",
    });
  });

  it("reports a threshold knob no request of the run can reach as dormant", async () => {
    const k = await world("context-dormant");
    const d = referenceCodingDefinition({ model: MODEL });
    const capped = {
      ...d,
      plan: {
        ...d.plan,
        bindings: {
          ...d.plan.bindings,
          envelope: { profile: "default@1", set: { budget: { input_tokens: 1_000 } } },
        },
      },
    } as typeof d;
    const reach = await runScripted(k, 83, [], compacting());
    const dormant = await runScripted(k, 84, [], { ...compacting(), definition: capped });
    expect(reach.started?.dormant).toEqual([]);
    expect(dormant.started?.dormant.map((x) => x.knob)).toEqual(
      expect.arrayContaining(["triggerFractionOfWindow"]),
    );
  });

  it("ends the run failed/seam_fault with seam compaction when a member throws", async () => {
    const k = await world("context-fault");
    const MARK = "FAULT-MARKER";
    const r = await runScripted(
      k,
      85,
      [[{ text: MARK }, call("read", "toolu_1", { path: "src/a.txt" })]],
      {
        backend: { files: { "src/a.txt": "a\n" } },
        // The store's content read throws on the stored turn that holds the marker: `observe` reads it.
        edit: (q, d) => [
          q,
          {
            ...d,
            composition: {
              ...d.composition,
              store: () => {
                const live = d.composition.store();
                if (!live.ok) {
                  return live;
                }
                const reader = new Proxy(live.value.ledger.reader, {
                  get: (t, key) =>
                    key === "content"
                      ? async (...a: Parameters<typeof t.content>) => {
                          const read = await t.content(...a);
                          if (
                            read.state === "ok" &&
                            new TextDecoder().decode(read.bytes).includes(MARK)
                          ) {
                            throw new Error("the stored turn does not read");
                          }
                          return read;
                        }
                      : (Reflect.get(t, key, t) as unknown),
                });
                const ledger = new Proxy(live.value.ledger, {
                  get: (t, key) =>
                    key === "reader" ? reader : (Reflect.get(t, key, t) as unknown),
                });
                return { ...live, value: { ...live.value, ledger } };
              },
            },
          },
        ],
      },
    );
    expect(r.exit?.outcome).toMatchObject({
      kind: "failed",
      reason: "seam_fault",
      seam: "compaction",
    });
  });
});

describe("the projection's commits (AC2)", () => {
  it("prints a spilled output's handle only after its binding commits", async () => {
    const k = await world("context-spill");
    const r = await runScripted(k, 86, [[call("shell", "toolu_1", { argv: [BIG] })]], {
      backend: {
        programs: {
          [BIG]: talk(40_000, "x") as never,
        },
      },
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const settle = ofKind(r.events ?? [], "effects.effect.settled").find(
      (e) => "spill" in (e.payload as object),
    );
    const next = ofKind(r.events ?? [], "model.call.requested")[1];
    expect(settle && next && settle.seq < next.seq).toBe(true);
    expect(resultsOf(k, 1).some((l) => /out:1(?!\d)/u.test(l))).toBe(true);
  });

  it("commits a placeholder's edit before the request that renders it", async () => {
    const k = await world("context-edit");
    let n = 0;
    k.before = async () => {
      n += 1;
      if (n === 2) {
        await redactFirst(k, runOf(87));
      }
    };
    const r = await runScripted(
      k,
      87,
      [
        [call("shell", "toolu_1", { argv: [TALK[0]] })],
        [call("shell", "toolu_2", { argv: [TALK[1]] })],
      ],
      compacting({ summariser: false, window: 200_000 }),
    );
    k.before = undefined;
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const edit = ofKind(r.events ?? [], "context.edit.recorded")[0];
    const third = ofKind(r.events ?? [], "model.call.requested")[2];
    expect(edit && third && edit.seq < third.seq).toBe(true);
    expect(edit?.producer.part).toBe("context");
    expect(resultsOf(k, 2)[0]).toBe(
      "result toolu_1: [placeholder reason=content_state state=redacted]",
    );
  });
});

/** Redacts `run`'s first tool output through the store's governance, as a principal's redaction does. */
async function redactFirst(k: Composed, run: RunRef): Promise<void> {
  const at = ofKind(await eventsOf(k, run), "effects.effect.settled")[0];
  const store = k.c.store();
  const keystore = k.c.keystore();
  if (!at || !store.ok || !keystore.ok) {
    throw new Error("nothing to redact");
  }
  const governance = createGovernance(store.value.ledger, {
    keystore: keystore.value as never,
    erasureBody: () => err(refusal("unused", "the case erases nothing")),
  });
  const ref = (at.payload as { outcome: { result: { content: unknown } } }).outcome.result.content;
  const done = await governance.redact({
    target: { run, seq: at.seq, hash: at.hash },
    ref: ref as never,
    rule: "heniochos/redaction/test@1",
    by: "principal-1",
    // The whole output, as a principal's redaction of a tool result removes it.
    redactor: {
      redact: (bytes) => ({
        bytes: new TextEncoder().encode("[removed]"),
        losses: [{ at: 0, length: bytes.length, kind: "redacted" }] as never,
      }),
    },
  });
  if (!done.ok) {
    throw new Error(done.error.code);
  }
}

describe("the context producer on the header and the takeover (AC5's producers)", () => {
  for (const [cell, overlay] of [
    ["reference", undefined],
    ["A1", ABLATE_COMPACTION],
  ] as const) {
    it(`attributes the context plane's records alike on a fresh and a resumed ${cell} run`, async () => {
      const k = await world(`context-producers-${cell}`);
      const b = backend({
        programs: Object.fromEntries(
          TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")]),
        ) as never,
      });
      const definition = referenceCodingDefinition({ model: MODEL });
      const deps = depsOf(k, seamsFor({ history: [] }), b, { programs: TALK });
      const producerOf = async (run: RunRef) =>
        ofKind(await eventsOf(k, run), "context.compaction.recorded").map((e) => e.producer);
      // The first answer overflows the window: the chain records its model-free compaction under
      // the run's `context` producer, on a fresh run and on a run resumed from its store alone.
      const overflow = exchange(
        ROUTE_PATH,
        [{ text: "Too long." }],
        "model_context_window_exceeded",
      );
      const rest = [overflow, exchange(ROUTE_PATH), exchange(ROUTE_PATH)];
      const fresh = requestOf(k.w, cell === "A1" ? 88 : 89, definition, overlay);
      k.script(rest);
      const one = await startComposedRun(fresh, deps);
      expect(one.ok && (await one.value.handle.exit)).toMatchObject({ kind: "ended" });
      const a = await producerOf(fresh.run as RunRef);
      const stopped = requestOf(k.w, cell === "A1" ? 90 : 91, definition, overlay);
      k.script(rest);
      const two = await startComposedRun(stopped, deps);
      if (!two.ok) {
        throw new Error("the run did not start");
      }
      two.value.handle.stop("evicted");
      expect(await two.value.handle.exit).toMatchObject({ kind: "suspended" });
      k.script(rest);
      const resumed = await resumeComposedRun(stopped, deps);
      expect(resumed.ok && (await resumed.value.handle.exit)).toMatchObject({ kind: "ended" });
      const z = await producerOf(stopped.run as RunRef);
      expect(a).toHaveLength(1);
      expect(z).toEqual(a);
      expect(a[0]?.instance === undefined).toBe(cell === "A1");
    });
  }
});

export { refusal, kindsOf };
