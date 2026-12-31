// LV-10's spend reading (T105, ADR-453; Q6 as ruling 2 for T105, point 1, extends it): `lv02Spend`'s form
// over every sent call of a run, each call taken by the first read that has its public record:
// 1. its priced cost record;
// 2. its `budget.reservation.released` charge at its bound (a resume's; ADR-434 decision 9);
// 3. a call cut in process, its `budget.usage.consumed` tokens at the tariff's highest rates. The record's
//    form alone also matches a provider's error, so the call's `model.call.failed` has class `aborted` and
//    the kernel's `kernel.interrupt.applied` on the stream follows it, which a cancel, a signal and a host
//    stop each leave (worker ruling 2 for T105, point 4);
// 4. a call the broker's lease gate refused, which forwarded nothing: zero, with its deny as the proof. The
//    decision names no call, so each 403 call claims one later deny whose basis only that gate gives. A
//    call cut before the run was given its `start`, as INJ-10w's is, has no request record: it was sent if
//    the broker decided on it, and is taken here if every such decision is that deny (T105c, ADR-459).
// INJ-10e's two designed calls, named by their attempts, are charged as read 3 charges, apart: answered
// with an error, no usage. Any other call leaves the spend unknown, and the job holds (`jobs.ts:134`).
import { budget, contracts, type contractsCompute, kernel, model } from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import { SCRIPTED } from "./evidence.js";
import { eventsOf } from "./lv01.js";

const ZERO: contracts.Money = { currency: "USD", amount: { coefficient: "0", scale: 0 } };
/** A run's spend, each part apart: the priced one, three estimated ones, and the refusals at zero. */
export interface Lv10Spend {
  readonly priced: contracts.Money;
  readonly released: contracts.Money;
  readonly cut: contracts.Money;
  /** INJ-10e's named calls: answered with an error, no usage. */
  readonly errored: contracts.Money;
  /** The calls the broker refused, forwarding nothing. */
  readonly unforwarded: number;
}
/** The run's logged spend: every part's sum, never below its bill. */
export const totalOf = (s: Lv10Spend): contracts.Money =>
  [s.priced, s.released, s.cut, s.errored].reduce(contracts.addMoney, ZERO);

type Event = contracts.EventEnvelope;
interface Call {
  readonly call?: number;
  readonly attempt?: number;
  readonly adapter?: { readonly kind?: string };
  readonly target?: string;
  readonly cost?: contracts.ContentRef;
  readonly error?: { readonly class: string; readonly status?: number };
}
/** A `budget` record's own reading: its attempt, and what it charged on what basis. */
interface Charge {
  readonly attempt: string;
  readonly charged: {
    readonly input_tokens: number;
    readonly output_tokens: number;
    readonly cost_usd: contracts.Decimal | "unpriced";
  };
  readonly basis: { readonly input_tokens: string; readonly output_tokens: string };
}
const callOf = (x: Event) => x.payload as Call;
const ENDS = ["model.call.completed", "model.call.failed"];
type Decided = contractsCompute.EgressRequestDecidedBody;
/** Whether `x` is the broker's decision on a model route's request. */
const routeDecision = (x: Event) =>
  x.kind === "egress.request.decided" && (x.payload as Decided).mode === "route";
/** Whether `x` is the lease gate's own refusal, which only a model route's request meets. */
const leaseDeny = (x: Event) => {
  const d = x.payload as Decided;
  const gate = d.basis === "budget_exhausted" || d.basis === "budget_unavailable";
  return routeDecision(x) && d.verdict === "deny" && gate;
};

/**
 * `run`'s spend under `tariff`, or undefined where a sent call has none of the reads. `named` holds
 * INJ-10e's attempts, and `events` the run's records where the caller has them.
 */
export async function lv10Spend(
  e: Captured,
  run: contracts.RunRef,
  o: {
    readonly tariff: budget.TariffBound;
    readonly named?: readonly string[];
    readonly events?: readonly Event[];
  },
): Promise<Lv10Spend | undefined> {
  const store = e.composition.store();
  if (!store.ok) {
    return undefined;
  }
  const events = o.events ?? (await eventsOf(e, run));
  const id = (x: Event) => kernel.attemptId(run, Number(callOf(x).call), Number(callOf(x).attempt));
  const chargeOf = (kind: string, a: string) =>
    events
      .map((x) => (x.kind === kind ? (x.payload as Charge) : undefined))
      .find((c) => c?.attempt === a);
  const usd = (amount: contracts.Decimal): contracts.Money => ({ currency: "USD", amount });
  const priceOf = async (ref: contracts.ContentRef | undefined) => {
    const read = ref && (await store.value.ledger.reader.content(ref));
    return read?.state === "ok"
      ? model.effectiveCost(JSON.parse(new TextDecoder().decode(read.bytes)) as never)
      : undefined;
  };
  const denies = events.flatMap((x, i) => (leaseDeny(x) ? [i] : []));
  const spend = { priced: ZERO, released: ZERO, cut: ZERO, errored: ZERO, unforwarded: 0 };
  const add = (part: "priced" | "released" | "cut" | "errored", m: contracts.Money) => {
    spend[part] = contracts.addMoney(spend[part], m);
  };
  const sent = new Map<string, number>();
  const asked = new Set(events.filter((x) => x.kind === "model.call.requested").map(id));
  /**
   * The broker's route decisions that may be the call's that failed at record `i`: those between the end of
   * the call before it and the next request, since the broker's records reach the run's in batches.
   */
  const routed = (i: number) => {
    const from = events.findLastIndex((x, k) => k < i && ENDS.includes(x.kind));
    const next = events.findIndex((x, k) => k > i && x.kind === "model.call.requested");
    return events.slice(from + 1, next < 0 ? undefined : next).filter(routeDecision);
  };
  for (const [i, x] of events.entries()) {
    if (x.kind === "model.call.requested" && callOf(x).adapter?.kind !== SCRIPTED) {
      sent.set(id(x), i);
    }
    if (x.kind === "model.call.failed" && !asked.has(id(x)) && routed(i).length > 0) {
      sent.set(id(x), i - 1);
    }
  }
  for (const [a, at] of sent) {
    const ended = events.findIndex((x, i) => i > at && ENDS.includes(x.kind) && id(x) === a);
    const end = events[ended];
    const cost = await priceOf(end && callOf(end).cost);
    if (cost?.state === "priced" || cost?.state === "free") {
      add("priced", cost.state === "priced" ? cost.amount : ZERO);
      continue;
    }
    const released = chargeOf("budget.reservation.released", a)?.charged.cost_usd;
    if (released !== undefined && released !== "unpriced") {
      add("released", usd(released));
      continue;
    }
    const error = end?.kind === "model.call.failed" ? callOf(end).error : undefined;
    const used = chargeOf("budget.usage.consumed", a);
    const bound =
      used &&
      usd(budget.priceTokens(o.tariff, used.charged.input_tokens, used.charged.output_tokens));
    const next = events.slice(ended + 1).findIndex((x) => x.kind === "model.call.requested");
    if (!asked.has(a) && routed(ended).every(leaseDeny)) {
      spend.unforwarded += 1;
      continue;
    }
    const stopped = events
      .slice(ended + 1, next < 0 ? undefined : ended + 1 + next)
      .some((x) => x.kind === "kernel.interrupt.applied" && callOf(x).target === "stream");
    if (bound && error?.class === "aborted" && stopped) {
      add("cut", bound);
      continue;
    }
    const deny = asked.has(a) && error?.status === 403 ? denies.findIndex((i) => i > at) : -1;
    if (deny >= 0) {
      denies.splice(deny, 1);
      spend.unforwarded += 1;
      continue;
    }
    const usageless =
      used?.basis.input_tokens === "estimated" && used.basis.output_tokens === "estimated";
    if (bound && error?.status !== undefined && usageless && o.named?.includes(a)) {
      add("errored", bound);
      continue;
    }
    return undefined;
  }
  return spend;
}
