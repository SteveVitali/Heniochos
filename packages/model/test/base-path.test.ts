// T94b (the coordinator's worker ruling 2 for T94b; REQ-SEC-440; ADR-299): a base URL's path is kept.
// A brokered handle's base is the broker's route base, `<origin>/<route token>/<route id>`, so the
// wire backend sends under that path, and a gateway's base keeps its own; a bare origin still takes
// `/v1/messages`. The dispatch gate admits a request only under the base: its origin and a path at or
// below the base's path, so one outside it is refused `destination_mismatch` before it is sent.
import "./no-network.js";
import type { ModelCallOptions } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import { TEXT } from "./fixtures/exchanges.fixture.js";
import { CALL, mutantBackend, run, types, warningCodes } from "./support.js";

const ROUTE = "https://broker.test/route-token/anthropic-messages";
const brokered = (baseUrl: string): ModelCallOptions => ({
  ...CALL,
  credentials: {
    kind: "brokered",
    route: "anthropic-messages",
    baseUrl,
    headers: { "x-api-key": "placeholder-run-capability" },
  },
});

describe("a base URL's path, on the wire backend (T94b)", () => {
  it("sends under a brokered route base's path, under a gateway's base path, and to /v1/messages for an origin", async () => {
    const routed = await run(TEXT, { call: brokered(ROUTE) });
    expect([routed.replay.received[0]?.url, routed.terminal.type]).toEqual([
      `${ROUTE}/v1/messages`,
      "finish",
    ]);
    const gateway = await run(TEXT, {
      config: {
        endpoint: { id: "gw", class: "gateway", baseUrl: "https://gateway.test/anthropic/" },
      },
    });
    expect(gateway.replay.received[0]?.url).toBe("https://gateway.test/anthropic/v1/messages");
    const bare = await run(TEXT, { call: brokered("https://broker.test") });
    expect(bare.replay.received[0]?.url).toBe("https://broker.test/v1/messages");
  });

  it("refuses destination_mismatch on the base's origin outside its path, before sending", async () => {
    for (const target of [
      "https://broker.test/v1/messages",
      "https://broker.test/other-token/anthropic-messages/v1/messages",
      `${ROUTE}-sibling/v1/messages`,
    ]) {
      const outside = mutantBackend((ctx) => ({ ...ctx, fetch: (_u, i) => ctx.fetch(target, i) }));
      const r = await run(TEXT, { call: brokered(ROUTE), config: { backend: outside } });
      expect(
        [types(r.events)[0], warningCodes(r.events)[0], r.replay.received.length],
        target,
      ).toEqual(["warning", "destination_mismatch", 0]);
    }
  });
});
