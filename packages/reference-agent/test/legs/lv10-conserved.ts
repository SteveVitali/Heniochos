// T105a's conservation check (ADR-454; the leg's "reservations conserved"), over a run's records and its
// account's, both read from the store:
// - each reservation the run's guard made is settled once, before the run's last record, by the one guard
//   record that names it: `budget.usage.consumed`, or a resume's `budget.reservation.released`;
// - the account released the rest of it on that record's proof, so none is left open;
// - what the account kept is what that record charged, never a price worked out from the table: its tokens
//   and its money, or the whole money bound where its cost is `unpriced`.
// So it holds for each call the spend rule reads (`lv10-spend.ts`): a priced one, a released one, one cut in
// process at its bound, and one the broker refused, whose spend is zero and whose reservation still settles.
// A broker lease's reservation is no guard's, so no guard record names it. It is counted apart and must be
// released or reconciled on the account, as `run-leases.ts` closes one; a fixture run has none.
import type { contracts } from "@heniochos/sdk";
import type { Captured } from "../flow-support.js";
import { eventsOf } from "./lv01.js";

type Records = readonly contracts.EventEnvelope[];
type Vector = Readonly<Record<string, string>>;
/** An account record's own reading: a reservation made, or the rest of one released on its proof. */
interface Step {
  readonly kind?: string;
  readonly reservation?: string;
  readonly amount?: Vector;
  readonly released?: Vector;
  readonly proof?: readonly { readonly hash: string }[];
}
interface Settled {
  readonly reservation?: string;
  readonly charged: Readonly<Record<string, unknown>> & {
    readonly cost_usd: contracts.Decimal | "unpriced";
  };
}
const GUARD_RECORDS = ["budget.usage.consumed", "budget.reservation.released"];
const MONEY = "money:USD";
/** The account's USD quantum is 10^-9, and the guard rounds a charge up to it. */
const MONEY_SCALE = 9;
const quanta = (d: contracts.Decimal): bigint => {
  const [n, shift] = [BigInt(d.coefficient), MONEY_SCALE - d.scale];
  const unit = 10n ** BigInt(Math.abs(shift));
  return shift >= 0 ? n * unit : (n + unit - 1n) / unit;
};

/** `run`'s account records, from its accounting stream. */
export async function accountOf(e: Captured, run: contracts.RunRef): Promise<Records> {
  const store = e.composition.store();
  const header = (await eventsOf(e, run))[0]?.payload as { principal?: string } | undefined;
  const ref = {
    scope: run.scope,
    partition: header?.principal,
    domain: "accounting",
    stream: `acct-${run.run}`,
  };
  const out: contracts.EventEnvelope[] = [];
  if (store.ok) {
    for await (const x of store.value.ledger.reader.stream({ kind: "control", ref } as never)) {
      out.push(x);
    }
  }
  return out;
}

/** A run's reservations read: how many settled, how many are a broker lease's, and each finding. */
export interface Conserved {
  readonly settled: number;
  readonly leases: number;
  readonly findings: readonly string[];
}
/** The check over run records `rs` and `account`'s; a run that has a finding holds its rows. */
export function conserved(rs: Records, account: Records): Conserved {
  const steps = account.map((x) => x.payload as Step);
  const made = steps.filter((s) => s.kind === "reserve");
  const guarded = made.filter((s) => s.reservation?.startsWith("guard~"));
  const last = rs.at(-1)?.seq ?? 0;

  const findingOf = (s: Step): string | undefined => {
    const at = `${String(s.reservation?.split(":").slice(1).join(":"))}:`;
    const named = rs.filter(
      (x) => GUARD_RECORDS.includes(x.kind) && (x.payload as Settled).reservation === s.reservation,
    );
    const [record] = named;
    if (record === undefined || named.length > 1 || record.seq >= last) {
      return `${at} not settled once before the run's end`;
    }
    const freed = steps.filter((x) => x.kind === "release" && x.reservation === s.reservation);
    if (freed.length !== 1 || freed[0]?.proof?.[0]?.hash !== record.hash) {
      return `${at} left open on the account`;
    }
    const { charged } = record.payload as Settled;
    const amount = s.amount ?? {};
    const isCharged = Object.entries(amount).every(([key, reserved]) => {
      const bound = BigInt(reserved);
      const kept = bound - BigInt(freed[0]?.released?.[key] ?? "0");
      const cost = charged.cost_usd;
      const money = cost === "unpriced" ? bound : quanta(cost);
      const charge = key === MONEY ? money : BigInt(String(charged[key]));
      // A charge past its reservation keeps all of it; the account records the rest as an overrun.
      return kept === (charge < bound ? charge : bound);
    });
    return isCharged ? undefined : `${at} the account kept other than its charge`;
  };

  const leases = made.filter((s) => !guarded.includes(s));
  const isClosed = (s: Step) =>
    steps.some(
      (x) => (x.kind === "release" || x.kind === "reconcile") && x.reservation === s.reservation,
    );
  const unsettled = guarded.flatMap((s) => findingOf(s) ?? []);
  const open = leases.filter((s) => !isClosed(s));
  return {
    settled: guarded.length - unsettled.length,
    leases: leases.length,
    findings: [
      ...unsettled,
      ...open.map((s) => `${String(s.reservation)}: left open on the account`),
    ],
  };
}
