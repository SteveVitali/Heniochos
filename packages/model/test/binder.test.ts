import "./no-network.js";
// T90 D1 (REQ-DX-146; SD-145): `withRequestChain` puts a stand-in `Assembly`'s `model/request@1` chain
// in front of each stream, reads the chain once, and passes the capabilities and the estimate through.
import { SLOT_KEYS, type Assembly, type SlotKey } from "@heniochos/contracts/compose";
import type {
  ModelCallOptions,
  ModelClient,
  ModelEvent,
  ModelRequest,
} from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import { withRequestChain } from "../src/index.js";

describe("withRequestChain (T90 D1; REQ-DX-146)", () => {
  it("streams the chained request, reading the chain once and only when a stream is pulled", async () => {
    const chains: SlotKey[] = [];
    let staged = 0;
    const assembly = {
      planDigest: `sha256:${"2".repeat(64)}`,
      slot: () => [],
      chain: (key: SlotKey) => (
        chains.push(key),
        async (q: ModelRequest) => ((staged += 1), { ...q, model: { ...q.model, model: "staged" } })
      ),
      stop: async () => undefined,
    } as unknown as Assembly;
    const streamed: ModelRequest[] = [];
    const model = {
      capabilities: async () => ({ code: "capabilities_unknown" }),
      estimate: () => ({ cost: { state: "unpriced" } }),
      async *stream(q: ModelRequest) {
        streamed.push(q);
        yield { type: "finish" } as unknown as ModelEvent;
      },
    } as unknown as ModelClient;
    const wrapped = withRequestChain(model, assembly);
    expect(chains).toEqual([SLOT_KEYS.modelRequest]);
    const request = { call: 1, model: { endpoint: "e", model: "m" } } as unknown as ModelRequest;
    const events = wrapped.stream(request, {} as ModelCallOptions);
    expect(staged).toBe(0);
    const seen: ModelEvent[] = [];
    for await (const e of events) {
      seen.push(e);
    }
    expect(seen).toEqual([{ type: "finish" }]);
    expect(streamed.map((q) => q.model.model)).toEqual(["staged"]);
    expect(wrapped.estimate(request)).toEqual(model.estimate(request));
    expect(await wrapped.capabilities(request.model)).toEqual({ code: "capabilities_unknown" });
    expect(chains).toHaveLength(1);
  });
});
