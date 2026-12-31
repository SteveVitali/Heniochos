import "./no-network.js";
// FIX.24 (ADR-461): the production run's controls, over T95a.1's composed world. Each run takes
// `productionRun`'s launch inputs with the world's fixture backend added, so none is placed in the
// composition's own sandbox, and its transport is the world's replay: nothing is sent off the host.
// - **AC1:** each request asks the configured reasoning, read from the body the transport received; and
//   the wrapper asks it of `estimate` as of `stream`, read by a recording client, since `model`'s own
//   estimate reads no reasoning.
// - **AC2:** a body over the bound is refused before it is sent. The production bound and LV-01's leg
//   bound (ADR-420), which the paid evidence ran through, answer alike.
import type { contracts, contractsModel, model } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { asking, bodyBounded } from "../src/production.js";
import {
  CHECK,
  type WorldOptions,
  answer,
  composedWorld,
  recordsOf,
  sessionOf,
  until,
  verification,
} from "./composed-world.js";
import { bodyBound } from "./legs/lv01.js";

type Tag = "coding" | "conversation";
type Records = readonly contracts.EventEnvelope[];
const OFF = { mode: "off" } as const;
/** Two model calls: the first asks for a file, the second ends the run. */
const TWO = [
  answer("Look", [{ tool: "read", id: "t1", input: { path: "a.txt" } }]),
  answer("Done"),
];
const of = (rs: Records, kind: string) =>
  rs.filter((r) => r.kind === kind).map((r) => r.payload as Record<string, unknown>);

/** One run of `tag` over the production inputs `production` gives, driven to its end. */
async function ran(
  production: WorldOptions["production"],
  tag: Tag = "conversation",
  script = TWO,
) {
  const cw = composedWorld("fix24", script, { check: true, production: production ?? {} });
  const e = await cw.start();
  const { config, task } = verification(cw.workspace);
  const { argv: _argv, ...command } = config;
  const started = await e.engine.onboard(sessionOf(e), {
    operationId: "op-fix24",
    definition: tag,
    answers: { testArgv: async () => [CHECK], unverified: async () => undefined },
    ...(tag === "coding" ? { task: { command, fields: task } as never } : {}),
  });
  if (!started.ok) {
    throw new Error(started.error.code);
  }
  const { run } = started.value;
  const ends = ["completed", "failed", "budget_exhausted", "cancelled", "refused"];
  await until(async () =>
    (await recordsOf(e, run)).some((r) => ends.some((x) => r.kind === `ledger.run.${x}`)),
  );
  return { e, records: await recordsOf(e, run), bodies: cw.bodies() };
}
const bytesOf = (body: object | undefined) => new TextEncoder().encode(JSON.stringify(body)).length;

describe("runs.reasoning (FIX.24 AC1)", () => {
  it("asks the configured mode of every request, and nothing without the member", async () => {
    const [off, none] = [await ran({ reasoning: OFF }), await ran({})];
    expect(off.bodies.map((b) => b.thinking)).toEqual([{ type: "disabled" }, { type: "disabled" }]);
    expect(none.bodies.map((b) => "thinking" in b)).toEqual([false, false]);
    for (const { records } of [off, none]) {
      expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    }
    // The bound client is `model`'s default one: each call records the adapter it records unbound.
    const bounded = await ran({ reasoning: OFF, maxRequestBytes: 1_000_000 });
    const adapters = [none, off, bounded].map((r) =>
      of(r.records, "model.call.requested").map((p) => p.adapter),
    );
    expect(adapters[0]).toHaveLength(2);
    expect(adapters[0]?.[0]).toMatchObject({ kind: expect.any(String) as string });
    expect([adapters[1], adapters[2]]).toEqual([adapters[0], adapters[0]]);
  }, 120_000);

  it("asks it of the estimate as of the stream, over whatever the request asked", async () => {
    const seen: [string, unknown][] = [];
    const recording = {
      capabilities: () => undefined,
      estimate: (q: contractsModel.ModelRequest) => void seen.push(["estimate", q.reasoning]),
      stream: (q: contractsModel.ModelRequest) => (seen.push(["stream", q.reasoning]), []),
    } as unknown as contractsModel.ModelClient;
    const client = asking(OFF, recording);
    const request = { reasoning: { mode: "provider-default" } } as contractsModel.ModelRequest;
    client.estimate(request);
    client.stream(request, {} as never);
    expect(seen).toEqual([
      ["estimate", OFF],
      ["stream", OFF],
    ]);
    expect(request.reasoning).toEqual({ mode: "provider-default" });
  });
});

describe("runs.maxRequestBytes (FIX.24 AC2)", () => {
  it("sends a body of exactly the bound, and refuses one byte more before it is sent", async () => {
    const [free] = (await ran({}, "conversation", [answer("Done")])).bodies;
    const max = bytesOf(free);
    const at = await ran({ maxRequestBytes: max }, "conversation", [answer("Done")]);
    expect([at.bodies.map(bytesOf), at.records.at(-1)?.kind]).toEqual([
      [max],
      "ledger.run.completed",
    ]);
    const over = await ran({ maxRequestBytes: max - 1 }, "conversation", [answer("Done")]);
    const failed = of(over.records, "model.call.failed");
    expect(over.bodies).toEqual([]);
    expect(failed.map((p) => p.error)).toEqual([{ class: "invalid_request", retryable: false }]);
    expect(of(over.records, "model.call.completed")).toEqual([]);
    expect(over.records.at(-1)?.kind).toBe("ledger.run.failed");
  }, 120_000);

  const MAX = 64;
  const text = (n: number) => "x".repeat(n);
  it.each([
    ["under it", text(MAX - 1), "message"],
    ["at it", text(MAX), "message"],
    ["over it", text(MAX + 1), "bounds_exceeded"],
    ["at it in bytes, under it in characters", `é${text(MAX - 2)}`, "message"],
    ["over it in bytes, at it in characters", `é${text(MAX - 1)}`, "bounds_exceeded"],
    ["at it as bytes", new Uint8Array(MAX), "message"],
    ["over it as bytes", new Uint8Array(MAX + 1), "bounds_exceeded"],
    ["of a form not read", new Blob([text(1)]), "bounds_exceeded"],
    ["absent", undefined, "bounds_exceeded"],
  ])("answers as the leg's bound does for a body %s", async (_name, body, first) => {
    const read = async (bounded: typeof bodyBounded) => {
      const sent: unknown[] = [];
      const inner = {
        async *open(_request: unknown, context: model.BackendContext) {
          await context.fetch("https://provider.test/v1/messages", { body } as RequestInit);
          yield { type: "message" } as const;
        },
      } as unknown as model.ModelBackend;
      const fetch = (_input: unknown, init?: RequestInit) => (
        sent.push(init?.body),
        Promise.resolve(new Response(""))
      );
      const parts: unknown[] = [];
      for await (const p of bounded(inner, MAX).open({} as never, { fetch } as never)) {
        parts.push(p.type === "refused" ? [p.refusal.code, p.refusal.path] : p.type);
      }
      return { parts, sent };
    };
    const production = await read(bodyBounded);
    const refused = first === "bounds_exceeded";
    expect(production).toEqual({
      parts: [refused ? [first, ["request", "body"]] : first],
      sent: refused ? [] : [body],
    });
    expect(production).toEqual(await read(bodyBound));
  });

  it("passes on a backend's own failure, which is no refusal of the bound", async () => {
    const inner = {
      // eslint-disable-next-line require-yield -- the backend fails before its first part
      async *open() {
        throw new TypeError("the backend's own");
      },
    } as unknown as model.ModelBackend;
    const parts = bodyBounded(inner, MAX).open({} as never, {} as never);
    await expect(parts[Symbol.asyncIterator]().next()).rejects.toThrow("the backend's own");
  });
});
