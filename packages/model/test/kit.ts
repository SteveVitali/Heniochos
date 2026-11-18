// The model part's conformance kit, T35's slice (SD-048; ADR-101, ADR-147–150). S2 adopts the smallest
// adopter over the bare loop: before each call it estimates against the run's bound price table, which
// is empty here, so every estimate must read `unpriced`; after each call it reads each terminal's cost
// through `effectiveCost`, which must never be a default zero. T35's slice has no constructible part
// (its functions are pure), so S3's construction refusals, S4 and S6 are not-run, never a pass, until
// T44's ModelClient and T45's kit, which adds T35's cases (`MODEL_CASES`) to the kit's scenarios.
// CI-11a runs it from a transpiled copy, so it imports only public entry points (S1).
import type { ModelEvent, ModelRequest, PriceTable } from "@heniochos/contracts/model";
import { effectiveCost, estimate, priceTableDigest } from "@heniochos/model";
import type { KitAdoption, StandaloneKit } from "@heniochos/testkit";

const EMPTY: PriceTable = { entries: [], digest: priceTableDigest([]) } as PriceTable;
const AT = "2001-01-01T00:00:00Z"; // synthetic

/** The smallest adopter: an explicit unpriced estimate before each call, and no default-zero cost after it. */
function adopt(): KitAdoption {
  const problems: string[] = [];
  return {
    attach: {
      beforeModel: async (request: ModelRequest): Promise<ModelRequest> => {
        if (estimate(request, EMPTY, { at: AT }).cost.state !== "unpriced") problems.push("an estimate with no price record is not unpriced");
        return request;
      },
      afterModel: async (events: readonly ModelEvent[]): Promise<void> => {
        for (const e of events) {
          if ((e.type !== "finish" && e.type !== "aborted" && e.type !== "error") || e.cost === undefined) continue;
          const c = effectiveCost(e.cost);
          if (c.state === "priced" && c.amount.amount.coefficient === "0") problems.push("a cost read as a default zero");
        }
      },
      onEnd: async (): Promise<void> => {
        if (problems.length) throw new Error(problems.join("; "));
      },
    },
  };
}

export const kit: StandaloneKit = { part: "model", tier: "C0", adopt };
