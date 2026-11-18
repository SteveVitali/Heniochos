// The budget part's conformance kit, T34's slice (SD-048; ADR-101, ADR-146). S2 adopts the smallest
// adopter over the bare loop: a `beforeModel` hook that refuses a call outside the closed purpose
// domain, and an `afterModel` hook that folds each call's tokens into run totals that stay unknown
// while any call's usage is. T34's slice has no constructible part (its functions are pure), so S3's
// construction refusals, S4 and S6 are not-run, never a pass, until T36's meter and T43's kit; T43
// adds T34's cases (`ACCOUNTING_CASES`) to the kit's scenarios with its construction (D-T34-1). CI-11a
// runs it from a transpiled copy, so it imports only public entry points (S1).
import type { Refusal, UInt, Value } from "@heniochos/contracts";
import type { ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import { checkPurpose, sumCounts } from "@heniochos/budget";
import type { KitAdoption, StandaloneKit } from "@heniochos/testkit";

/** The smallest adopter: purpose-checked calls, and unknown-propagating token totals, checked at the run's end. */
function adopt(): KitAdoption {
  let input: Value<UInt> | undefined;
  let gap = false;
  return {
    attach: {
      beforeModel: async (request: ModelRequest): Promise<ModelRequest | Refusal> => {
        const purpose = checkPurpose(request.purpose);
        return purpose.ok ? request : purpose.error;
      },
      afterModel: async (events: readonly ModelEvent[]): Promise<void> => {
        for (const e of events) {
          if ((e.type !== "finish" && e.type !== "aborted" && e.type !== "error") || e.usage === undefined) continue;
          gap ||= e.usage.input.total.state !== "known";
          input = input ? sumCounts([input, e.usage.input.total]) : e.usage.input.total;
        }
      },
      onEnd: async (): Promise<void> => {
        if (gap && input?.state === "known") throw new Error("a run total over a call whose usage is not known is not a number");
      },
    },
  };
}

export const kit: StandaloneKit = { part: "budget", tier: "C0", adopt };
