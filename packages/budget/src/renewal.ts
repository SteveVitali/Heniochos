/**
 * The broker-lease side of the guard (T94m; ADR-328; REQ-SEC-413, REQ-KRN-308; S4:470, S4:471): the
 * account vector of a call's pre-call estimate, and the guard's asynchronous renewal of a lease.
 * - **The vector** is the guard's own charge mapping over the estimate's counts, priced at the tariff's
 *   highest rates with its price-change bound, on the keys the account funds.
 * - **The renewal** sizes a lease by S4:471's rule from the guard's view, the smaller of a tenth of what
 *   remains and five estimated calls per key, and grants it through a `LeaseBroker.grant`-shaped function
 *   over the run's meter. It runs in the guard's own serial order: the guard reads the account's revision
 *   and then writes at it, so a grant committed between would end the run.
 */
import {
  type Decimal,
  type Refusal,
  addDecimal,
  multiplyDecimal,
  unwrap,
} from "@heniochos/contracts";
import type { AccountVector, BudgetVector, ControlOutcome } from "@heniochos/contracts/run";
import { type TariffBound, priceTokens } from "./admission.js";
import { type ExecutionGuard, meterCharge, quanta, renewalSeamsOf } from "./guard.js";
import type { LeaseBroker } from "./lease.js";

const PART = "budget";
/** S4:471's default size: the smaller of a tenth of the remaining budget and five estimated calls. */
const SHARE = 10n;
const CALLS = 5n;
/** The grants one renewal tries: the first and its retries on a revision conflict. */
const TRIES = 8;

/** The counts of a call's pre-call estimate: its bounded input tokens and its output cap. */
export interface EstimatedCall {
  readonly inputTokens: number;
  readonly outputTokens: number;
}
/** The account vector of an estimated call on the funded keys, or null where a funded money key has no finite tariff. */
export function callVector(
  call: EstimatedCall,
  funded: readonly string[],
  tariff?: TariffBound,
  moneyScale = 9,
): AccountVector | null {
  let cost: Decimal | "unpriced" = "unpriced";
  if (tariff && tariff.rates.length > 0 && tariff.change.kind !== "unbounded") {
    const base = priceTokens(tariff, call.inputTokens, call.outputTokens);
    cost =
      tariff.change.kind === "agreed"
        ? base
        : unwrap(
            addDecimal(base, unwrap(multiplyDecimal(base, tariff.change.fraction), PART)),
            PART,
          );
  }
  if (cost === "unpriced" && funded.includes("money:USD")) {
    return null;
  }
  const charged = {
    model_calls: 1,
    input_tokens: call.inputTokens,
    output_tokens: call.outputTokens,
    total_tokens: call.inputTokens + call.outputTokens,
    cost_usd: cost,
  };
  return meterCharge(charged, cost, funded, moneyScale);
}

/** A `LeaseBroker.grant`-shaped function: the lease broker's own, or one that reaches it in another process. */
export type LeaseGranter = LeaseBroker["grant"];
/** One renewal: what the lease is bound to, the estimated call it serves, and what runs first in the same step. */
export interface LeaseRenewal {
  readonly route: string;
  /** One call's account vector: the per-call estimate the lease is sized by and must cover. */
  readonly call: AccountVector;
  readonly first?: () => Promise<void>;
}
const DIMENSIONS: Readonly<Record<string, keyof BudgetVector>> = {
  model_calls: "model_calls",
  input_tokens: "input_tokens",
  output_tokens: "output_tokens",
  total_tokens: "total_tokens",
  "money:USD": "cost_usd",
};
/** S4:471's size per key: a tenth of what remains rounded up to a whole unit, at most five calls; a key the view leaves unbounded takes five calls. Undefined where it does not cover the call. */
function sized(
  remaining: BudgetVector,
  call: AccountVector,
  moneyScale: number,
): AccountVector | undefined {
  const out: Record<string, string> = {};
  for (const [k, n] of Object.entries(call)) {
    const left = remaining[DIMENSIONS[k] as keyof BudgetVector] as number | Decimal | undefined;
    const five = CALLS * BigInt(n);
    let size = five;
    if (left !== undefined) {
      const units = typeof left === "number" ? BigInt(left) : quanta(left, moneyScale);
      const tenth = (units + SHARE - 1n) / SHARE;
      size = tenth < five ? tenth : five;
    }
    if (size < BigInt(n)) {
      return undefined;
    }
    out[k] = size.toString();
  }
  return out;
}

/**
 * Renews a lease for `renewal` on the guard's run account and answers its id, or null: the sized lease
 * does not cover the call, the meter refuses its reservation, the granter fails, or the guard is not one
 * this part made. A revision conflict, read from the meter's own outcome, is retried under the same lease
 * id, so its reservation is made at most once, with a new operation.
 */
export async function renewLease(
  guard: ExecutionGuard,
  renewal: LeaseRenewal,
  grant: LeaseGranter,
): Promise<string | null> {
  const g = renewalSeamsOf(guard);
  if (!g) {
    return null;
  }
  const step = async (): Promise<string | null> => {
    await renewal.first?.();
    const vector = sized(await g.remaining(), renewal.call, g.moneyScale);
    if (!vector) {
      return null;
    }
    const terms = g.terms();
    for (let n = 0; n < TRIES; n += 1) {
      const f = await g.funding();
      if (!f) {
        return null;
      }
      let outcome: ControlOutcome | undefined;
      const meter = new Proxy(g.meter, {
        get: (t, k) =>
          k === "reserve"
            ? async (...a: Parameters<typeof t.reserve>) => (outcome = await t.reserve(...a))
            : (Reflect.get(t, k, t) as unknown),
      });
      const request = {
        ...terms,
        account: g.account,
        run: g.run,
        route: renewal.route,
        vector,
        expectedRevision: f.revision,
      };
      const r = await grant(meter, request, g.operation());
      if (r.ok) {
        return r.value.lease;
      }
      const refused = outcome as { kind?: string; reason?: Refusal } | undefined;
      if (refused?.kind !== "refused" || refused.reason?.code !== "revision_stale") {
        return null;
      }
    }
    return null;
  };
  return g.serial(step).catch(() => null);
}
