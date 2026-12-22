// T101e (worker ruling 1 for T101e; ADR-416): the AI SDK backend declares `anthropic-beta`, which the
// provider layer adds to a tool request for a model it marks structured-output (`@ai-sdk/anthropic`
// 4.0.81, dist `index.js:1540`, :3989; `claude-haiku-5-5` at :5272). Over a replay on the brokered route:
// (a) a Haiku 5.5 request with one tool passes the dispatch gate and is sent; (b) its beta's value is
// pinned, so a provider upgrade that adds or changes one is reviewed, never passed silently (D-T101e-1's
// compensating control); (c) a header outside the four declared is still refused `undeclared_header`.
import "./no-network.js";
import { createAnthropic } from "@ai-sdk/anthropic";
import type { ModelCallOptions, ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import { createModelClient, replayExchanges } from "@heniochos/model";
import { type LanguageModelFactory, createAiSdkBackend } from "@heniochos/model-aisdk";
import { describe, expect, it } from "vitest";
import { AT, BASE, IDENTITY, PRICES, TOOL, request } from "./fixtures/kit.fixture.js";

const ROUTE = "https://broker.test/route-token/anthropic-messages";
const BROKERED: ModelCallOptions = {
  capture: { requestBody: "digest", raw: false },
  credentials: {
    kind: "brokered",
    route: "anthropic-messages",
    baseUrl: ROUTE,
    headers: { "x-api-key": "placeholder-run-capability" },
  },
};
/** A Haiku 5.5 request with one JSON tool, as the coding definition's requests carry them. */
const HAIKU: ModelRequest = request({
  model: { endpoint: "anthropic", model: "claude-haiku-5-5" },
  tools: [
    {
      surfaceName: "edit_file",
      description: "test",
      input: { form: "json", schema: { type: "object" }, strict: false },
    },
  ],
});
/** One call of `req` over the backend: its events, and each request the replay received. */
async function call(req: ModelRequest, languageModel?: LanguageModelFactory) {
  const replay = replayExchanges([TOOL]);
  const client = createModelClient(
    {
      endpoint: { id: "anthropic", class: "provider", baseUrl: BASE },
      backend: createAiSdkBackend(languageModel ? { languageModel } : {}),
      prices: PRICES,
    },
    { fetch: replay.fetch, identify: () => IDENTITY, clock: { now: () => Date.parse(AT) } },
  );
  const events: ModelEvent[] = [];
  for await (const e of client.stream(req, BROKERED)) {
    events.push(e);
  }
  const warned = events.flatMap((e) => (e.type === "warning" ? [e.warning.code] : []));
  return { events, warned, received: replay.received };
}

describe("the AI SDK backend's declared beta header (T101e; ADR-416)", () => {
  it("(a) sends a Haiku 5.5 request with a tool through the dispatch gate", async () => {
    const r = await call(HAIKU);
    expect([r.received.length, r.events.at(-1)?.type, r.warned]).toEqual([1, "finish", []]);
    const body = JSON.parse(new TextDecoder().decode(r.received[0]?.body)) as { model?: string };
    expect(body.model).toBe("claude-haiku-5-5");
  });

  it("(b) pins the beta's one value for that request, and a model the layer does not mark sends none", async () => {
    const haiku = (await call(HAIKU)).received[0]?.headers;
    expect(haiku?.["anthropic-beta"]).toBe("structured-outputs-2025-11-13");
    const other = (await call({ ...HAIKU, model: request().model })).received[0]?.headers;
    expect([other !== undefined, other?.["anthropic-beta"]]).toEqual([true, undefined]);
  });

  it("(c) still refuses a header outside the four declared, sending nothing", async () => {
    const extra: LanguageModelFactory = ({ modelId, baseURL, fetch }) =>
      createAnthropic({
        baseURL,
        apiKey: "test-placeholder",
        fetch,
        headers: { "x-lv01": "1" },
      }).languageModel(modelId);
    const r = await call(HAIKU, extra);
    expect([
      r.received.length,
      r.warned.includes("undeclared_header"),
      r.events.at(-1)?.type,
    ]).toEqual([0, true, "error"]);
  });
});
