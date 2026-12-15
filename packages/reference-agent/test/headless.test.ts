import "./no-network.js";
// T96a AC1, AC2, AC4's INJ-01r branch, AC5 and AC6: the headless client's run path (ADR-376) over
// T95a.1's composed world. Each case starts a world of its own, gives the entry writers and a clock it
// owns (the composition's own), and reads stdout back record by record.
// - **The instrument.** The engine's connections record each method and frame; its `close` records
//   the client's deadline, and drains only where a case restarts, so a case reads the store after.
// - **INJ-01r.** The client is held at its output bound by a stdout the case holds, while the engine's
//   subscription fills with the host's heartbeats past its 256 frames; a commit then evicts it. Once
//   stdout reads again, the client reopens from its own cursor and writes every committed event once.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contracts } from "@heniochos/sdk";
import {
  CLI_OUTPUT_RECORD,
  type CliRecord,
  HEADLESS_FLOWS,
  OUTPUT_BOUNDS,
  registerFlows,
  runHeadless,
} from "../src/index.js";
import type { Captured } from "./flow-support.js";
import {
  CHECK,
  answer,
  composedWorld,
  parkedRun,
  recordsOf,
  sessionOf,
  until,
  verification,
} from "./composed-world.js";
import { instrumented, ioOf, stdin, writer } from "./headless-support.js";
import { PRESENTING, presented } from "./presenting.js";
import { steppedClock } from "./support.js";

const PROMPT = "Summarise the fixture repository, T96A-PROMPT-7f3a";
const ANSWER = "T96A-ANSWER-91c2, the fixture holds one file";
/** The answer as the presenting world's final output (T96c). */
const PRESENTED = presented(ANSWER);
const prompted = (definition: string, ...more: string[]) => [
  "run",
  "--definition",
  definition,
  "--prompt-file",
  "-",
  "--format",
  "jsonl",
  ...more,
];
const DECLARED = HEADLESS_FLOWS[0]?.methods ?? [];
type RunRef = contracts.RunRef;
/** The process's signal listeners, which the entry never adds to. */
const listeners = () => ["SIGINT", "SIGTERM", "SIGPIPE"].map((s) => process.listenerCount(s));
/** The headless modules' text, which names no `process` member: the process binding is the embedder's. */
const SOURCE = [
  "headless.ts",
  "headless-output.ts",
  "headless-request.ts",
  "headless-exit.ts",
  "headless-dispatch.ts",
  "headless-approvals.ts",
  "headless-gate.ts",
  "headless-entry.ts",
  "presentation.ts",
].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8"));

/** The records of `kind` among `records`. */
const ofKind = <K extends CliRecord["kind"]>(records: readonly CliRecord[], kind: K) =>
  records.filter((r): r is Extract<CliRecord, { kind: K }> => r.kind === kind);
/** Each record that fails `cli-output@1`. */
const invalid = (records: readonly CliRecord[]) =>
  records.filter((r) => !contracts.check(CLI_OUTPUT_RECORD, r).ok);
/** The run of the receipt among `records`. */
const runOf = (e: Captured, records: readonly CliRecord[]) =>
  ({ scope: e.engine.scope, run: ofKind(records, "receipt")[0]?.runId }) as unknown as RunRef;
/** The task the run's header captured, read back through the owner's Session as plaintext. */
async function taskText(e: Captured, run: RunRef) {
  const created = (await recordsOf(e, run)).find((r) => r.kind === "ledger.run.created");
  const ref = (created?.payload as { task?: unknown }).task;
  const read = await sessionOf(e).content.read({ ref, present: true } as never);
  const data = read.kind === "result" ? (read.value as { data?: string }).data : undefined;
  const input = JSON.parse(Buffer.from(data ?? "", "base64").toString()) as {
    parts: { text?: string }[];
  };
  return input.parts.map((p) => p.text);
}
/** The verified start's test command less its argv, and the task's fields, from the world's own. */
const taskOf = (root: string) => {
  const { config, task } = verification(root);
  const { argv: _argv, ...command } = config;
  return { command, fields: task } as never;
};
/** The committed identity of each event record, in output order. */
const identities = (records: readonly CliRecord[]) =>
  ofKind(records, "event").map((r) => ("event" in r ? [r.event.seq, r.event.hash] : []));

describe("the start path and the framing over the composed world (AC1, AC3, AC6)", () => {
  it("starts a plaintext-mode prompt with the prompt as its task, and writes only committed facts by the schema", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-prompt", [PRESENTED.reply], { clock, output: PRESENTING });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    const argv = prompted("conversation", "--content", "plaintext", "--operation-id", "op-p");
    const signals = listeners();
    const result = await runHeadless(h.engine, argv, stdin(PROMPT), ioOf(w, clock));

    const records = w.records();
    expect(invalid(records)).toEqual([]);
    expect(records.map((r) => r.outputSeq)).toEqual(records.map((_r, n) => n + 1));
    expect([records[0]?.kind, records[1]?.kind, records.at(-1)?.kind]).toEqual([
      "hello",
      "receipt",
      "result",
    ]);
    expect(ofKind(records, "result")).toHaveLength(1);
    expect(ofKind(records, "receipt")[0]).toMatchObject({
      operationId: "op-p",
      status: "accepted",
    });
    const run = runOf(e, records);
    expect([result.runId, result.observed, result.exitCode]).toEqual([run.run, "completed", 0]);
    expect(records.at(-1)).toEqual(result);
    // The result reads the engine's terminal record, and every committed event is written once.
    const committed = await recordsOf(e, run);
    expect(result.terminal).toEqual(committed.at(-1)?.payload);
    expect(identities(records)).toEqual(committed.map((r) => [r.seq, r.hash]));
    expect(await taskText(e, run)).toEqual([PROMPT]);
    // T96c (ADR-378): the gate's one export of the result, written as content records; no byte of the
    // task on stdout. A references-mode run keeps AC6's assertions (`headless-gate.test.ts`).
    expect(h.methods().filter((m) => m === "content/export")).toHaveLength(1);
    expect(ofKind(records, "content").map((r) => r.chunk)).toEqual([PRESENTED.stored]);
    expect(h.methods().filter((m) => !DECLARED.includes(m))).toEqual([]);
    expect(h.methods().filter((m) => m === "runs/start")).toHaveLength(1);
    const text = w.lines.join("");
    expect([text.includes("T96A-PROMPT"), text.includes("T96A-ANSWER")]).toEqual([false, true]);
    const isFramed = (l: string) => l.startsWith("{") && l.endsWith("}\n") && !l.includes("\u001b");
    expect(w.lines.every((l) => isFramed(l) && l.indexOf("\n") === l.length - 1)).toBe(true);
    expect(w.diagnostics).toEqual([]);
    // AC1: no terminal read and no signal handler installed.
    expect(listeners()).toEqual(signals);
    expect(SOURCE.filter((text) => /\bprocess\s*[.[]/u.test(text))).toEqual([]);
    expect(registerFlows(HEADLESS_FLOWS)).toEqual({ flows: HEADLESS_FLOWS, issues: [] });
    expect(h.closed).toHaveLength(1);
    expect(Date.parse(h.closed[0] ?? "")).toBeGreaterThan(Date.UTC(2026, 0, 1) + 10_000);
  });

  it("starts a request naming the same task, writing one final JSON object", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-request", [answer(ANSWER)], { clock });
    const e = await cw.start();
    const w = writer();
    const request = {
      schema: "heniochos/cli-request@1",
      definition: "conversation",
      input: { text: PROMPT },
      operationId: "op-request",
    };
    const argv = ["run", "--request-file", "-", "--format", "json"];
    const result = await runHeadless(
      instrumented(e.engine).engine,
      argv,
      stdin(JSON.stringify(request)),
      ioOf(w, clock),
    );

    const records = w.records();
    expect(records).toEqual([result]);
    expect(invalid(records)).toEqual([]);
    expect([result.operation.status, result.exitCode]).toEqual(["accepted", 0]);
    expect(await taskText(e, { scope: e.engine.scope, run: result.runId } as never)).toEqual([
      PROMPT,
    ]);
  });

  it("starts a verified definition with its test argv and the embedder's task, and a retry after a restart is a replay", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-verified", [answer("Done")], { check: true, clock });
    const argv = prompted("coding", "--test-arg", CHECK, "--operation-id", "op-v");
    const first = instrumented((await cw.start()).engine, true);
    const w = writer();
    const task = taskOf(cw.workspace);
    const result = await runHeadless(first.engine, argv, stdin(PROMPT), ioOf(w, clock, task));
    expect([result.observed, result.verification, result.exitCode]).toEqual([
      "completed",
      { required: true, status: "passed" },
      0,
    ]);

    const e = await cw.start();
    const again = writer();
    const engine = instrumented(e.engine).engine;
    const retried = await runHeadless(engine, argv, stdin(PROMPT), ioOf(again, clock, task));
    expect(ofKind(again.records(), "receipt")[0]).toMatchObject({
      status: "accepted",
      replayed: true,
      runId: result.runId,
    });
    expect([retried.runId, retried.exitCode]).toEqual([result.runId, 0]);
    const listed = await sessionOf(e).runs.list({});
    expect(listed.kind === "result" && listed.value.runs.length).toBe(1);
  });

  it("exits 8 on an outcome-unknown start, never 3, and writes its receipt as unknown", async () => {
    const clock = steppedClock();
    const e = await composedWorld("headless-unknown", [], { clock }).start();
    const h = instrumented(e.engine);
    const unknown = {
      kind: "result",
      value: {
        class: "outcome-unknown",
        accepted: false,
        refusal: {
          kind: "refused",
          code: "handler_fault",
          reason: "the start's outcome is unknown",
        },
      },
    } as const;
    const engine = {
      ...h.engine,
      open() {
        const opened = h.engine.open();
        if (!opened.ok) {
          return opened;
        }
        const client = opened.value.client;
        const runs = { ...client.runs, start: () => Promise.resolve(unknown) };
        return { ok: true, value: { ...opened.value, client: { ...client, runs } as never } };
      },
    } as typeof h.engine;
    const w = writer();
    const result = await runHeadless(
      engine,
      prompted("conversation"),
      stdin(PROMPT),
      ioOf(w, clock),
    );

    expect([result.operation.status, result.observed, result.exitCode]).toEqual([
      "unknown",
      "unknown",
      8,
    ]);
    expect(ofKind(w.records(), "receipt")[0]).toMatchObject({ status: "unknown" });
    expect(w.diagnostics).toEqual(["heniochos-cli: handler_fault\n"]);
  });
});

describe("D-T93a-2's refusal before admission (AC2)", () => {
  it("refuses a verified definition with no test argv at config, exit 2, with no start and no run", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-unverified", [], { check: true, clock });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    const io = ioOf(w, clock, taskOf(cw.workspace));
    const result = await runHeadless(h.engine, prompted("coding"), stdin(PROMPT), io);

    expect([result.operation.status, result.observed, result.exitCode]).toEqual([
      "invalid",
      "not_admitted",
      2,
    ]);
    expect(result.operation.refusal).toMatchObject({ code: "config_invalid", path: ["config"] });
    expect(w.records().map((r) => r.kind)).toEqual(["hello", "result"]);
    expect(h.methods()).not.toContain("runs/start");
    const listed = await sessionOf(e).runs.list({});
    expect(listed.kind === "result" && listed.value.runs).toEqual([]);
  });
});

describe("the slow consumer and replay from the cursor, INJ-01r (AC4)", () => {
  it("holds the client at its bound, and after an eviction replays exactly the committed events from its own cursor", async () => {
    const clock = steppedClock();
    const write = { tool: "write", id: "toolu_1", input: { path: "f.txt", content: "v\n" } };
    const script = [answer("w", [write]), answer("Done")];
    const cw = composedWorld("headless-slow", script, { check: true, clock });
    const e = await cw.start();
    const h = instrumented(e.engine);
    const w = writer();
    w.hold();
    const first = cw.holdRequest();
    const argv = prompted("coding", "--test-arg", CHECK);
    const io = ioOf(w, clock, taskOf(cw.workspace));
    const running = runHeadless(h.engine, argv, stdin(PROMPT), io);

    // Stdout reads nothing: the client stops at its queue, holding at most one page besides.
    await first.reached;
    const taken = () => h.pages.reduce((n, page) => n + page, 0);
    await until(() => taken() >= OUTPUT_BOUNDS.queue - 2);
    for (let n = 0; n < 1000; n += 1) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    expect(w.lines).toEqual([]);
    expect(taken()).toBeLessThanOrEqual(OUTPUT_BOUNDS.queue + 16);
    // The host's beats fill the subscription past its bound while the client is held; a commit evicts it.
    const live = e.composition.engine();
    for (let n = 0; n < 300 && live.ok; n += 1) {
      live.value.heartbeat();
    }
    const second = cw.holdRequest();
    first.release();
    await second.reached;
    w.open();
    await until(() => h.frames.some((f) => f.type === "evicted"));
    await until(() => h.methods().filter((m) => m === "runs/subscribe").length === 2);
    second.release();
    const result = await running;

    // The client reopens from its own cursor, at or past the engine's last delivered one, and reads on
    // from there.
    const again = h.calls.findLastIndex((c) => c.method === "runs/subscribe");
    const from = (h.calls[again]?.params as { from: { seq: number }[] }).from[0]?.seq ?? 0;
    const read = h.calls.slice(again).find((c) => c.method === "runs/events");
    const evicted = h.frames.find((f) => f.type === "evicted");
    expect((read?.params as { after?: number }).after).toBe(from);
    expect(from).toBeGreaterThanOrEqual(evicted?.type === "evicted" ? evicted.resumeFrom.seq : 1);
    expect(from).toBeGreaterThan(0);
    expect(h.frames.map((f) => f.type)).toContain("slow");
    const records = w.records();
    const committed = await recordsOf(e, runOf(e, records));
    expect(identities(records)).toEqual(committed.map((r) => [r.seq, r.hash]));
    expect(ofKind(records, "resync")).toEqual([]);
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      true,
      0,
    ]);
  });
});

describe("run wait and run inspect (AC5)", () => {
  it("waits on a run to its terminal fact and inspects it, appending no record", async () => {
    const clock = steppedClock();
    const e = await composedWorld("headless-wait", [answer(ANSWER)], { clock }).start();
    // The run starts through the onboarding, as T95b's conversation start does.
    const answers = { testArgv: async () => undefined, unverified: async () => undefined };
    const onboarded = await e.engine.onboard(sessionOf(e), {
      operationId: "op-wait",
      definition: "conversation",
      answers,
    });
    if (!onboarded.ok) {
      throw new Error(onboarded.error.code);
    }
    const run = { run: onboarded.value.run };
    const engine = instrumented(e.engine).engine;
    const w = writer();
    const argv = ["run", "wait", run.run.run as string, "--format", "jsonl"];
    const waited = await runHeadless(engine, argv, {}, ioOf(w, clock));
    const before = await recordsOf(e, run.run);
    expect([waited.observed, waited.exitCode]).toEqual(["completed", 0]);
    expect(waited.terminal).toEqual(before.at(-1)?.payload);
    expect(invalid(w.records())).toEqual([]);

    const v = writer();
    const inspect = ["run", "inspect", run.run.run as string];
    const inspected = await runHeadless(engine, inspect, {}, ioOf(v, clock));
    expect([inspected.view?.state, inspected.view?.cursor, inspected.exitCode]).toEqual([
      "ended",
      before.at(-1)?.seq,
      0,
    ]);
    expect(v.records()).toEqual([inspected]);
    expect(await recordsOf(e, run.run)).toEqual(before);
  });

  it("waits on a run the start-up sweep resumes, observing it as it runs to its terminal fact", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-swept", [answer("Done")], { check: true, clock });
    const first = await cw.start();
    const held = cw.holdRequest();
    const started = await sessionOf(first).runs.start({
      operationId: "op-swept",
      definition: { tag: "coding" },
    } as never);
    if (started.kind !== "result" || started.value.class !== "success") {
      throw new Error("the coding start was not accepted");
    }
    const { run } = started.value.receipt.result as { readonly run: RunRef };
    await held.reached;
    await first.engine.close(new Date(clock.now() + 60_000).toISOString());
    // The next start's sweep resumes the run, held at its model request: the client observes it running.
    const next = cw.holdRequest();
    const e = await cw.start();
    await next.reached;
    const w = writer();
    const argv = ["run", "wait", run.run as string, "--format", "jsonl"];
    let settled = false;
    const waiting = runHeadless(instrumented(e.engine).engine, argv, {}, ioOf(w, clock));
    const settle = () => (settled = true);
    void waiting.then(settle, settle);
    await until(() => settled || w.lines.some((l) => l.includes('"kind":"ledger.run.resumed"')));
    expect(settled).toBe(false);
    next.release();
    const result = await waiting;

    expect([result.observed, result.verification, result.exitCode]).toEqual([
      "completed",
      { required: true, status: "passed" },
      0,
    ]);
    const committed = await recordsOf(e, run);
    expect(identities(w.records())).toEqual(committed.map((r) => [r.seq, r.hash]));
  });

  it("waits on a parked run and exits 7, and inspects it parked", async () => {
    const clock = steppedClock();
    const cw = composedWorld("headless-parked", [answer("Done")], { check: true, clock });
    const { e, run } = await parkedRun(cw);
    const before = await recordsOf(e, run);
    const engine = instrumented(e.engine).engine;
    const io = ioOf(writer(), clock);
    const waited = await runHeadless(engine, ["run", "wait", run.run as string], {}, io);
    expect([waited.observed, waited.verification, waited.exitCode]).toEqual([
      "parked",
      { required: true, status: "not-run" },
      7,
    ]);
    const inspected = await runHeadless(engine, ["run", "inspect", run.run as string], {}, io);
    expect([inspected.observed, inspected.view?.state, inspected.exitCode]).toEqual([
      "parked",
      "parked",
      7,
    ]);
    expect(await recordsOf(e, run)).toEqual(before);
  });
});
