import "./no-network.js";
// T96a AC1's reader, AC3 and AC4: the `cli-output@1` writer and its bounds (ADR-376), over fixture
// bytes and the headless entry over a fixture run, for what the composed engine has no producer for:
// provisional deltas, a gap in the record, an event past the record bound and a cut stdout.
import { describe, expect, it } from "vitest";
import { contracts } from "@heniochos/sdk";
import {
  CLI_OUTPUT_RECORD,
  type CliRecord,
  DRAIN_BUDGET_MS,
  OUTPUT_BOUNDS,
  runHeadless,
} from "../src/index.js";
import { contentChunks, createOutput, presentationCache } from "../src/headless-output.js";
import { COMPLETED, RUN, event, fixtureRun, ioOf, writer } from "./headless-support.js";
import { steppedClock } from "./support.js";

const REF = {
  origin: RUN.scope,
  erasureScope: "conversation:fixture",
  epoch: 0,
  digest: `hmac-sha256:${"7".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 0,
} as unknown as contracts.ContentRef;
const CURSOR = (seq: number) => ({ run: RUN, seq });
const isValid = (r: CliRecord) => contracts.check(CLI_OUTPUT_RECORD, r).ok;
/** A result body for an output `complete` or not, with `content` references. */
const body =
  (content: readonly contracts.ContentRef[] = []) =>
  (complete: boolean) => ({
    operation: { status: "accepted" as const },
    observed: "completed" as const,
    verification: { required: false, status: "not-run" as const },
    usage: { provenance: "missing" as const },
    content,
    outputComplete: complete,
    exitCode: complete ? 0 : 8,
  });
const turns = async (n = 1000) => {
  for (let k = 0; k < n; k += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};
const WAIT = ["run", "wait", RUN.run as string, "--format", "jsonl"];
/** A run of `n` steps then its completion, its terminal record last. */
const steps = (n: number) => [
  ...Array.from({ length: n }, (_e, k) => event(k + 1)),
  event(n + 1, "ledger.run.completed", COMPLETED),
];

describe("the record and chunk bounds (AC4)", () => {
  it("writes an event past 1 MiB as a reference to its committed identity, never in part", async () => {
    const w = writer();
    const out = createOutput("jsonl", w.io, false);
    const large = { ...event(1), payload: { blob: "x".repeat(OUTPUT_BOUNDS.recordBytes) } };
    await out.event(CURSOR(1), large as never);
    await out.end(body());

    const [record] = w.records();
    expect(record).toMatchObject({
      kind: "event",
      reference: { seq: 1, hash: large.hash, kind: large.kind },
    });
    expect("event" in (record ?? {})).toBe(false);
    expect(
      w.lines.every((l) => new TextEncoder().encode(l).byteLength <= OUTPUT_BOUNDS.recordBytes),
    ).toBe(true);
    expect(w.records().every(isValid)).toBe(true);
  });

  it("chunks content at 64 KiB, never splitting a code point, and refuses bytes that are not UTF-8", () => {
    // Four-byte code points across the first cut, and two-byte ones across the second.
    const text = `${"a".repeat(65_534)}${"😀".repeat(3)}${"b".repeat(65_533)}${"é".repeat(4)}`;
    const bytes = new TextEncoder().encode(text);
    const chunks = contentChunks(REF, bytes);
    if (!chunks.ok) {
      throw new Error(chunks.error.code);
    }
    const records = chunks.value as Extract<CliRecord, { kind: "content" }>[];
    const sizes = records.map((r) => new TextEncoder().encode(r.chunk).byteLength);
    expect(sizes.every((s) => s <= OUTPUT_BOUNDS.chunkBytes)).toBe(true);
    expect(records.map((r) => r.chunk).join("")).toBe(text);
    expect(records.map((r) => r.offset)).toEqual(
      sizes.map((_s, n) => sizes.slice(0, n).reduce((a, b) => a + b, 0)),
    );
    expect(records.map((r) => r.final)).toEqual(records.map((_r, n) => n === records.length - 1));
    expect(records[0]?.chunk.endsWith("a")).toBe(true);
    expect(contentChunks(REF, new Uint8Array([0x61, 0xc3]))).toMatchObject({ ok: false });
    expect(contentChunks(REF, new Uint8Array(70_000).fill(0x80))).toMatchObject({ ok: false });
    expect(contentChunks(REF, new Uint8Array())).toMatchObject({
      ok: true,
      value: [{ chunk: "", final: true }],
    });
  });
});

describe("the queue, delta, attachment and cache bounds (AC4)", () => {
  it("holds the writer at its queue while stdout reads nothing, then writes every record in order", async () => {
    const w = writer();
    w.hold();
    const out = createOutput("jsonl", w.io, false);
    let accepted = 0;
    const writing = (async () => {
      for (let n = 1; n <= 40; n += 1) {
        await out.event(CURSOR(n), event(n));
        accepted += 1;
      }
    })();
    await turns();
    expect(accepted).toBe(OUTPUT_BOUNDS.queue);
    expect(w.lines).toEqual([]);
    w.open();
    await writing;
    await out.end(body());
    expect(w.records().map((r) => r.outputSeq)).toEqual(
      Array.from({ length: 41 }, (_e, n) => n + 1),
    );
  });

  it("drops a delta past its share of the queue with a count, and carries the count on", async () => {
    const w = writer();
    w.hold();
    const out = createOutput("jsonl", w.io, true);
    for (let n = 0; n < 10; n += 1) {
      out.delta(CURSOR(3), { text: n });
    }
    w.open();
    await turns(10);
    out.delta(CURSOR(3), { text: "late" });
    for (let n = 0; n < 5; n += 1) {
      out.delta(CURSOR(3), { text: `more ${n}` });
    }
    await out.end(body());

    const deltas = w.records().filter((r) => r.kind === "delta");
    expect(deltas.map((d) => d.dropped)).toEqual([0, 0, 0, 0, 6, 0, 0, 0, 2]);
    expect(deltas.at(-1)).toMatchObject({ delta: {}, dropped: 2 });
    expect(w.records().every(isValid)).toBe(true);
  });

  it("bounds the result's content references and the presentation cache", async () => {
    const w = writer();
    const out = createOutput("json", w.io, false);
    const refs = Array.from({ length: OUTPUT_BOUNDS.attachments + 1 }, () => REF);
    const result = await out.end(body(refs));
    expect([result.content.length, result.outputComplete, result.exitCode]).toEqual([
      OUTPUT_BOUNDS.attachments,
      false,
      8,
    ]);
    expect(w.records()).toEqual([result]);

    const cache = presentationCache();
    for (let n = 0; n < 40; n += 1) {
      cache.set(`receipt-${n}`, { n });
    }
    expect([cache.size, cache.get("receipt-0"), cache.get("receipt-39")]).toEqual([
      OUTPUT_BOUNDS.presentations,
      undefined,
      { n: 39 },
    ]);
  });
});

describe("the framing over a fixture run (AC3, AC4)", () => {
  const script = [
    { type: "delta", subscription: "s", after: CURSOR(2), delta: { text: "draft" } },
    { type: "event", subscription: "s", cursor: CURSOR(3), event: event(3) },
  ];

  it("writes deltas only with --deltas, and never in the final JSON", async () => {
    const framed = async (argv: readonly string[]) => {
      const w = writer();
      const { engine } = fixtureRun(steps(2), 2, script);
      const result = await runHeadless(engine, argv, {}, ioOf(w));
      return { records: w.records(), result };
    };
    const withDeltas = await framed([...WAIT, "--deltas"]);
    const without = await framed(WAIT);
    const json = await framed(["run", "wait", RUN.run as string, "--format", "json", "--deltas"]);

    const kinds = (records: readonly CliRecord[]) => records.map((r) => r.kind);
    expect(kinds(withDeltas.records)).toEqual([
      "hello",
      "event",
      "event",
      "delta",
      "event",
      "result",
    ]);
    expect(withDeltas.records[3]).toMatchObject({
      after: CURSOR(2),
      delta: { text: "draft" },
      dropped: 0,
    });
    expect(kinds(without.records)).not.toContain("delta");
    expect(json.records).toEqual([json.result]);
    expect(Object.keys(json.result)).not.toContain("delta");
    expect([...withDeltas.records, ...without.records, ...json.records].every(isValid)).toBe(true);
    expect(json.result.exitCode).toBe(0);
  });

  it("writes a repeated event once, and a resync before an event that does not follow its cursor", async () => {
    const w = writer();
    const done = event(5, "ledger.run.completed", COMPLETED);
    const gap = [event(1), event(2), event(1), event(2), event(4), done];
    const { engine } = fixtureRun(gap, 6);
    const result = await runHeadless(engine, WAIT, {}, ioOf(w));

    const records = w.records();
    expect(records.map((r) => r.kind)).toEqual([
      "hello",
      "event",
      "event",
      "resync",
      "event",
      "event",
      "result",
    ]);
    expect(records[3]).toMatchObject({ reason: "store_changed", resumeFrom: CURSOR(2) });
    expect(records.every(isValid)).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it("writes the engine's resync as a record, then reads again from the cursor it resumes from", async () => {
    const w = writer();
    const rebuilt = [
      { type: "resync", subscription: "s", reason: "projection_rebuilt", resumeFrom: CURSOR(1) },
      { type: "event", subscription: "s", cursor: CURSOR(3), event: event(3) },
    ];
    const { engine } = fixtureRun(steps(2), 2, rebuilt);
    const result = await runHeadless(engine, WAIT, {}, ioOf(w));

    const records = w.records();
    const seqs = records.map((r) => (r.kind === "event" && "event" in r ? r.event.seq : r.kind));
    expect(seqs).toEqual(["hello", 1, 2, "resync", 2, 3, "result"]);
    expect(records[3]).toMatchObject({ reason: "projection_rebuilt", resumeFrom: CURSOR(1) });
    expect(records.every(isValid)).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it("says outputComplete false and exits 8 when stdout is cut, never success from EOF", async () => {
    const w = writer({ failFrom: 3 });
    const { engine } = fixtureRun(steps(4), 5);
    const result = await runHeadless(engine, WAIT, {}, ioOf(w));

    expect(w.lines).toHaveLength(2);
    expect([result.observed, result.outputComplete, result.exitCode]).toEqual([
      "completed",
      false,
      8,
    ]);
  });
});

describe("a reader that throws and the refusals' framing (AC1, AC3)", () => {
  it("exits 2 on a reader that throws, framed as the command line asks, with a content-free code on stderr", async () => {
    const clock = steppedClock();
    const w = writer();
    const { engine, closed } = fixtureRun([], 0);
    const input = {
      open: () => {
        throw new Error("T96A-SECRET-PATH unreadable");
      },
    };
    const argv = [
      "run",
      "--definition",
      "coding",
      "--prompt-file",
      "task.txt",
      "--format",
      "jsonl",
    ];
    const result = await runHeadless(engine, argv, input, ioOf(w, clock));

    expect([result.operation.status, result.observed, result.exitCode]).toEqual([
      "invalid",
      "not_admitted",
      2,
    ]);
    expect(result.operation.refusal?.code).toBe("engine/invalid_params");
    expect(w.records()).toEqual([result]);
    expect(w.diagnostics).toEqual(["heniochos-cli: engine/invalid_params\n"]);
    expect(closed).toEqual([new Date(Date.UTC(2026, 0, 1) + DRAIN_BUDGET_MS).toISOString()]);

    const refused = writer();
    const unknown = await runHeadless(
      engine,
      ["run", "--format", "json", "--bogus"],
      {},
      ioOf(refused),
    );
    expect([unknown.exitCode, refused.records()]).toEqual([2, [unknown]]);
    expect(refused.lines.every((l) => l.startsWith("{") && !l.includes("T96A"))).toBe(true);
  });
});

describe("the client waits for room before it reads on (AC4)", () => {
  it("lets a stalled consumer hold the client at one page, then writes every committed event once", async () => {
    const w = writer();
    w.hold();
    const fixture = fixtureRun(steps(60), 61);
    const running = runHeadless(fixture.engine, WAIT, {}, ioOf(w));
    await turns();
    expect([fixture.reads(), w.lines.length]).toEqual([1, 0]);
    w.open();
    const result = await running;

    const seqs = w
      .records()
      .flatMap((r) => (r.kind === "event" && "event" in r ? [r.event.seq] : []));
    expect(seqs).toEqual(Array.from({ length: 61 }, (_e, n) => n + 1));
    expect(fixture.reads()).toBe(4);
    expect(result.exitCode).toBe(0);
  });
});
