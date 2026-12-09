/**
 * The composed run's broker leases (T94m; ADR-328; D-T59-5's `renew` clause; REQ-SEC-413, REQ-OBS-319).
 * The broker's renewal asks are answered by `budget`'s renewal over the run's guard, whose grant is made
 * in the sidecar child over the run's meter (`lease-frames`). Only the model placement, and the `exec`
 * placement while a dispatch holds it, is granted a lease; any other ask, a refused reservation and a
 * gone child answer null, which the broker refuses `budget_exhausted`.
 * - **Earlier leases.** Before each grant, in the same step, the placement's earlier leases with no live
 *   attempt are closed in the child and settled on the meter.
 * - **The close.** Ahead of the group that ends the drive: the broker's batch is flushed, no renewal is
 *   answered any more, one in flight is awaited, and every lease is closed and settled. An `exec` lease is
 *   closed at its dispatch's settle. A lease with a live attempt stays until the broker's stop has cut it.
 * - **The charge.** The guard charges the kernel's own calls, so a model lease's reservation only held
 *   capacity and is released, on the run's accounted records. The guard charges no `exec` call, so an
 *   `exec` lease's is held and reconciled: what its attempts settled or hold is consumed, the rest released.
 * - **A resume's restart** (T94n.9a; ADR-364): at the hand-over, an earlier child's lease reservations are
 *   settled whole, fail closed, before any recovery act or resumed grant.
 */
import {
  type AccountRef,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  canonicalize,
  digest,
  err,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { AccountVector, ControlOutcome, OperationRef } from "@heniochos/contracts/run";
import type { AccountMeter, LeaseGranter } from "@heniochos/budget";
import type { EstimateInputs, LeaseFrames } from "./lease-frames.js";
import type { RunBudget } from "./run-budget.js";

/** The steps one settlement, and the closes one stop, try before they give up: each retries a conflict or a live attempt. */
const TRIES = 8;
const CUT_TRIES = 64;

/** The account reservation that funds `lease` of `run`: `budget`'s derivation (`lease.ts`' `grant`), copied, pinned by the composed lease cases. */
export const leaseReservation = (lease: string, run: RunRef): string =>
  `lease-${unwrap(digest({ lease, run }), "sdk").slice(7, 39)}`;

/** What the run's leases are granted over, bound by the run's builder: its spend and the child's estimate inputs. */
export interface LeaseSpend {
  readonly budget: Pick<RunBudget, "meter" | "account" | "renew">;
  readonly principal: string;
  readonly inputs: EstimateInputs;
}
export interface RunLeases {
  bind(spend: LeaseSpend): void;
  /** Hands the child the estimate inputs; the admission awaits it before the model placement's `load`. */
  admit(): Promise<void>;
  /** The broker client's `renew` for a placement. */
  renew(placement: string): Promise<string | null>;
  /** At an `exec` dispatch's settle, once it holds the placement no more: its leases are closed and reconciled. */
  settled(): Promise<void>;
  /** Ahead of the group that ends the drive. */
  end(): Promise<void>;
  /** A suspended drive went on in place: renewals are answered again. */
  reopen(): void;
  /** Once the broker has stopped: closes what is left, unless `suspended`, whose lease another may hold already. */
  close(suspended: boolean): Promise<void>;
  /**
   * At a resume's hand-over, once the account is open (ADR-364): settles every open `lease-` reservation
   * whole, never asking the restarted child, which granted none of them. One its run's recorded lease
   * names on the model placement is released on the accounted head; any other is consumed. A settlement
   * that cannot complete refuses `budget_unavailable`, and no renewal is answered after it.
   */
  restart(): Promise<Result<void, Refusal>>;
}
export interface RunLeasesInputs {
  readonly run: RunRef;
  readonly frames: LeaseFrames | undefined;
  readonly model: string;
  readonly exec: string | undefined;
  /** Whether a dispatch holds the `exec` placement now. */
  readonly holds: () => boolean;
  /** The broker hands over its batch, and it is committed. */
  readonly flush: () => Promise<void>;
  /** A resumed run's leases its committed `egress.request.decided` records name, each with its placement. */
  readonly recorded?: readonly RecordedLease[];
}
/** A lease a committed `egress.request.decided` record names, and the placement it was decided on. */
export interface RecordedLease {
  readonly lease: string;
  readonly placement: string | undefined;
}
interface Granted {
  readonly lease: string;
  readonly placement: string;
  readonly reservation: string;
  readonly vector: AccountVector;
  /** What its closed attempts used, once closed; the whole vector where the child is gone. */
  used?: AccountVector;
}

export function runLeases(inputs: RunLeasesInputs): RunLeases {
  const { run, frames, exec } = inputs;
  let spend: LeaseSpend | undefined;
  let ended = false;
  const granted = new Map<string, Granted>();
  // Each renewal in flight, with its placement.
  const inFlight = new Map<Promise<unknown>, string>();
  const eligible = (placement: string) =>
    !ended && (placement === inputs.model || (placement === exec && inputs.holds()));

  /** A grant through the child, each reservation it makes tracked until the meter refuses it. */
  const granter =
    (placement: string, over: LeaseFrames): LeaseGranter =>
    async (meter, request, operation) => {
      if (!eligible(placement)) {
        return err(refusal("lease_unfunded", "the placement takes no lease now", ["placement"]));
      }
      const { lease, vector } = request;
      const reserve: typeof meter.reserve = async (r, ...rest) => {
        granted.set(lease, { lease, placement, reservation: r.reservation, vector });
        const outcome = await meter.reserve(r, ...rest);
        if (outcome.kind === "refused") {
          granted.delete(lease);
        }
        return outcome;
      };
      return over.grant({ ...meter, reserve }, request, operation);
    };
  /** Closes `g` in the child, then settles its reservation; a lease with a live attempt is left as it is. */
  async function closeOne(g: Granted, s: LeaseSpend): Promise<void> {
    if (!g.used) {
      const c = await (frames as LeaseFrames).close(g.lease);
      if (!c.ok && c.error.code === "lease_live") {
        return;
      }
      // Never granted in the child: nothing was forwarded. With the child gone, what it was is unknown.
      const lost = !c.ok && c.error.code === "lease_unknown" ? {} : g.vector;
      g.used = c.ok ? less(g.vector, c.value.released) : lost;
    }
    if (await settle(g, g.used, s).catch(() => false)) {
      granted.delete(g.lease);
    }
  }
  async function settle(g: Granted, used: AccountVector, s: LeaseSpend): Promise<boolean> {
    const { meter, account } = s.budget;
    for (let n = 0; n < TRIES; n += 1) {
      const r = await settleStep(meter, account, g, used, s.principal);
      if (r === undefined || r.kind === "accepted") {
        return true;
      }
      if (r.kind === "unknown" || r.reason.code !== "revision_stale") {
        return r.kind === "refused" && r.reason.code === "reservation_closed";
      }
    }
    return false;
  }
  /** One try: a model lease's reservation released on the run's accounted head; an `exec` one's, or one with nothing accounted, held and reconciled. */
  async function settleStep(
    meter: AccountMeter,
    account: AccountRef,
    g: Granted,
    used: AccountVector,
    principal: string,
  ): Promise<ControlOutcome | undefined> {
    const operation = () =>
      ({ scope: run.scope, principal, id: crypto.randomUUID() }) as OperationRef;
    const f = await meter.view(account);
    const x = await meter.exposure(account);
    if (!("revision" in f) || !("exposures" in x)) {
      throw new RangeError("the run's account is not read");
    }
    const open = x.exposures.find((e) => e.reservation === g.reservation);
    if (!open) {
      return undefined;
    }
    const at = { account, reservation: open.reservation, expectedRevision: f.revision };
    const stream = { kind: "run" as const, ref: run };
    const head = f.cursors.find((c) => same(c.stream, stream))?.head;
    if (g.placement === inputs.model && open.cause === "dispatched" && head?.kind === "committed") {
      const proof = [{ stream, seq: head.seq, hash: head.hash } as RecordRef];
      return meter.settle({ ...at, proof }, operation());
    }
    if (open.cause === "dispatched") {
      const evidence = open.evidence;
      const held = await meter.hold({ ...at, cause: "lost-receipt", evidence }, operation());
      return held.kind === "accepted" ? settleStep(meter, account, g, used, principal) : held;
    }
    const consumed = least(used, open.amount);
    const unused = less(open.amount, consumed);
    return meter.reconcile({ ...at, consumed, unused, evidence: open.evidence }, operation());
  }
  const closeAll = async (of: (g: Granted) => boolean = () => true) => {
    for (const g of [...granted.values()].filter(of)) {
      await closeOne(g, spend as LeaseSpend);
    }
  };
  const awaited = async (of: (placement: string) => boolean = () => true) =>
    void (await Promise.allSettled([...inFlight].flatMap(([step, p]) => (of(p) ? [step] : []))));
  return {
    bind: (s) => void (spend = s),
    async admit() {
      if (spend) {
        await frames?.inputs(spend.inputs);
      }
    },
    async renew(placement) {
      // The asking call's estimate is the child's latest, read before any other frame arrives.
      const call = frames?.estimated();
      const s = spend;
      if (!frames || !s || !call || !eligible(placement)) {
        return null;
      }
      const first = () => closeAll((g) => g.placement === placement);
      const step = s.budget.renew({ route: placement, call, first }, granter(placement, frames));
      inFlight.set(step, placement);
      try {
        return await step;
      } finally {
        inFlight.delete(step);
      }
    },
    async settled() {
      await awaited((p) => p === exec);
      await closeAll((g) => g.placement === exec);
    },
    async end() {
      await inputs.flush();
      ended = true;
      await awaited();
      await closeAll();
    },
    reopen: () => void (ended = false),
    async restart() {
      const s = spend;
      // Each recorded lease's reservation by `budget`'s derivation; an unmatched one has no placement.
      const named = new Map(
        (inputs.recorded ?? []).map((r) => [leaseReservation(r.lease, run), r.placement ?? ""]),
      );
      try {
        const x = s ? await s.budget.meter.exposure(s.budget.account) : undefined;
        if (!s || !x || !("exposures" in x)) {
          throw new RangeError("the run's account is not read");
        }
        for (const e of x.exposures.filter((o) => o.reservation.startsWith("lease-"))) {
          const placement = named.get(e.reservation) ?? "";
          const g = {
            lease: e.reservation,
            placement,
            reservation: e.reservation,
            vector: e.amount,
          };
          if (!(await settle(g, e.amount, s))) {
            throw new RangeError("a lease's reservation was not settled");
          }
        }
        return ok(undefined);
      } catch {
        ended = true;
        return err(
          refusal("budget_unavailable", "an earlier lease's reservation was not settled", [
            "budget",
            "leases",
          ]),
        );
      }
    },
    async close(suspended) {
      ended = true;
      await awaited();
      // The broker's stop has cut every attempt, and each holds as its socket closes in the child.
      for (let n = 0; n < CUT_TRIES && granted.size > 0 && !suspended; n += 1) {
        await closeAll();
      }
      frames?.stop();
    },
  };
}

const same = (a: unknown, b: unknown) =>
  unwrap(canonicalize(a), "sdk") === unwrap(canonicalize(b), "sdk");
const entries = (v: AccountVector, f: (k: string, n: bigint) => bigint): AccountVector =>
  Object.fromEntries(Object.entries(v).map(([k, n]) => [k, f(k, BigInt(n)).toString()]));
/** `v` less `w`, never below zero. */
const less = (v: AccountVector, w: AccountVector): AccountVector =>
  entries(v, (k, n) => (n > BigInt(w[k] ?? "0") ? n - BigInt(w[k] ?? "0") : 0n));
/** The smaller of the two per key of `v`. */
const least = (v: AccountVector, w: AccountVector): AccountVector =>
  entries(v, (k, n) => (n < BigInt(w[k] ?? "0") ? n : BigInt(w[k] ?? "0")));
