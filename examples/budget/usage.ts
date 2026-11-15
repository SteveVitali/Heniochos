// Adopting the `budget` part's accounting values with no other Heniochos part: before each model call,
// a hand-rolled loop checks the call's purpose tag against the closed domain and refuses an untagged
// or unknown one; after each call, it folds the call's input and output tokens into the run's totals,
// which stay `unknown` or `missing`, never zero, while any call's usage is. No kernel, composer or
// server is loaded. The meter that reserves before dispatch is `createBudgetMeter` (T36); its
// hand-rolled-loop adoption comes with T43.
import type { Refusal, UInt, Value } from "@heniochos/contracts";
import type { ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import { checkPurpose, sumCounts } from "@heniochos/budget";

export interface Totals {
  input?: Value<UInt>;
  output?: Value<UInt>;
}
const add = (total: Value<UInt> | undefined, next: Value<UInt>): Value<UInt> => (total ? sumCounts([total, next]) : next);

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop). */
export async function adopt(_seams: unknown): Promise<{
  readonly attach: { beforeModel(request: ModelRequest): Promise<ModelRequest | Refusal>; afterModel(events: readonly ModelEvent[]): Promise<void> };
  /** The run's token totals so far, for the host's own view or ceiling. */
  totals(): Readonly<Totals>;
}> {
  const totals: Totals = {};
  const beforeModel = async (request: ModelRequest): Promise<ModelRequest | Refusal> => {
    const purpose = checkPurpose(request.purpose);
    return purpose.ok ? request : purpose.error;
  };
  const afterModel = async (events: readonly ModelEvent[]): Promise<void> => {
    for (const e of events) {
      if ((e.type !== "finish" && e.type !== "aborted" && e.type !== "error") || e.usage === undefined) continue;
      totals.input = add(totals.input, e.usage.input.total);
      totals.output = add(totals.output, e.usage.output.total);
    }
  };
  const refused = await beforeModel({ purpose: "review" } as unknown as ModelRequest);
  if (!("code" in refused) || refused.code !== "purpose_unknown") throw new Error("a purpose outside the closed domain is refused before dispatch");
  return { attach: { beforeModel, afterModel }, totals: () => ({ ...totals }) };
}
