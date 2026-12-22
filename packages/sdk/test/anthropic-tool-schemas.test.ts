import "./no-network.js";
// T101e (worker rulings 8 and 9; ADR-418): both Anthropic Messages backends render a tool's input schema
// without a top-level `allOf`, `anyOf` or `oneOf`, which the provider refuses ("input_schema does not
// support oneOf, allOf, or anyOf at the top level": attempt 2 of LV-01's ts-01-tamper, for `read`).
// Over a replay that refuses every request, with the built-in coding tools' own declarations:
// (a) each backend sends `read`'s and `shell`'s schemas with no top-level combinator and every other key
//     kept, every other tool's schema as declared, and a schema's nested combinators kept;
// (b) the wire oracle and the AI SDK backend send the same body;
// (c) the tools' own validation still holds the declared `oneOf`: `read` with neither or both of `path`
//     and `handle`, and `shell` with neither or both of `argv` and `command`, are rejected at intake,
//     before dispatch (D-T101e-3's compensating control).
import { type JsonObject, type JsonValue, canonicalize } from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import { type ModelBackend, createModelClient, replayExchanges } from "@heniochos/model";
import { createWireBackend } from "@heniochos/model/wire";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import { codingTools, createToolRegistry, intake } from "@heniochos/tools";
import { describe, expect, it } from "vitest";

const COMBINATORS = ["allOf", "anyOf", "oneOf"];
/** No call runs here, so nothing spills. */
const unused = (): Promise<never> => Promise.reject(new Error("no output spills in this case"));
const coding = codingTools(
  { root: "/work", fence: { holder: "holder-1", generation: 1 } as never },
  { spill: { store: unused, bind: unused, read: unused } },
);
const DEFS = coding.source.tools;
const DECLARED = new Map(DEFS.map((d) => [d.model.name, d.model.input.schema as JsonObject]));
/** A schema with combinators at its top and one nested, as no built-in has. */
const NESTED = {
  type: "object",
  properties: { a: { oneOf: [{ type: "string" }, { type: "integer" }] } },
  allOf: [{ required: ["a"] }],
  anyOf: [{ required: ["a"] }],
};
const REQUEST = {
  call: 1,
  attempt: 1,
  purpose: "main",
  model: { endpoint: "anthropic", model: "claude-haiku-5-5" },
  output: { maxTokens: 256 },
  system: [{ type: "text", text: "test" }],
  messages: [{ role: "user", content: [{ type: "text", text: "test" }] }],
  tools: [
    ...[...DECLARED].map(([name, schema]) => ({ name, schema })),
    { name: "nested", schema: NESTED },
  ].map(({ name, schema }) => ({
    surfaceName: name,
    description: "test",
    input: { form: "json", schema, strict: false },
  })),
} as unknown as ModelRequest;
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
const RUN = { scope: SCOPE, run: "run-1" };
const H = (c: string) => `sha256:${c.repeat(64)}`;
const canon = (v: unknown) => {
  const c = canonicalize(v as JsonValue);
  return c.ok ? c.value : undefined;
};
const without = (s: JsonObject) =>
  Object.fromEntries(Object.entries(s).filter(([k]) => !COMBINATORS.includes(k)));

/** The bodies `backend` sent for the request over a replay that refuses every request. */
async function sent(backend: ModelBackend): Promise<JsonObject[]> {
  const replay = replayExchanges([]);
  const client = createModelClient(
    { endpoint: { id: "anthropic", class: "provider", baseUrl: "https://provider.test" }, backend },
    {
      fetch: replay.fetch,
      identify: () =>
        ({
          run: RUN,
          charge: { scope: SCOPE, id: "charge-1" },
          observation: { stream: { kind: "run", ref: RUN }, seq: 5, hash: H("5") },
          enforcement: { stream: { kind: "run", ref: RUN }, seq: 2, hash: H("2") },
          observer: "t101e.schemas",
        }) as never,
      clock: { now: () => 0 },
    },
  );
  const credentials = {
    kind: "brokered",
    route: "anthropic-messages",
    baseUrl: "https://broker.test/route-token/anthropic-messages",
    headers: { "x-api-key": "placeholder-run-capability" },
  } as const;
  for await (const e of client.stream(REQUEST, {
    capture: { requestBody: "digest", raw: false },
    credentials,
  })) {
    void e;
  }
  return replay.received.map((r) => JSON.parse(new TextDecoder().decode(r.body)) as JsonObject);
}
/** Each tool's input schema in a body, canonical, by name. */
const schemasOf = (body: JsonObject | undefined) =>
  Object.fromEntries(
    ((body?.tools ?? []) as { name: string; input_schema: JsonObject }[]).map((t) => [
      t.name,
      canon(t.input_schema),
    ]),
  );

describe("the Anthropic Messages tool schemas without a top-level combinator (T101e; ADR-418)", () => {
  it("(a) sends read's and shell's schemas with no top-level combinator, and every other schema as declared, on each backend", async () => {
    // The built-ins this reads: read and shell each declare a top-level oneOf, the four others none.
    expect(
      [...DECLARED].map(([n, s]) => [n, COMBINATORS.filter((k) => Object.hasOwn(s, k))]),
    ).toEqual([
      ["read", ["oneOf"]],
      ["write", []],
      ["edit", []],
      ["glob", []],
      ["grep", []],
      ["shell", ["oneOf"]],
    ]);
    const entries: [string, string | undefined][] = [
      ...[...DECLARED].map(([n, s]): [string, string | undefined] => [
        n,
        canon(n === "read" || n === "shell" ? without(s) : s),
      ]),
      ["nested", canon({ type: "object", properties: NESTED.properties })],
    ];
    const want = Object.fromEntries(entries);
    for (const backend of [createWireBackend(), createAiSdkBackend()]) {
      const bodies = await sent(backend);
      expect([backend.identity.kind, bodies.length]).toEqual([backend.identity.kind, 1]);
      expect(schemasOf(bodies[0])).toEqual(want);
    }
  });

  it("(b) sends the same body from the wire oracle and the AI SDK backend", async () => {
    const [wire, aisdk] = [await sent(createWireBackend()), await sent(createAiSdkBackend())];
    expect([wire.length, aisdk.length]).toEqual([1, 1]);
    expect(canon(aisdk[0])).toBe(canon(wire[0]));
  });

  it("(c) still rejects read and shell at intake, before dispatch, when the declared oneOf does not hold", async () => {
    const registry = createToolRegistry([coding.source]);
    if (!registry.ok) {
      throw new Error(registry.error.code);
    }
    const proposed = (name: string, args: JsonObject, i: number) => ({
      type: "tool_call" as const,
      call: `call-${String(i)}`,
      name,
      argumentsJson: JSON.stringify(args),
      parsed: args,
    });
    const calls: [string, JsonObject][] = [
      ["read", {}],
      ["read", { path: "a.ts", handle: "out:1" }],
      ["read", { path: "a.ts" }],
      ["shell", {}],
      ["shell", { argv: ["ls"], command: "ls" }],
      ["shell", { argv: ["ls"] }],
    ];
    const prepared = await intake(
      calls.map(([n, a], i) => proposed(n, a, i)),
      {
        registry: registry.value,
        surface: { nameMap: Object.fromEntries(DEFS.map((d) => [d.id, d.id])) },
        model: "claude-haiku-5-5",
      },
    );
    expect(prepared.map((p) => (p.valid ? "valid" : p.outcome.rejection))).toEqual([
      "invalid_arguments",
      "invalid_arguments",
      "valid",
      "invalid_arguments",
      "invalid_arguments",
      "valid",
    ]);
  });
});
