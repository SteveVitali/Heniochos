// Adopting the `model` part with no other Heniochos part (K4 §3.10; REQ-KRN-318): a hand-rolled loop calls
// `ModelClient` over the default AI SDK backend and receives normalized events whose terminal carries a
// typed `UsageRecord` (each count reported, derived or unknown, with its evidence) and a `CostRecord`
// (priced, free or `unpriced` with its reason, never a default zero). The loop's own in-memory sink is the
// only sink; no ledger, kernel or composer is loaded. The transport is always injected: here a replay of
// one synthetic exchange stands in for the provider, so nothing leaves the process, and the price table is
// empty, so the cost reads `unpriced`. An adopter injects its own `fetch`, credential handle and price
// data. The model kit (`packages/model-aisdk/test/kit.ts`) runs this same adoption in its S2 stage.
import type { ModelClient, ModelEvent, PriceTable } from "@heniochos/contracts/model";
import {
  type CallIdentity,
  EXCHANGE_FORMAT,
  createModelClient,
  effectiveCost,
  eventChunks,
  priceTableDigest,
  replayExchanges,
} from "@heniochos/model";
import { createAiSdkBackend } from "@heniochos/model-aisdk";

/** One synthetic Anthropic Messages answer (fictitious model, counts and text). */
const ANSWER = eventChunks(
  [
    {
      type: "message_start",
      message: {
        id: "msg-example",
        model: "example-model",
        usage: { input_tokens: 9, output_tokens: 1 },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Done." } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 2 } },
    { type: "message_stop" },
  ].map((data) => ({ event: data.type, data })),
);

/** The loop's own record identity for each call (the bare loop's fixture run); the client never invents one. */
const SCOPE = { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 };
const RUN = { scope: SCOPE, run: "run-1" };
const RECORD = { stream: { kind: "run", ref: RUN }, seq: 1, hash: `sha256:${"1".repeat(64)}` };
const IDENTITY = {
  run: RUN,
  charge: { scope: SCOPE, id: "charge-1" },
  observation: RECORD,
  enforcement: RECORD,
  observer: "example",
} as unknown as CallIdentity;

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(_seams: unknown): Promise<{
  readonly model: ModelClient;
  readonly attach: { afterModel(events: readonly ModelEvent[]): Promise<void> };
  costs(): readonly string[];
}> {
  const replay = replayExchanges(
    Array.from(
      { length: 4 },
      () =>
        ({
          format: EXCHANGE_FORMAT,
          dialect: "anthropic-messages",
          provenance: { kind: "synthetic", basis: "example" },
          request: { method: "POST", path: "/v1/messages", headers: {} },
          response: {
            status: 200,
            headers: { "content-type": "text/event-stream" },
            chunks: ANSWER,
          },
        }) as const,
    ),
  );
  const client = createModelClient(
    {
      endpoint: { id: "anthropic", class: "provider", baseUrl: "https://provider.example.test" },
      backend: createAiSdkBackend(),
      prices: { entries: [], digest: priceTableDigest([]) } as unknown as PriceTable,
    },
    { fetch: replay.fetch, identify: () => IDENTITY },
  );
  const credentials = {
    kind: "direct",
    mode: "standalone",
    source: { resolve: async () => new TextEncoder().encode("example-only-not-a-key") },
  } as const;
  const costs: string[] = [];
  return {
    model: {
      ...client,
      stream: (request, options, common) =>
        client.stream(request, { ...options, credentials }, common),
    },
    attach: {
      afterModel: async (events) => {
        const end = events[events.length - 1];
        if (
          (end?.type === "finish" || end?.type === "error" || end?.type === "aborted") &&
          end.cost
        ) {
          costs.push(effectiveCost(end.cost).state);
        }
      },
    },
    costs: () => [...costs],
  };
}
