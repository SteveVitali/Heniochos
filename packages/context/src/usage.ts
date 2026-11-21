/**
 * Compaction usage as its own line (T76a; ADR-254; K2 §4.7, §4.9; REQ-KRN-529, REQ-KRN-557). One line
 * per purpose, over the usage and cost records the composition reads back for each completed call. It
 * is built from contracts' accounting (T34; SD-065), never re-implemented: each call's charge is
 * `usageCharge` (one model call and its tokens, and never a step) and the lines are `purposeLines`;
 * a line's tokens add the provider's iterations through `combineIterations`, each iteration resolved
 * to the record its `usage` names; and its cost is each call's `CostRecord` checked by `checkCost`,
 * every valuation summed apart by `sumMoney`. `context` prices nothing.
 */
import {
  type Money,
  type Refusal,
  type Result,
  type UInt,
  type Value,
  canonicalize,
  err,
  ok,
  sumCounts,
  sumMoney,
  unknownValue,
} from "@heniochos/contracts";
import {
  type CostRecord,
  type UsageCharge,
  type UsagePurpose,
  type UsageRecord,
  checkCost,
  combineIterations,
  purposeLines,
  usageCharge,
} from "@heniochos/contracts/model";

/** One completed call's recorded usage: its record, the records its iterations name, and its cost when priced. */
export interface CallUsage {
  readonly usage: UsageRecord;
  /** The usage records `usage.iterations` names, by `observationId`; an unresolved one leaves the tokens unknown. */
  readonly iterations?: readonly UsageRecord[];
  readonly cost?: CostRecord;
}
/** One purpose's line: its charge, its tokens with the provider's iterations, and its cost by valuation. */
export interface UsageLine {
  readonly charge: UsageCharge["quantities"];
  readonly tokens: Value<UInt>;
  readonly cost: { readonly reported: Value<Money>; readonly estimated: Value<Money> } | null;
}
const key = (v: unknown): string => {
  const c = canonicalize(v);
  return c.ok ? c.value : "";
};
const total = (r: UsageRecord): Value<UInt> => sumCounts([r.input.total, r.output.total]);

/** The lines by purpose: `compaction` apart from `main` and every other. Each original charge counts once. */
export function usageLines(
  calls: readonly CallUsage[],
): Result<Partial<Readonly<Record<UsagePurpose, UsageLine>>>, Refusal> {
  const charges: UsageCharge[] = [];
  const tokens: Partial<Record<UsagePurpose, Value<UInt>[]>> = {};
  const costs: Partial<Record<UsagePurpose, CostRecord[]>> = {};
  const seen = new Set<string>();
  for (const c of calls) {
    const charge = usageCharge(c.usage);
    if (!charge.ok) {
      return charge;
    }
    const cost = c.cost ? checkCost(c.cost) : null;
    if (cost && !cost.ok) {
      return err(cost.error);
    }
    charges.push(charge.value);
    const id = key(charge.value.originalCharge);
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    const iterations = c.usage.iterations.map((i) => {
      const r = c.iterations?.find((x) => key(x.observationId) === key(i.usage));
      return { ...i, tokens: r ? total(r) : unknownValue("unresolved", [i.usage]) };
    });
    const p = charge.value.purpose;
    (tokens[p] ??= []).push(combineIterations(total(c.usage), iterations));
    if (cost) {
      (costs[p] ??= []).push(cost.value);
    }
  }
  const out: Partial<Record<UsagePurpose, UsageLine>> = {};
  for (const [p, charge] of Object.entries(purposeLines(charges)) as [
    UsagePurpose,
    UsageLine["charge"],
  ][]) {
    const [first, ...rest] = tokens[p] as [Value<UInt>, ...Value<UInt>[]];
    const priced = costs[p] ?? [];
    const sum = (pick: (r: CostRecord) => Value<Money>) =>
      priced.length > 0 ? sumMoney(priced.map(pick) as [Value<Money>, ...Value<Money>[]]) : null;
    const [reported, estimated] = [sum((r) => r.reported), sum((r) => r.estimated)];
    if (reported && !reported.ok) {
      return err(reported.error);
    }
    if (estimated && !estimated.ok) {
      return err(estimated.error);
    }
    out[p] = {
      charge,
      tokens: sumCounts([first, ...rest]),
      cost: reported && estimated ? { reported: reported.value, estimated: estimated.value } : null,
    };
  }
  return ok(out);
}
