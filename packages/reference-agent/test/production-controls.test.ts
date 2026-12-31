import "./no-network.js";
// FIX.24 (ADR-461): the production run's controls, over T95a.1's composed world. Each run takes
// `productionRun`'s launch inputs with the world's fixture backend added, so none is placed in the
// composition's own sandbox, and its transport is the world's replay: nothing is sent off the host.
// - **AC1:** each request asks the configured reasoning, read from the body the transport received; and
//   the wrapper asks it of `estimate` as of `stream`, read by a recording client, since `model`'s own
//   estimate reads no reasoning.
// - **AC2:** a body over the bound is refused before it is sent. The production bound and LV-01's leg
//   bound (ADR-420), which the paid evidence ran through, answer alike.
// - **AC3:** each completed call's own cost record is priced from the configured table, whose digest
//   stands beside both shipped definitions' plans. The run's ending does not tell a missing table
//   apart: the guard charges the call from the tariff, so an unpriced call's run completes too.
// - **AC4:** a coding and a conversation run are each held to the configured envelope, stated by a
//   `trust/` document or by an embedder; a host's own definitions beside it are refused.
import {
  contracts,
  type contractsModel,
  model,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { type ReferenceBindings, createReferenceEngine } from "../src/index.js";
import { asking, bodyBounded } from "../src/production.js";
import {
  CAPABILITIES,
  CHECK,
  LIMITS,
  TARIFF,
  type WorldOptions,
  answer,
  composedWorld,
  recordsOf,
  sessionOf,
  until,
  verification,
} from "./composed-world.js";
import { PRICES } from "./legs/lv01-fixture-support.js";
import { bodyBound } from "./legs/lv01.js";
import { CONFIG, MODEL, bindings, fakeComposition, world } from "./support.js";

type Tag = "coding" | "conversation";
const TAGS: readonly Tag[] = ["coding", "conversation"];
type Records = readonly contracts.EventEnvelope[];
const OFF = { mode: "off" } as const;
/** Two model calls: the first asks for a file, the second ends the run. */
const TWO = [
  answer("Look", [{ tool: "read", id: "t1", input: { path: "a.txt" } }]),
  answer("Done"),
];
const of = (rs: Records, kind: string) =>
  rs.filter((r) => r.kind === kind).map((r) => r.payload as Record<string, unknown>);

/**
 * One run of `tag` over the production inputs `production` gives, stated by an embedder or, with
 * `document`, by the world's `trust/` document, driven to its end.
 */
async function ran(
  production: NonNullable<WorldOptions["production"]>,
  tag: Tag = "conversation",
  script = TWO,
  document = false,
) {
  const cw = composedWorld("fix24", script, { check: true, production, document });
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

/** The digest record and binding of the run's plan. */
const planOf = (rs: Records) =>
  of(rs, "compose.plan.bound")[0]?.binding as {
    readonly definitionDigest: string;
    readonly bindings: Record<string, string>;
  };
/**
 * The definitions `createReferenceEngine` hands its composition, or its refusal, over `runs`, and each
 * member of the host binding it read.
 */
async function handed(runs?: object, more: Partial<ReferenceBindings> = {}) {
  const c = fakeComposition();
  const w = world("fix24-handed");
  const touched: PropertyKey[] = [];
  const host = new Proxy(w.host, {
    get: (target, key) => (touched.push(key), Reflect.get(target, key) as unknown),
  });
  const base = { limits: LIMITS, workspace: "/fixture/workspace", tariff: TARIFF };
  const admission = { mode: "interactive", channel: true };
  const given = runs && { runs: { ...base, admission, capabilities: [CAPABILITIES], ...runs } };
  const answered = await createReferenceEngine(
    { ...CONFIG, ...given } as never,
    bindings(w, { createComposition: c.create, host, ...more }),
  );
  const refused = answered.ok ? undefined : answered.error;
  return { definitions: c.constructed[0]?.deps.runs.definitions, refused, touched };
}
const SHIPPED = {
  coding: referenceCodingDefinition({ model: MODEL }),
  conversation: referenceConversationDefinition({ model: MODEL }),
};
const CAPABILITIES_DIGEST = contracts.unwrap(contracts.digest([CAPABILITIES] as never), "fix24");

describe("runs.prices (FIX.24 AC3)", () => {
  it.each(TAGS)(
    "prices each completed call of a %s run from the table",
    async (tag) => {
      const { e, records } = await ran({ prices: PRICES }, tag);
      const store = contracts.unwrap(e.composition.store(), "fix24");
      const costs = of(records, "model.call.completed").map(async (p) => {
        const read = await store.ledger.reader.content(p.cost as contracts.ContentRef);
        const text = read.state === "ok" ? new TextDecoder().decode(read.bytes) : "null";
        return model.effectiveCost(JSON.parse(text) as contractsModel.CostRecord);
      });
      // Three input tokens and two output tokens, at 3 and 9 a million.
      const amount = { currency: "USD", amount: { coefficient: "27", scale: 6 } };
      expect(await Promise.all(costs)).toEqual([
        expect.objectContaining({ state: "priced", amount }),
        expect.objectContaining({ state: "priced", amount }),
      ]);
      expect(records.at(-1)?.kind).toBe("ledger.run.completed");
      expect(planOf(records).bindings).toMatchObject({
        priceTable: PRICES.digest,
        capabilities: CAPABILITIES_DIGEST,
      });
    },
    120_000,
  );

  it("records the table's and the capabilities' digests beside both shipped plans alone", async () => {
    const beside = { priceTable: PRICES.digest, capabilities: CAPABILITIES_DIGEST };
    const { definitions } = await handed({ prices: PRICES });
    expect(definitions).toEqual({
      coding: { ...SHIPPED.coding, plan: { ...SHIPPED.coding.plan, beside } },
      conversation: { ...SHIPPED.conversation, plan: { ...SHIPPED.conversation.plan, beside } },
    });
  });
});

describe("runs.envelope (FIX.24 AC4)", () => {
  /** T105e's limits, with one model call allowed. */
  const ENVELOPE = {
    budget: { cost_usd: { coefficient: "30", scale: 2 }, model_calls: 1 },
    guards: { maxIdenticalToolErrors: 5 },
  };
  it.each(TAGS)(
    "holds a %s run to it and records it on its header, from a document and from an embedder",
    async (tag) => {
      const [document, embedder] = [
        await ran({ envelope: ENVELOPE }, tag, TWO, true),
        await ran({ envelope: ENVELOPE }, tag),
      ];
      for (const { records, bodies } of [document, embedder]) {
        expect(of(records, "ledger.run.created")[0]?.effectiveEnvelope).toMatchObject({
          profile: "default@1",
          ...ENVELOPE,
        });
        expect(bodies).toHaveLength(1);
        expect(records.at(-1)).toMatchObject({
          kind: "ledger.run.budget_exhausted",
          payload: { dimension: "model_calls", limit: 1 },
        });
      }
      // The same members give the same definition by either route; other members give another.
      const free = planOf((await ran({}, tag)).records);
      expect(planOf(document.records)).toEqual(planOf(embedder.records));
      expect(planOf(document.records).definitionDigest).not.toBe(free.definitionDigest);
    },
    120_000,
  );

  it.each(TAGS)(
    "sends no call of a %s run whose cost it cannot cover",
    async (tag) => {
      const limit = { coefficient: "1", scale: 6 };
      const { records, bodies } = await ran({ envelope: { budget: { cost_usd: limit } } }, tag);
      expect(bodies).toEqual([]);
      expect(records.at(-1)).toMatchObject({
        kind: "ledger.run.budget_exhausted",
        payload: { dimension: "cost_usd", limit },
      });
    },
    120_000,
  );

  it("stands in the settings and the plan of both shipped definitions alone", async () => {
    const envelope = { profile: "default@1", set: ENVELOPE };
    const bound = <D extends { settings: object; plan: { bindings: object } }>(d: D) => ({
      ...d,
      settings: { ...d.settings, envelope },
      plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } },
    });
    expect((await handed({ envelope: ENVELOPE })).definitions).toEqual({
      coding: bound(SHIPPED.coding),
      conversation: bound(SHIPPED.conversation),
    });
  });

  it("changes neither shipped definition without the members", async () => {
    expect((await handed()).definitions).toEqual(SHIPPED);
    expect((await handed({ reasoning: OFF, maxRequestBytes: 1 })).definitions).toEqual(SHIPPED);
  });

  it.each([
    ["envelope", { budget: { cost: 1 } }],
    ["prices", { ...PRICES, entries: [] }],
  ])("refuses an embedder's invalid runs.%s at the engine's start (%#)", async (member, value) => {
    expect(await handed({ [member]: value })).toMatchObject({
      definitions: undefined,
      refused: { code: "config_invalid", path: ["config", "runs", member] },
      touched: [],
    });
  });

  it.each([
    ["envelope", ENVELOPE],
    ["prices", PRICES],
  ])(
    "refuses runs.%s beside a host's own definitions, before any binding is called",
    async (member, value) => {
      const definitions = { coding: SHIPPED.coding };
      expect(await handed({ [member]: value }, { definitions })).toMatchObject({
        definitions: undefined,
        refused: { code: "config_invalid", path: ["config", "runs", member] },
        touched: [],
      });
      // Without the member, the host is read and its definitions are the ones handed on.
      const own = await handed({ reasoning: OFF }, { definitions });
      expect(own.definitions).toBe(definitions);
      expect(own.touched).not.toEqual([]);
    },
  );
});
