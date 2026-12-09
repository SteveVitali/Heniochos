// T44 AC1–AC4 and AC7 at the fixture layer: `createModelClient` over the wire backend and an
// in-process replay of synthetic exchanges. No test reaches a network (`no-network.ts`).
import "./no-network.js";
import { createHash } from "node:crypto";
import { RefusedError, canonicalize, refusal } from "@heniochos/contracts";
import {
  NO_KNOBS,
  MODEL_EVENT_TYPES,
  checkEventStream,
  createModelClient,
  parseToolArguments,
  replayExchanges,
} from "@heniochos/model";
import { createWireBackend, renderAnthropicRequest } from "@heniochos/model/wire";
import type { ModelEvent } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import {
  BASE,
  CUT,
  LENGTH,
  NOT_FOUND,
  RATE_LIMITED,
  REASONING,
  REPEATED,
  SIGNATURE,
  STALL,
  STREAM_ERROR,
  TEXT,
  TOOL,
  TOOL_ARGS,
  UNLISTED_STOP,
  memoryContent,
  request,
} from "./fixtures/exchanges.fixture.js";
import { CAPS, MODEL } from "./fixtures/model.fixture.js";
import { CALL, collect, config, deps, mutantBackend, run, types, warningCodes } from "./support.js";

const sha = (b: Uint8Array) => `sha256:${createHash("sha256").update(b).digest("hex")}`;
const ALL = {
  TEXT,
  TOOL,
  LENGTH,
  REASONING,
  UNLISTED_STOP,
  CUT,
  STREAM_ERROR,
  NOT_FOUND,
  RATE_LIMITED,
};
const of = <T extends ModelEvent["type"]>(events: readonly ModelEvent[], t: T) =>
  events.filter((e): e is Extract<ModelEvent, { type: T }> => e.type === t);

describe("stream normalization and the terminal invariant (AC1; REQ-KRN-300)", () => {
  it("yields only ModelEvent kinds and exactly one terminal, last, with usage and cost, for every exchange", async () => {
    const seen = new Set<string>();
    for (const [name, x] of Object.entries(ALL)) {
      const { events } = await run(x, {
        call: { ...CALL, capture: { requestBody: "digest", raw: true } },
      });
      expect(checkEventStream(events), name).toBeUndefined();
      for (const t of types(events)) {
        seen.add(t);
      }
    }
    const aborted = await run(STALL, { options: { signal: AbortSignal.abort() } });
    expect(checkEventStream(aborted.events)).toBeUndefined();
    for (const t of types(aborted.events)) {
      seen.add(t);
    }
    // Every C0 kind is produced; provider_tool needs provider-executed tools, which no round-1 leg enables (D-T41-3).
    expect([...seen].sort()).toEqual(MODEL_EVENT_TYPES.filter((t) => t !== "provider_tool").sort());
  });

  it("the invariant refuses two terminals, none, a terminal not last, an unknown kind and a terminal without accounting", async () => {
    const { events } = await run(TEXT);
    const fin = events[events.length - 1] as ModelEvent;
    const body = events.slice(0, -1);
    expect(checkEventStream([...body, fin, fin])?.code).toBe("terminal_repeated");
    expect(checkEventStream(body)?.code).toBe("terminal_missing");
    expect(checkEventStream([fin, ...body])?.code).toBe("terminal_not_last");
    expect(checkEventStream([...body, { type: "text_start" } as never, fin])?.code).toBe(
      "event_kind_unknown",
    );
    expect(
      checkEventStream([...body, { type: "error", error: { class: "unknown", retryable: false } }])
        ?.code,
    ).toBe("terminal_unaccounted");
  });

  it("a backend that reports two stops or none still ends in exactly one typed terminal", async () => {
    const twice = {
      ...TEXT,
      response: {
        ...TEXT.response,
        chunks: [...TEXT.response.chunks, TEXT.response.chunks.at(-1) as string],
      },
    };
    const a = await run(twice);
    expect([checkEventStream(a.events), a.terminal.type, warningCodes(a.events)]).toEqual([
      undefined,
      "error",
      ["part_after_stop"],
    ]);
    const b = await run({
      ...TEXT,
      response: { ...TEXT.response, chunks: TEXT.response.chunks.slice(0, -1) },
    });
    expect([
      checkEventStream(b.events),
      b.terminal.type === "error" && b.terminal.error.class,
    ]).toEqual([undefined, "transport"]);
  });

  it("a response that opens one tool call id twice ends in an error terminal, emitting no call (T94n.8a)", async () => {
    const { events, terminal } = await run(REPEATED);
    expect([checkEventStream(events), warningCodes(events), of(events, "tool_call")]).toEqual([
      undefined,
      ["tool_call_id_repeated", "usage_incomplete"],
      [],
    ]);
    expect(terminal).toMatchObject({
      type: "error",
      error: { class: "unknown", retryable: false },
    });
    // Only within one response: a later response's call may reuse an earlier response's id.
    const replay = replayExchanges([TOOL, TOOL]);
    const client = createModelClient(config(), deps(replay.fetch));
    const later = [
      await collect(client.stream(request(), CALL)),
      await collect(client.stream(request(), CALL)),
    ];
    const ends = later.map((e) => [
      ...of(e, "tool_call").map((c) => c.call),
      of(e, "finish")[0]?.stop,
    ]);
    expect(ends).toEqual([
      ["call-test-1", "tool_use"],
      ["call-test-1", "tool_use"],
    ]);
  });

  it("finish carries the mapped stop with its raw value, the response model and priced usage", async () => {
    const { terminal } = await run(TEXT);
    expect(terminal).toMatchObject({
      type: "finish",
      stop: "end_turn",
      rawStop: "end_turn",
      responseModel: "test-model-alpha-snapshot",
      reasoningBlocks: 0,
      toolCalls: 0,
    });
    const f = terminal as Extract<ModelEvent, { type: "finish" }>;
    expect(
      [f.usage.input.uncached, f.usage.output.total].map((v) => v.state === "known" && v.value),
    ).toEqual(["12", "7"]);
    expect(f.cost.estimated.state).toBe("known");
    const unlisted = await run(UNLISTED_STOP);
    expect(unlisted.terminal).toMatchObject({
      type: "finish",
      stop: "unknown",
      rawStop: "test_unlisted_stop",
    });
    expect(
      (unlisted.terminal as Extract<ModelEvent, { type: "finish" }>).usage.output.total.state,
    ).toBe("missing");
    expect(
      (unlisted.terminal as Extract<ModelEvent, { type: "finish" }>).cost.estimated.state,
    ).toBe("unknown");
  });

  it("yields start before dispatch: nothing is sent until the consumer pulls past it, and nothing at all if it stops there", async () => {
    const replay = replayExchanges([TEXT]);
    const stream = createModelClient(config(), deps(replay.fetch)).stream(request(), CALL);
    const it1 = stream[Symbol.asyncIterator]();
    const typeOf = (r: IteratorResult<ModelEvent>) => (r.done ? undefined : r.value.type);
    expect(typeOf(await it1.next())).toBe("start");
    expect(replay.received.length).toBe(0);
    expect(typeOf(await it1.next())).toBe("text_delta");
    expect(replay.received.length).toBe(1);
    await it1.return?.(undefined);
    const quiet = replayExchanges([TEXT]);
    for await (const e of createModelClient(config(), deps(quiet.fetch)).stream(request(), CALL)) {
      if (e.type === "start") {
        break;
      }
    }
    expect(quiet.received.length).toBe(0);
  });

  it("classifies provider failures from type and status together, keeping retry-after", async () => {
    expect((await run(NOT_FOUND)).terminal).toMatchObject({
      type: "error",
      error: { class: "not_found", status: 404, providerType: "not_found_error", retryable: false },
    });
    expect((await run(RATE_LIMITED)).terminal).toMatchObject({
      type: "error",
      error: { class: "unknown", status: 429, retryAfterMs: 3000 },
    });
    expect((await run(STREAM_ERROR)).terminal).toMatchObject({
      type: "error",
      error: { class: "unknown", providerType: "test_unlisted_error" },
    });
  });
});

describe("interrupted streams keep partial usage (AC2; REQ-KRN-309)", () => {
  const partial = (events: readonly ModelEvent[]) => {
    const t = events[events.length - 1] as Extract<ModelEvent, { type: "aborted" | "error" }>;
    const u = t.usage!;
    return {
      input: u.input.uncached.state === "known" ? u.input.uncached.value : u.input.uncached.state,
      output:
        u.output.total.state === "unknown"
          ? `unknown/${u.output.total.reason}`
          : u.output.total.state,
      missing: u.coverage.missing,
      cost: t.cost!.estimated.state,
    };
  };
  it("an abort keeps the input counts sent, flags the running output count, and charges no zero", async () => {
    const ac = new AbortController();
    const replay = replayExchanges([STALL]);
    const events: ModelEvent[] = [];
    for await (const e of createModelClient(config(), deps(replay.fetch)).stream(request(), CALL, {
      signal: ac.signal,
    })) {
      events.push(e);
      if (e.type === "text_delta") {
        ac.abort(new Error("test stop"));
      }
    }
    expect(events.at(-1)).toMatchObject({ type: "aborted", by: "signal" });
    expect(partial(events)).toEqual({
      input: "12",
      output: "unknown/aborted",
      missing: ["output.total"],
      cost: "unknown",
    });
    expect(warningCodes(events)).toEqual(["usage_incomplete"]);
  });
  it("a timeout ends aborted by timeout with the same partial usage", async () => {
    const { events } = await run(STALL, { options: { timeoutMs: 25 } });
    expect(events.at(-1)).toMatchObject({ type: "aborted", by: "timeout" });
    expect(partial(events).output).toBe("unknown/aborted");
  });
  it("a cut connection ends in a transport error with the same partial usage", async () => {
    const { events } = await run(CUT);
    expect(events.at(-1)).toMatchObject({
      type: "error",
      error: { class: "transport", retryable: true },
    });
    expect(partial(events)).toMatchObject({ input: "12", output: "unknown/aborted" });
  });
  it("a connection closed after the stop still finishes, with a warning", async () => {
    const { events } = await run({ ...TEXT, response: { ...TEXT.response, end: "cut" } });
    expect([events.at(-1)?.type, warningCodes(events)]).toEqual(["finish", ["failure_after_stop"]]);
  });
  it("an abort before dispatch sends nothing and ends aborted", async () => {
    const { events, replay } = await run(TEXT, { options: { signal: AbortSignal.abort() } });
    expect([types(events).at(-1), replay.received.length]).toEqual(["aborted", 0]);
  });
});

describe("tool-call completeness (AC3; REQ-KRN-311)", () => {
  it("emits a tool call only when complete, with the exact argument string and its parse", async () => {
    const { events } = await run(TOOL);
    const deltas = of(events, "tool_input_delta")
      .map((e) => e.delta)
      .join("");
    const [call] = of(events, "tool_call");
    expect([deltas, call?.argumentsJson, call?.parsed]).toEqual([
      TOOL_ARGS,
      TOOL_ARGS,
      JSON.parse(TOOL_ARGS),
    ]);
    expect(types(events).indexOf("tool_call")).toBeGreaterThan(
      types(events).lastIndexOf("tool_input_delta"),
    );
    expect(events.at(-1)).toMatchObject({ type: "finish", stop: "tool_use", toolCalls: 1 });
  });
  it("never emits a partial call from a cut stream", async () => {
    const cut = {
      ...TOOL,
      response: { ...TOOL.response, chunks: TOOL.response.chunks.slice(0, 3), end: "cut" as const },
    };
    const { events } = await run(cut);
    expect([
      of(events, "tool_call").length,
      of(events, "tool_input_delta").length,
      events.at(-1)?.type,
    ]).toEqual([0, 1, "error"]);
  });
  it("a length-truncated call carries its exact string, a typed malformed parse, and the max_tokens stop", async () => {
    const { events } = await run(LENGTH);
    expect(of(events, "tool_call")[0]).toMatchObject({
      argumentsJson: '{"path":"src/a.',
      parsed: { malformed: "invalid_json" },
    });
    expect(events.at(-1)).toMatchObject({ type: "finish", stop: "max_tokens" });
    expect(parseToolArguments("[1]")).toEqual({ malformed: "not_an_object" });
  });
});

describe("the request digest, the added-content list and the knobs (AC4; REQ-KRN-312)", () => {
  it("records the digest of exactly the bytes the fake fetch received, the canonical rendering", async () => {
    const { events, replay } = await run(TEXT);
    const start = of(events, "start")[0];
    const body = (replay.received[0] as { body: Uint8Array }).body;
    expect(start?.request.digest).toBe(sha(body));
    expect(new TextDecoder().decode(body)).toBe(
      (canonicalize(renderAnthropicRequest(request())) as { value: string }).value,
    );
    expect(start?.request.injected).toEqual([]);
  });
  it("by policy stores the body through the content store, and refuses the policy without one", async () => {
    const content = memoryContent();
    const { events, replay } = await run(TEXT, {
      call: { ...CALL, capture: { requestBody: "digest+artifact", raw: false } },
      deps: { content },
    });
    const ref = of(events, "start")[0]?.request.ref;
    expect(ref && content.items.get(ref.digest)).toEqual(
      (replay.received[0] as { body: Uint8Array }).body,
    );
    const refused = await run(TEXT, {
      call: { ...CALL, capture: { requestBody: "digest+artifact", raw: false } },
    });
    expect([
      warningCodes(refused.events)[0],
      refused.terminal.type === "error" && refused.terminal.error.class,
      refused.replay.received.length,
    ]).toEqual(["content_missing", "invalid_request", 0]);
  });
  it("ends a refused body store error with nothing sent, the stream and the backend's iterator settled (T94o AC5b)", async () => {
    // A content port refusing as the composed run's can; the backend's iterator notes its `return`
    // settling.
    const content = {
      ...memoryContent(),
      request: async () => ({
        ok: false as const,
        error: refusal("keystore_unavailable", "the content keystore is unavailable"),
      }),
    };
    let returned = false;
    const wire = createWireBackend();
    const backend = mutantBackend((ctx) => ctx, {
      open: (req, ctx) => {
        const it = wire.open(req, ctx)[Symbol.asyncIterator]();
        const settle = async () => {
          const r = await it.return?.();
          returned = true;
          return r ?? { done: true as const, value: undefined };
        };
        return { [Symbol.asyncIterator]: () => ({ next: () => it.next(), return: settle }) };
      },
    });
    // The case's own bound, under the test's timeout and cleared on the good path: a hang fails by
    // name.
    let timer: NodeJS.Timeout | undefined;
    const bound = new Promise<"bound">((resolve) => (timer = setTimeout(resolve, 2_000, "bound")));
    const done = await Promise.race([
      run(TEXT, {
        call: { ...CALL, capture: { requestBody: "digest+artifact", raw: false } },
        deps: { content },
        config: { backend },
      }),
      bound,
    ]).finally(() => clearTimeout(timer));
    expect(done).not.toBe("bound");
    const { events, terminal, replay } = done as Exclude<typeof done, "bound">;
    expect(terminal).toMatchObject({
      type: "error",
      error: { class: "unknown", retryable: false },
    });
    expect(warningCodes(events)).toContain("request_not_stored");
    expect([replay.received.length, returned]).toEqual([0, true]);
  }, 10_000);
  it("lists declared added content, and refuses an undeclared header, another destination and a second attempt", async () => {
    const declaring = mutantBackend((ctx) => (ctx.declare("knob:test-level", { level: 1 }), ctx));
    expect(
      of(
        (await run(TEXT, { config: { backend: declaring } })).events,
        "start",
      )[0]?.request.injected.map((x) => x.kind),
    ).toEqual(["knob:test-level"]);
    const header = mutantBackend((ctx) => ({
      ...ctx,
      fetch: (u, i) =>
        ctx.fetch(u, {
          ...i,
          headers: { ...(i?.headers as Record<string, string>), "x-test-undeclared": "1" },
        }),
    }));
    const elsewhere = mutantBackend((ctx) => ({
      ...ctx,
      fetch: (_u, i) => ctx.fetch("https://elsewhere.test/v1/messages", i),
    }));
    for (const [backend, code] of [
      [header, "undeclared_header"],
      [elsewhere, "destination_mismatch"],
    ] as const) {
      const r = await run(TEXT, { config: { backend } });
      expect(
        [types(r.events)[0], warningCodes(r.events)[0], r.replay.received.length],
        code,
      ).toEqual(["warning", code, 0]);
    }
    const retrying = mutantBackend((ctx) => ({
      ...ctx,
      fetch: async (u, i) => (await ctx.fetch(u, i), ctx.fetch(u, i)),
    }));
    const r = await run([TEXT, TEXT], { config: { backend: retrying } });
    expect([warningCodes(r.events), r.replay.received.length, checkEventStream(r.events)]).toEqual([
      ["attempt_exceeded", "usage_incomplete"],
      1,
      undefined,
    ]);
  });
  it("carries a backend's warnings: before dispatch on start, after it as events", async () => {
    const warning = mutantBackend(
      (ctx) => (
        ctx.warn("test_before"),
        {
          ...ctx,
          fetch: async (u, i) => {
            const res = await ctx.fetch(u, i);
            ctx.warn("test_after");
            return res;
          },
        }
      ),
    );
    const { events } = await run(TEXT, { config: { backend: warning } });
    expect([
      (of(events, "start")[0]?.warnings ?? []).map((w) => w.code),
      warningCodes(events),
    ]).toEqual([["test_before"], ["test_after"]]);
  });
  it("refuses an undeclared providerOptions key and a knob value outside its schema, before anything is sent", async () => {
    const undeclared = await run(TEXT, {
      request: request({ providerOptions: { test_option: {} } }),
    });
    expect([warningCodes(undeclared.events)[0], undeclared.replay.received.length]).toEqual([
      "knob_undeclared",
      0,
    ]);
    const knobs = {
      knobs: [
        {
          name: "test_level",
          schema: { type: "object" },
          default: {},
          effect: [{ observable: "model-request" }],
          effectTest: "test-level-effect",
        },
      ],
      readers: { test_level: (c: Record<string, unknown>) => c.test_level as never },
      effectTests: ["test-level-effect"],
    } as never;
    const backend = { ...createWireBackend(), knobs };
    const invalid = await run(TEXT, {
      config: { backend },
      request: request({ providerOptions: { test_level: [] as never } }),
    });
    expect(warningCodes(invalid.events)[0]).toBe("knob_value_invalid");
    expect(NO_KNOBS.knobs).toEqual([]);
  });
});

describe("credentials as handles, the endpoint and construction (AC5 dispatch; REQ-KRN-316)", () => {
  it("puts a direct credential in the slot at dispatch only, sends a brokered handle's route and placeholders, and refuses a provider call with none", async () => {
    const direct = await run(TEXT);
    expect(direct.replay.received[0]?.credentialHeaders).toEqual(["x-api-key"]);
    const brokered = await run(TEXT, {
      call: {
        ...CALL,
        credentials: {
          kind: "brokered",
          route: "route-1",
          baseUrl: "https://broker.test",
          headers: { "x-api-key": "placeholder-run-capability" },
        },
      },
    });
    expect([
      new URL(brokered.replay.received[0]?.url as string).origin,
      brokered.replay.received[0]?.credentialHeaders,
    ]).toEqual(["https://broker.test", ["x-api-key"]]);
    const none = await run(TEXT, { call: { capture: CALL.capture } });
    expect([warningCodes(none.events)[0], none.replay.received.length]).toEqual([
      "credentials_missing",
      0,
    ]);
    const local = await run(TEXT, {
      call: { capture: CALL.capture },
      config: { endpoint: { id: "anthropic", class: "local", baseUrl: BASE } },
    });
    expect([local.terminal.type, local.replay.received[0]?.credentialHeaders]).toEqual([
      "finish",
      [],
    ]);
  });
  it("refuses at construction without its seams, a backend digest, a mapped dialect or a base URL", () => {
    const fetch = replayExchanges([]).fetch;
    const code = (f: () => unknown) => {
      try {
        f();
      } catch (e) {
        return e instanceof RefusedError ? e.refusal.code : String(e);
      }
      return "none";
    };
    expect(
      code(() => createModelClient(config(), { identify: deps(fetch).identify } as never)),
    ).toBe("seam_missing");
    expect(
      code(() =>
        createModelClient(
          config({
            backend: { ...createWireBackend(), identity: { kind: "@test/x#y", version: "0.0.0" } },
          }),
          deps(fetch),
        ),
      ),
    ).toBe("adapter_digest_missing");
    expect(
      code(() =>
        createModelClient(
          config({ backend: { ...createWireBackend(), dialect: "gemini" } }),
          deps(fetch),
        ),
      ),
    ).toBe("dialect_unsupported");
    expect(
      code(() =>
        createModelClient(
          config({ endpoint: { id: "anthropic", class: "provider", baseUrl: "not a url" } }),
          deps(fetch),
        ),
      ),
    ).toBe("config_invalid");
    const unread = {
      knobs: [
        {
          name: "test_level",
          schema: {},
          default: {},
          effect: [{ observable: "model-request" }],
          effectTest: "t",
        },
      ],
      readers: {},
      effectTests: ["t"],
    } as never;
    expect(
      code(() =>
        createModelClient(
          config({ backend: { ...createWireBackend(), knobs: unread } }),
          deps(fetch),
        ),
      ),
    ).toBe("knob_registration_invalid");
  });
  it("answers capabilities only from bound records and estimates against the bound table", async () => {
    const client = createModelClient(
      config({ capabilities: [CAPS] }),
      deps(replayExchanges([]).fetch),
    );
    expect(await client.capabilities(MODEL)).toBe(CAPS);
    expect(
      await client.capabilities({ endpoint: "anthropic", model: "test-model-other" }),
    ).toMatchObject({ code: "capabilities_unknown" });
    expect(client.estimate(request()).cost.state).not.toBe("unpriced");
    const { prices: _unused, ...unbound } = config();
    expect(
      createModelClient(unbound, deps(replayExchanges([]).fetch)).estimate(request()).cost.state,
    ).toBe("unpriced");
  });
});

describe("reasoning blocks by reference, replayed byte-identical (AC7; REQ-KRN-310, NONE (later), fixture-verified)", () => {
  it("stores the continuation by reference and sends it back unchanged on replay", async () => {
    const content = memoryContent();
    const first = await run(REASONING, {
      deps: { content },
      request: request({ reasoning: { mode: "effort", effort: "high", display: "summary" } }),
    });
    const end = of(first.events, "reasoning_end")[0];
    expect([
      of(first.events, "reasoning_delta")
        .map((e) => e.delta)
        .join(""),
      end?.reasoning.text,
      end?.reasoning.visibility,
    ]).toEqual(["Think.", "Think.", "summary"]);
    const ref = end?.reasoning.continuation?.ref;
    expect(ref && new TextDecoder().decode(content.items.get(ref.digest))).toBe(SIGNATURE);
    const replayed = request({
      messages: [
        request().messages[0] as never,
        {
          role: "assistant",
          content: [
            { type: "reasoning", block: end?.reasoning as never },
            { type: "text", text: "Done." },
          ],
        },
        { role: "user", content: [{ type: "text", text: "Again." }] },
      ],
    });
    const second = await run(TEXT, { deps: { content }, request: replayed });
    const sent = (second.replay.received[0] as { body: Uint8Array }).body;
    const wire = JSON.parse(new TextDecoder().decode(sent)) as {
      messages: { content: { type: string; signature?: string }[] }[];
    };
    expect(wire.messages[1]?.content[0]).toMatchObject({
      type: "thinking",
      thinking: "Think.",
      signature: SIGNATURE,
    });
    expect(
      Buffer.from(new TextDecoder().decode(sent)).includes(
        Buffer.from(`"signature":"${SIGNATURE}"`),
      ),
    ).toBe(true);
  });
  it("refuses to replay a block without its continuation, and warns when there is no store to keep one", async () => {
    const bare = request({
      messages: [
        {
          role: "assistant",
          content: [{ type: "reasoning", block: { text: "x", visibility: "full" } }],
        },
      ],
    });
    const r = await run(TEXT, { request: bare });
    expect([warningCodes(r.events)[0], r.replay.received.length]).toEqual([
      "continuation_missing",
      0,
    ]);
    expect(warningCodes((await run(REASONING)).events)).toContain("continuation_not_stored");
  });
});

describe("the event stream is pull-driven and releases what it owns", () => {
  it("collects a full stream", async () => {
    expect(
      types(
        await collect(
          createModelClient(config(), deps(replayExchanges([TEXT]).fetch)).stream(request(), CALL),
        ),
      ),
    ).toEqual(["start", "text_delta", "text_delta", "text_end", "finish"]);
  });
});
