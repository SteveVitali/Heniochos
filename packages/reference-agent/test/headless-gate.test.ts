import "./no-network.js";
// T96c AC1 (REQ-DX-316's C0 slice; ADR-378): the headless client's presentation gate.
// - **Over T95a.1's composed world,** presenting (`presenting.ts`: its conversation declares a final
//   output, so a completed run's result is a content reference), the real export: a `content:
//   "plaintext"` run under JSONL is exported to the engine's `presentation@1` destination after its
//   terminal record, T70 records the decision, and its bytes are written as `content` records; under
//   JSON, or by default, no export.
// - **Over a fixture run,** whose `content/export` the case answers itself, delivering its own chunks
//   to the engine's destination first: every answer that does not admit the bytes, a buffer past its
//   bound, a count that does not match, bytes that are not UTF-8, a chunk with no export in flight,
//   and a stop before or during the gate's writing, which the case fires through the client's own
//   triggers, never a signal to this process.
import { describe, expect, it } from "vitest";
import { contracts, type contractsEngine } from "@heniochos/sdk";
import {
  CLI_OUTPUT_RECORD,
  type CliRecord,
  HEADLESS_FLOWS,
  OUTPUT_BOUNDS,
  PRESENTATION_CODES,
  PRESENTATION_DESTINATION,
  type ReferenceEngine,
  commandTree,
  createPresentation,
  runHeadless,
} from "../src/index.js";
import { composedWorld, sessionOf } from "./composed-world.js";
import {
  COMPLETED,
  RUN,
  event,
  fixtureRun,
  instrumented,
  ioOf,
  stdin,
  triggers,
  writer,
} from "./headless-support.js";
import { PRESENTING, presented } from "./presenting.js";
import { SCOPE, steppedClock } from "./support.js";

const PROMPT = "Summarise the fixture repository, T96C-PROMPT-2e9d";
const ANSWER = presented("T96C-ANSWER-5b07, the fixture holds one file");
const argvOf = (format: "json" | "jsonl", content?: "plaintext") => [
  "run",
  "--definition",
  "conversation",
  "--prompt-file",
  "-",
  "--format",
  format,
  ...(content ? ["--content", content] : []),
];
const DECLARED = HEADLESS_FLOWS[0]?.methods ?? [];
type Reply = contractsEngine.EngineReply<contractsEngine.EngineMutationResult>;
const ofKind = <K extends CliRecord["kind"]>(records: readonly CliRecord[], kind: K) =>
  records.filter((r): r is Extract<CliRecord, { kind: K }> => r.kind === kind);
const invalid = (records: readonly CliRecord[]) =>
  records.filter((r) => !contracts.check(CLI_OUTPUT_RECORD, r).ok);
/** The text the `content` records among `records` carry, in order. */
const textOf = (records: readonly CliRecord[]) =>
  ofKind(records, "content")
    .map((r) => r.chunk)
    .join("");

/** `engine` whose connections keep each `content/export` answer, in order. */
function answering(engine: ReferenceEngine) {
  const answers: Reply[] = [];
  const wrapped: ReferenceEngine = {
    ...engine,
    open(credential?: unknown) {
      const opened = engine.open(credential);
      if (!opened.ok) {
        return opened;
      }
      const { client } = opened.value;
      const content = {
        ...client.content,
        async export(params: never, options?: contracts.CallOptions) {
          const reply = await client.content.export(params, options);
          answers.push(reply);
          return reply;
        },
      };
      return { ok: true, value: { ...opened.value, client: { ...client, content } } };
    },
  };
  return { answers, engine: wrapped };
}

describe("the gate over the composed world's real export (AC1)", () => {
  it("exports a plaintext run's result after its terminal record and writes it as content records, its decision recorded first", async () => {
    const clock = steppedClock();
    const cw = composedWorld("gate-plaintext", [ANSWER.reply], { clock, output: PRESENTING });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const a = answering(h.engine);
    const w = writer();
    const argv = argvOf("jsonl", "plaintext");
    const result = await runHeadless(a.engine, argv, stdin(PROMPT), ioOf(w, clock));

    const records = w.records();
    expect(invalid(records)).toEqual([]);
    expect(ofKind(records, "hello")[0]?.content).toBe("plaintext");
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      true,
      0,
    ]);
    // One export, the client's last call, of the result's content to the presentation destination.
    const exported = h.calls.filter((c) => c.method === "content/export");
    expect(exported.map((c) => c.params)).toEqual([
      expect.objectContaining({
        selection: result.content,
        destination: PRESENTATION_DESTINATION,
        plaintext: true,
      }),
    ]);
    expect(h.methods().at(-1)).toBe("content/export");
    expect(h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
    // Its answer: a success naming T70's recorded decision, plaintext for the one item.
    const [reply] = a.answers;
    const receipt = reply?.kind === "result" && reply.value.class === "success" && reply.value;
    const sent = (receipt ? receipt.receipt.result : {}) as { decision?: { seq?: number } };
    expect(sent).toMatchObject({ delivery: "plaintext", items: 1 });
    const store = e.composition.store();
    const decisions: contracts.EventEnvelope[] = [];
    if (store.ok) {
      const stream = {
        kind: "control",
        ref: { scope: SCOPE, partition: "principal-1", domain: "authority" },
      };
      const ref = { ...stream.ref, stream: "content-disclosure" };
      for await (const r of store.value.ledger.reader.stream({ ...stream, ref } as never)) {
        decisions.push(r);
      }
    }
    expect(decisions.map((d) => [d.kind, d.seq])).toEqual([
      ["content.disclosure.authorized", sent.decision?.seq],
    ]);
    // The content records come after the run's terminal event and before the result, and their bytes
    // are the result's content as the owner reads it through its Session.
    const kinds = records.map((r) => (r.kind === "event" && "event" in r ? r.event.kind : r.kind));
    const first = kinds.indexOf("content");
    expect(first).toBeGreaterThan(kinds.indexOf("ledger.run.completed"));
    expect(kinds.slice(first)).toEqual([...kinds.slice(first, -1).map(() => "content"), "result"]);
    const read = await sessionOf(e).content.read({
      ref: result.content[0],
      present: true,
    } as never);
    const data = read.kind === "result" ? (read.value as { data?: string }).data : undefined;
    expect(Buffer.from(textOf(records))).toEqual(Buffer.from(data ?? "", "base64"));
    expect(textOf(records)).toBe(ANSWER.stored);
    expect(ofKind(records, "content").at(-1)?.final).toBe(true);
    expect(w.lines.join("").includes("T96C-PROMPT")).toBe(false);
    expect(w.diagnostics).toEqual([]);
  });

  it("under JSON framing makes no export and writes only the result, with its references and the stderr code", async () => {
    const clock = steppedClock();
    const e = await composedWorld("gate-json", [ANSWER.reply], {
      clock,
      output: PRESENTING,
    }).start();
    const h = instrumented(e.engine);
    const w = writer();
    const result = await runHeadless(
      h.engine,
      argvOf("json", "plaintext"),
      stdin(PROMPT),
      ioOf(w, clock),
    );

    expect(w.records()).toEqual([result]);
    expect(h.methods()).not.toContain("content/export");
    expect(result.content).toHaveLength(1);
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      true,
      0,
    ]);
    expect(w.lines.join("").includes("T96C-ANSWER")).toBe(false);
    expect(w.diagnostics).toEqual([`heniochos-cli: ${PRESENTATION_CODES.referencesOnly}\n`]);
  });

  it("by default makes no export and writes no content, its hello saying references (T96a's AC6)", async () => {
    const clock = steppedClock();
    const cw = composedWorld("gate-references", [ANSWER.reply], { clock, output: PRESENTING });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    const result = await runHeadless(h.engine, argvOf("jsonl"), stdin(PROMPT), ioOf(w, clock));

    const records = w.records();
    expect(invalid(records)).toEqual([]);
    expect(ofKind(records, "hello")[0]?.content).toBe("references");
    expect([result.observed, result.content.length, result.exitCode]).toEqual(["completed", 1, 0]);
    // T96a's AC6, kept: no content record, no export, no byte of the task or the answer on stdout.
    expect(ofKind(records, "content")).toEqual([]);
    expect(h.methods()).not.toContain("content/export");
    expect(h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
    expect(h.methods().filter((m) => m === "runs/start")).toHaveLength(1);
    const text = w.lines.join("");
    expect([text.includes("T96C-PROMPT"), text.includes("T96C-ANSWER")]).toEqual([false, false]);
    expect(w.diagnostics).toEqual([]);
  });
});

const REF = (byteLength: number, erasureScope = "conversation:run-fixture") =>
  ({
    origin: SCOPE,
    erasureScope,
    epoch: 0,
    digest: `hmac-sha256:${"a".repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength,
  }) as contracts.ContentRef;
const utf8 = (text: string) => new TextEncoder().encode(text);
const DECISION = { stream: { kind: "control" }, seq: 1, hash: `sha256:${"d".repeat(64)}` };
/** A success answer of `content/export` naming `delivery` and `items`, and `stopped`'s code. */
const success = (items = 1, stopped?: string, delivery = "plaintext"): Reply => ({
  kind: "result",
  value: {
    class: "success",
    receipt: {
      replayed: false,
      result: { decision: DECISION, delivery, items, ...(stopped ? { stopped } : {}) },
    },
  } as never,
});
const refusedWith = (cls: string, code: string): Reply => ({
  kind: "result",
  value: { class: cls, accepted: false, refusal: { kind: "refused", code, reason: code } } as never,
});

/**
 * A fixture run of `RUN`, started and completed with a result of `byteLength` bytes, over an engine
 * stub whose destination holds `limit` bytes and whose `content/export` delivers `chunks` to it, then
 * answers `reply`. The result's erasure scope is `scope`, and `onRead` runs once the read showing the
 * terminal record answers.
 */
function gated(
  o: {
    readonly byteLength?: number;
    readonly chunks?: readonly Uint8Array[];
    readonly reply?: Reply;
    readonly limit?: number;
    readonly onRead?: () => void;
    readonly scope?: string;
  } = {},
) {
  const chunks = o.chunks ?? [utf8("T96C-FIXTURE")];
  const byteLength = o.byteLength ?? chunks.reduce((n, c) => n + c.byteLength, 0);
  const completed = { ...COMPLETED, result: REF(byteLength, o.scope) };
  const events = [event(1, "ledger.run.started"), event(2, "ledger.run.completed", completed)];
  const accepted = { class: "success", receipt: { replayed: false } };
  const f = fixtureRun(events, 2, [], { "runs/start": accepted });
  const presentation = createPresentation(o.limit);
  const exported: unknown[] = [];
  const engine = {
    ...f.engine,
    commands: commandTree([], []),
    presentation,
    onboard: async (session: contractsEngine.EngineClient) => {
      await session.runs.start({ operationId: "op-g", definition: { tag: "conversation" } });
      return contracts.ok({ run: RUN });
    },
    open() {
      const opened = f.engine.open();
      if (!opened.ok) {
        return opened;
      }
      const { client } = opened.value;
      const runs = {
        ...client.runs,
        async events(params: never) {
          const reply = await client.runs.events(params);
          o.onRead?.();
          return reply;
        },
      };
      const content = {
        ...client.content,
        async export(params: never) {
          exported.push(params);
          for (const chunk of chunks) {
            await presentation.destination.deliver(chunk.slice());
          }
          // The writer drains its queue before the answer, so the gate's records meet a queue with room.
          for (let n = 0; n < 50; n += 1) {
            await new Promise((resolve) => setImmediate(resolve));
          }
          return o.reply ?? success();
        },
      };
      return { ok: true, value: { ...opened.value, client: { ...client, runs, content } } };
    },
  } as unknown as ReferenceEngine;
  return { engine, exported, presentation, requests: f.requests };
}
const plaintext = argvOf("jsonl", "plaintext");

describe("the gate over a fixture export: whole or not at all (AC1)", () => {
  it("writes an admitted export's bytes as content records, and drops a chunk with no export in flight", async () => {
    const g = gated({ chunks: [utf8("T96C-"), utf8("FIXTURE")] });
    // A chunk delivered before the gate's export is in flight is never held.
    await g.presentation.destination.deliver(utf8("STRAY"));
    const w = writer();
    const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));

    expect(textOf(w.records())).toBe("T96C-FIXTURE");
    expect(ofKind(w.records(), "content").map((r) => [r.offset, r.final])).toEqual([[0, true]]);
    expect(g.exported).toEqual([expect.objectContaining({ selection: result.content })]);
    expect([result.outputComplete, result.exitCode, w.diagnostics]).toEqual([true, 0, []]);
  });

  it("leaves the plan document out of the selection, making no export for it", async () => {
    const g = gated({ scope: "plans" });
    const w = writer();
    const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));

    expect(g.exported).toEqual([]);
    expect(ofKind(w.records(), "content")).toEqual([]);
    expect([result.content.length, result.exitCode, w.diagnostics]).toEqual([1, 0, []]);
  });

  it.each([
    ["refused before mutation", refusedWith("refused-before-mutation", "export_unconfigured")],
    ["unknown", refusedWith("outcome-unknown", "handler_fault")],
    ["unavailable", refusedWith("unavailable", "feature_unavailable")],
    ["revoked", success(0, "authority_revoked")],
    ["stopped", success(0, "custody_unavailable")],
    ["stopped inside an item", success(1, "custody_unavailable")],
  ])(
    "writes none of the chunks the destination received for an export answered %s, keeping the references",
    async (_name, reply) => {
      const g = gated({ reply });
      const w = writer();
      const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));

      const records = w.records();
      expect(ofKind(records, "content")).toEqual([]);
      expect(w.lines.join("").includes("T96C-FIXTURE")).toBe(false);
      expect(result.content).toEqual([REF(12)]);
      const value = reply.kind === "result" ? reply.value : undefined;
      const code =
        value?.class === "success"
          ? (value.receipt.result as { stopped: string }).stopped
          : value?.refusal.code;
      expect(w.diagnostics).toEqual([`heniochos-cli: ${String(code)}\n`]);
      expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
        "completed",
        true,
        0,
      ]);
    },
  );

  it("writes none of a protocol error's chunks", async () => {
    const error = {
      kind: "error",
      error: { code: -32017, message: "no", data: { code: "engine/feature_unavailable" } },
    } as Reply;
    const g = gated({ reply: error });
    const w = writer();
    await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));
    expect(ofKind(w.records(), "content")).toEqual([]);
    expect(w.diagnostics).toEqual(["heniochos-cli: engine/feature_unavailable\n"]);
  });

  it("discards a buffer past its bound whole, writing no part of it", async () => {
    const chunks = [utf8("T96C-"), utf8("FIX"), utf8("TURE")];
    const g = gated({ chunks, limit: 8 });
    const w = writer();
    const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));

    expect(ofKind(w.records(), "content")).toEqual([]);
    expect(w.lines.join("").includes("T96C-")).toBe(false);
    expect(w.diagnostics).toEqual([`heniochos-cli: ${PRESENTATION_CODES.pastBound}\n`]);
    expect([result.outputComplete, result.exitCode]).toEqual([true, 0]);
  });

  it.each([
    ["fewer bytes than the references", { byteLength: 20 }],
    ["more bytes than the references", { byteLength: 4 }],
    ["an answer counting fewer items", { reply: success(0) }],
    ["an answer delivering references", { reply: success(1, undefined, "references") }],
  ])("discards a buffer the answer does not account for: %s", async (_name, more) => {
    const g = gated(more);
    const w = writer();
    await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));
    expect(ofKind(w.records(), "content")).toEqual([]);
    expect(w.diagnostics).toEqual([`heniochos-cli: ${PRESENTATION_CODES.mismatch}\n`]);
  });

  it("discards bytes that are not UTF-8", async () => {
    const g = gated({ chunks: [utf8("T96C-"), new Uint8Array([0xff, 0xfe])] });
    const w = writer();
    await runHeadless(g.engine, plaintext, stdin(PROMPT), ioOf(w));
    expect(ofKind(w.records(), "content")).toEqual([]);
    expect(w.diagnostics).toEqual(["heniochos-cli: engine/parse\n"]);
  });
});

describe("the gate cut by a stop (AC1)", () => {
  it("makes no export once the dispatcher has a stop", async () => {
    const t = triggers();
    let reads = 0;
    // The stop comes once the read that shows the terminal record answers, before the gate.
    const g = gated({ onRead: () => (reads += 1) === 1 && t.fire("SIGINT") });
    const w = writer();
    const io = { ...ioOf(w), triggers: t.source };
    const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), io);

    expect(g.exported).toEqual([]);
    expect(ofKind(w.records(), "content")).toEqual([]);
    expect(g.requests.map((r) => r.method)).not.toContain("runs/cancel");
    expect([result.observed, result.exitCode]).toEqual(["completed", 130]);
  });

  it("writes no later content record once a stop comes while the gate writes with the queue's room free, and says the output is incomplete", async () => {
    const t = triggers();
    const big = new Uint8Array(3 * OUTPUT_BOUNDS.chunkBytes).fill(0x61);
    const g = gated({ chunks: [big] });
    const w = writer();
    let sent = 0;
    // The first content record's write fires the stop: the queue has room, so nothing waits on it.
    const stdout = async (text: string) => {
      if (text.includes('"kind":"content"') && (sent += 1) === 1) {
        t.fire("SIGTERM");
      }
      await w.io.stdout(text);
    };
    const io = { ...ioOf(w), stdout, triggers: t.source };
    const result = await runHeadless(g.engine, plaintext, stdin(PROMPT), io);

    const records = w.records();
    expect(ofKind(records, "content").map((r) => r.offset)).toEqual([0]);
    expect(records.at(-1)).toEqual(result);
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      false,
      143,
    ]);
  });
});
