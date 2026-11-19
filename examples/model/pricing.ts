// Adopting the `model` part's tables and pricing with no other Heniochos part: a hand-rolled loop binds
// its price table once, before its first call, and keeps the bound copy for the run. Before each call
// it estimates the call's cost against that table; after each call it reads the terminal's cost
// through `effectiveCost`, which is reported, estimated, declared free or `unpriced` with its reason,
// never a default zero. The table here is empty, so every estimate is `unpriced`: an adopter supplies
// its own price data (no real price ships in this slice). No kernel, composer or server is loaded.
// The part's indexed adopter, `standalone.ts`, adds `createModelClient` over the AI SDK backend.
import type { Refusal } from "@heniochos/contracts";
import type { ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import { bindSnapshots, effectiveCost, estimate, priceTableDigest } from "@heniochos/model";

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(_seams: unknown): Promise<{
  readonly attach: {
    beforeModel(request: ModelRequest): Promise<ModelRequest | Refusal>;
    afterModel(events: readonly ModelEvent[]): Promise<void>;
  };
  /** The digests the run recorded before its first call, and each call's effective cost so far. */
  readonly bindings: { readonly priceTable: string; readonly capabilities: string };
  costs(): readonly ReturnType<typeof effectiveCost>[];
}> {
  const bound = bindSnapshots({ entries: [], digest: priceTableDigest([]) }, []);
  if (!bound.ok) {
    throw new Error(bound.error.reason);
  }
  const snapshots = bound.value;
  const costs: ReturnType<typeof effectiveCost>[] = [];
  const beforeModel = async (request: ModelRequest): Promise<ModelRequest | Refusal> => {
    const e = estimate(request, snapshots.prices, { at: new Date().toISOString() });
    if (e.cost.state === "bounded") {
      throw new Error("an empty table bounds nothing");
    }
    return request;
  };
  const afterModel = async (events: readonly ModelEvent[]): Promise<void> => {
    for (const e of events) {
      if (
        (e.type === "finish" || e.type === "aborted" || e.type === "error") &&
        e.cost !== undefined
      ) {
        costs.push(effectiveCost(e.cost));
      }
    }
  };
  return {
    attach: { beforeModel, afterModel },
    bindings: snapshots.bindings,
    costs: () => [...costs],
  };
}
