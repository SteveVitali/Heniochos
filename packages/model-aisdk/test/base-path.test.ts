// T94b (the coordinator's worker ruling 2 for T94b; REQ-SEC-440; ADR-299): the AI SDK backend keeps a
// base URL's path. A brokered handle's base is the broker's route base, `<origin>/<route token>/<route
// id>`, so the call goes under that path, and a gateway's base keeps its own; a bare origin still
// takes `/v1/messages`.
import "./no-network.js";
import type { ModelCallOptions, ModelEvent } from "@heniochos/contracts/model";
import { createModelClient, replayExchanges } from "@heniochos/model";
import { describe, expect, it } from "vitest";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import {
  AT,
  BASE,
  IDENTITY,
  PRICES,
  TEXT,
  directHandle,
  request,
  testKey,
} from "./fixtures/kit.fixture.js";

const ROUTE = "https://broker.test/route-token/anthropic-messages";
const brokered = (baseUrl: string): ModelCallOptions => ({
  capture: { requestBody: "digest", raw: false },
  credentials: {
    kind: "brokered",
    route: "anthropic-messages",
    baseUrl,
    headers: { "x-api-key": "placeholder-run-capability" },
  },
});
/** One call over the AI SDK backend at `baseUrl`, with `call`: where it went and how it ended. */
async function sent(
  baseUrl: string,
  call: ModelCallOptions,
  endpointClass: "provider" | "gateway" = "provider",
) {
  const replay = replayExchanges([TEXT]);
  const client = createModelClient(
    {
      endpoint: { id: "anthropic", class: endpointClass, baseUrl },
      backend: createAiSdkBackend(),
      prices: PRICES,
    },
    { fetch: replay.fetch, identify: () => IDENTITY, clock: { now: () => Date.parse(AT) } },
  );
  const events: ModelEvent[] = [];
  for await (const e of client.stream(request(), call)) {
    events.push(e);
  }
  return [replay.received[0]?.url, events.at(-1)?.type];
}

describe("a base URL's path, on the AI SDK backend (T94b)", () => {
  it("sends under a brokered route base's path, under a gateway's base path, and to /v1/messages for an origin", async () => {
    expect(await sent(BASE, brokered(ROUTE))).toEqual([`${ROUTE}/v1/messages`, "finish"]);
    const direct = { capture: brokered(ROUTE).capture, credentials: directHandle(testKey()) };
    expect(await sent("https://gateway.test/anthropic/", direct, "gateway")).toEqual([
      "https://gateway.test/anthropic/v1/messages",
      "finish",
    ]);
    expect(await sent(BASE, brokered("https://broker.test"))).toEqual([
      "https://broker.test/v1/messages",
      "finish",
    ]);
    expect(await sent(BASE, direct)).toEqual([`${BASE}/v1/messages`, "finish"]);
  });
});
