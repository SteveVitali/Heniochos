/**
 * Broker leases and disclosure reservations (SD-075; ADR-165; REQ-OBS-319, REQ-SEC-716; T3 §5.2, S5
 * §5.4), C0 slice.
 * - **Leases.** A lease is granted only after its vector is reserved on the account through the
 *   `BudgetMeter`, so it is account-backed, never new money. The broker owns its own lease log: a
 *   fold over synchronous entries, so a broker restarted over the same log reconstructs every grant
 *   and every attempt's balance. A broker writes under a generation; raising the fence makes every
 *   older generation stale, and a stale generation cannot reserve. Each attempt reserves within its
 *   lease before forwarding, and settles once: consumed (a partial settlement releases only the
 *   proven-unused rest) or held while its outcome is uncertain. `reserve`, `settle`, `hold` and
 *   `close` are synchronous and touch only the log, so settlement never waits on the orchestrator's
 *   event loop.
 * - **Disclosures.** A disclosure's resource, capture and recipient budgets are reserved before it is
 *   prepared; the last current check before each handoff runs in the same serial order as revoke and
 *   erase, and the handoff starts in that same step. A revoke or erase ordered before it cancels; one
 *   ordered after it cannot recall the handed-off bytes and is recorded as after.
 */
import {
  type AccountRef,
  type Clock,
  type Digest,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
  requireSeams,
  systemClock,
  unwrap,
} from "@heniochos/contracts";
import type { AccountVector, BudgetMeter, OperationRef } from "@heniochos/contracts/run";

const PART = "budget";
const UINT = /^(?:0|[1-9][0-9]{0,127})$/u;
const toBig = (v: AccountVector): Map<string, bigint> =>
  new Map(Object.entries(v).map(([k, n]) => [k, BigInt(n)]));
const fromBig = (v: Map<string, bigint>): AccountVector =>
  Object.fromEntries([...v].filter(([, n]) => n !== 0n).map(([k, n]) => [k, n.toString()]));
const vector = (v: unknown): v is AccountVector =>
  typeof v === "object" &&
  v !== null &&
  Object.values(v).every((n) => typeof n === "string" && UINT.test(n));

/** A lease grant (T3 §5.2): its bindings, account-backed vector, generation, absolute expiry and in-flight cap. */
export interface LeaseGrant {
  readonly lease: string;
  readonly account: AccountRef;
  readonly run: RunRef;
  readonly route: string;
  /** The account reservation that funds it. */
  readonly reservation: string;
  readonly vector: AccountVector;
  readonly generation: number;
  readonly expiresAt: number;
  readonly maxInFlight: number;
}
/** One entry of a broker's lease log. */
export type LeaseEntry =
  | { readonly kind: "fenced"; readonly generation: number }
  | { readonly kind: "granted"; readonly grant: LeaseGrant }
  | {
      readonly kind: "reserved";
      readonly lease: string;
      readonly attempt: string;
      readonly amount: AccountVector;
      readonly generation: number;
    }
  | {
      readonly kind: "settled";
      readonly lease: string;
      readonly attempt: string;
      readonly consumed: AccountVector;
    }
  | { readonly kind: "held"; readonly lease: string; readonly attempt: string }
  | {
      readonly kind: "closed";
      readonly lease: string;
      readonly released: AccountVector;
      readonly held: AccountVector;
    };
/** The broker's own durable, fenced log. `append` is synchronous: an entry is durable when it returns. */
export interface LeaseLog {
  entries(): readonly LeaseEntry[];
  append(entry: LeaseEntry): void;
}
/** A volatile lease log, optionally seeded with a prior log's entries (a reconstruction). */
export function createMemoryLeaseLog(prior: readonly LeaseEntry[] = []): LeaseLog {
  const log = structuredClone([...prior]);
  return { entries: () => log, append: (e) => void log.push(structuredClone(e)) };
}

/** One lease's state, folded from the log. */
export interface LeaseView {
  readonly grant: LeaseGrant;
  readonly attempts: Readonly<
    Record<
      string,
      {
        readonly state: "reserved" | "settled" | "held";
        readonly amount: AccountVector;
        readonly consumed?: AccountVector;
      }
    >
  >;
  readonly available: AccountVector;
  readonly closed: boolean;
}
export interface LeaseBroker {
  readonly generation: number;
  /** Reserves `request.vector` on the account through the meter, then records the grant; a refused reservation grants nothing. */
  grant(
    meter: BudgetMeter,
    request: Omit<LeaseGrant, "generation" | "reservation"> & { readonly expectedRevision: number },
    operation: OperationRef,
  ): Promise<Result<LeaseGrant, Refusal>>;
  /** Raises the durable fence to `generation`, after which every older generation is stale. */
  fence(generation: number): Result<number, Refusal>;
  reserve(lease: string, attempt: string, amount: AccountVector): Result<LeaseView, Refusal>;
  settle(lease: string, attempt: string, consumed: AccountVector): Result<LeaseView, Refusal>;
  hold(lease: string, attempt: string): Result<LeaseView, Refusal>;
  /** Closes a lease with no live attempt: releases the proven-unused capacity and keeps the held attempts' amounts held. */
  close(
    lease: string,
  ): Result<{ readonly released: AccountVector; readonly held: AccountVector }, Refusal>;
  view(lease: string): LeaseView | undefined;
}
export interface LeaseBrokerConfig {
  readonly generation: number;
}
export interface LeaseBrokerDeps {
  readonly log: LeaseLog;
  readonly clock?: Clock;
}

interface Folded {
  fence: number;
  leases: Map<
    string,
    {
      grant: LeaseGrant;
      attempts: Map<
        string,
        { state: "reserved" | "settled" | "held"; amount: AccountVector; consumed?: AccountVector }
      >;
      closed: boolean;
    }
  >;
}
function fold(entries: readonly LeaseEntry[]): Folded {
  const f: Folded = { fence: 0, leases: new Map() };
  for (const e of entries) {
    if (e.kind === "fenced") {
      f.fence = Math.max(f.fence, e.generation);
    } else if (e.kind === "granted") {
      f.leases.set(e.grant.lease, { grant: e.grant, attempts: new Map(), closed: false });
    } else {
      const l = f.leases.get(e.lease);
      if (!l) {
        continue;
      }
      if (e.kind === "reserved") {
        l.attempts.set(e.attempt, { state: "reserved", amount: e.amount });
      } else if (e.kind === "closed") {
        l.closed = true;
      } else {
        const a = l.attempts.get(e.attempt);
        if (a) {
          Object.assign(
            a,
            e.kind === "settled" ? { state: "settled", consumed: e.consumed } : { state: "held" },
          );
        }
      }
    }
  }
  return f;
}
/** What a lease still has for new attempts: its vector less every attempt's reservation, except the proven-unused rest of a settled one. */
function availableOf(
  l: Folded["leases"] extends Map<string, infer V> ? V : never,
): Map<string, bigint> {
  const out = toBig(l.grant.vector);
  for (const a of l.attempts.values()) {
    for (const [k, n] of toBig(a.state === "settled" ? (a.consumed as AccountVector) : a.amount)) {
      out.set(k, (out.get(k) ?? 0n) - n);
    }
  }
  return out;
}

/**
 * A broker's lease API over its own log (REQ-OBS-319). A broker at a generation below the log's fence
 * is refused at construction (`generation_stale`), and every write re-checks the fence, so a broker
 * superseded while running stops dispatching.
 */
export function createLeaseBroker(config: LeaseBrokerConfig, deps: LeaseBrokerDeps): LeaseBroker {
  requireSeams(PART, deps, ["log"]);
  if (!Number.isSafeInteger(config?.generation) || config.generation < 1) {
    throw new RefusedError(
      PART,
      refusal("config_invalid", "a broker writes under a positive generation", [
        "config",
        "generation",
      ]),
    );
  }
  const { log } = deps;
  const clock = deps.clock ?? systemClock;
  const g = config.generation;
  const stale = (): Refusal | undefined =>
    fold(log.entries()).fence > g
      ? refusal("generation_stale", "a broker below the durable fence cannot dispatch", [
          "generation",
        ])
      : undefined;
  const viewOf = (lease: string): LeaseView | undefined => {
    const l = fold(log.entries()).leases.get(lease);
    return (
      l && {
        grant: l.grant,
        attempts: Object.fromEntries(l.attempts),
        available: fromBig(availableOf(l)),
        closed: l.closed,
      }
    );
  };
  const live = (
    lease: string,
  ): Result<NonNullable<ReturnType<Folded["leases"]["get"]>>, Refusal> => {
    const s = stale();
    if (s) {
      return err(s);
    }
    const l = fold(log.entries()).leases.get(lease);
    if (!l) {
      return err(refusal("lease_unknown", "the lease is not in this broker's log", ["lease"]));
    }
    if (l.closed) {
      return err(
        refusal("lease_closed", "a closed lease takes no new attempt or settlement", ["lease"]),
      );
    }
    return ok(l);
  };
  const attemptOf = (lease: string, attempt: string) => {
    const l = live(lease);
    if (!l.ok) {
      return l;
    }
    const a = l.value.attempts.get(attempt);
    return !a
      ? err(
          refusal("attempt_unknown", "the attempt holds no reservation in the lease", ["attempt"]),
        )
      : a.state !== "reserved"
        ? err(refusal("attempt_settled", "an attempt settles once", ["attempt"]))
        : ok(a);
  };
  const superseded = stale();
  if (superseded) {
    throw new RefusedError(PART, superseded);
  }
  return {
    generation: g,
    async grant(meter, request, operation) {
      const s = stale();
      if (s) {
        return err(s);
      }
      if (
        !vector(request.vector) ||
        !Number.isSafeInteger(request.maxInFlight) ||
        request.maxInFlight < 1
      ) {
        return err(
          refusal("lease_invalid", "a lease is an account vector with a positive in-flight cap", [
            "request",
          ]),
        );
      }
      if (fold(log.entries()).leases.has(request.lease)) {
        return err(refusal("lease_exists", "a lease id is granted once", ["lease"]));
      }
      const reservation = `lease-${unwrap(digest({ lease: request.lease, run: request.run }), PART).slice(7, 39)}`;
      const reserved = await meter.reserve(
        {
          account: request.account,
          owner: request.run,
          reservation: reservation as never,
          amount: request.vector,
          binding: unwrap(digest({ lease: request.lease, route: request.route }), PART) as Digest,
          expectedRevision: request.expectedRevision,
        },
        operation,
      );
      if (reserved.kind !== "accepted") {
        return err(
          refusal("lease_unfunded", "a lease is granted only on an accepted account reservation", [
            "vector",
          ]),
        );
      }
      const { expectedRevision: _, ...rest } = request;
      const grant: LeaseGrant = { ...rest, reservation, generation: g };
      const again = stale();
      if (again) {
        return err(again);
      }
      log.append({ kind: "granted", grant });
      return ok(grant);
    },
    fence(generation) {
      if (!Number.isSafeInteger(generation) || generation <= fold(log.entries()).fence) {
        return err(refusal("fence_not_raised", "a fence only rises", ["generation"]));
      }
      log.append({ kind: "fenced", generation });
      return ok(generation);
    },
    reserve(lease, attempt, amount) {
      const l = live(lease);
      if (!l.ok) {
        return l;
      }
      if (l.value.grant.generation > g) {
        return err(
          refusal("generation_stale", "a lease granted by a later broker is not this broker's", [
            "generation",
          ]),
        );
      }
      if (clock.now() >= l.value.grant.expiresAt) {
        return err(refusal("lease_expired", "an expired lease forwards nothing new", ["lease"]));
      }
      if (l.value.attempts.has(attempt)) {
        return err(refusal("attempt_exists", "an attempt reserves once", ["attempt"]));
      }
      if (
        [...l.value.attempts.values()].filter((a) => a.state === "reserved").length >=
        l.value.grant.maxInFlight
      ) {
        return err(
          refusal("lease_in_flight_cap", "the lease's in-flight cap is reached", ["lease"]),
        );
      }
      if (!vector(amount)) {
        return err(refusal("lease_invalid", "an attempt reserves an account vector", ["amount"]));
      }
      const free = availableOf(l.value);
      for (const [k, n] of toBig(amount)) {
        if (n > (free.get(k) ?? 0n)) {
          return err(
            refusal(
              "lease_exhausted",
              "the attempt's declared bound does not fit the lease; it is refused before forwarding",
              ["amount", k],
            ),
          );
        }
      }
      log.append({ kind: "reserved", lease, attempt, amount, generation: g });
      return ok(viewOf(lease) as LeaseView);
    },
    settle(lease, attempt, consumed) {
      const a = attemptOf(lease, attempt);
      if (!a.ok) {
        return a;
      }
      if (
        !vector(consumed) ||
        [...toBig(consumed)].some(([k, n]) => n > (toBig(a.value.amount).get(k) ?? 0n))
      ) {
        return err(
          refusal(
            "settlement_exceeds_reservation",
            "a settlement consumes at most what the attempt reserved",
            ["consumed"],
          ),
        );
      }
      log.append({ kind: "settled", lease, attempt, consumed });
      return ok(viewOf(lease) as LeaseView);
    },
    hold(lease, attempt) {
      const a = attemptOf(lease, attempt);
      if (!a.ok) {
        return a;
      }
      log.append({ kind: "held", lease, attempt });
      return ok(viewOf(lease) as LeaseView);
    },
    close(lease) {
      const l = live(lease);
      if (!l.ok) {
        return l;
      }
      if ([...l.value.attempts.values()].some((a) => a.state === "reserved")) {
        return err(
          refusal("lease_live", "a lease closes only with no live unfenced attempt", ["lease"]),
        );
      }
      const held = new Map<string, bigint>();
      for (const a of l.value.attempts.values()) {
        if (a.state === "held") {
          for (const [k, n] of toBig(a.amount)) {
            held.set(k, (held.get(k) ?? 0n) + n);
          }
        }
      }
      const released = fromBig(availableOf(l.value));
      log.append({ kind: "closed", lease, released, held: fromBig(held) });
      return ok({ released, held: fromBig(held) });
    },
    view: viewOf,
  };
}

// ---- Disclosure reservations (REQ-SEC-716) ----

/** A disclosure's budgets: the account resource vector, the captured bytes and the recipients it may reach. */
export interface DisclosureBudget {
  readonly resource: AccountVector;
  readonly captureBytes: number;
  readonly recipients: number;
}
export type HandoffResult<T> =
  | { readonly kind: "handed_off"; readonly value: T }
  | { readonly kind: "cancelled"; readonly by: "revoke" | "erase" };
export interface DisclosureGate {
  /** Reserves the disclosure's budgets, the resource vector on the account; nothing is prepared without it. */
  reserve(
    disclosure: string,
    budget: DisclosureBudget,
    expectedRevision: number,
    operation: OperationRef,
  ): Promise<Result<DisclosureBudget, Refusal>>;
  /** Refuses `disclosure_unreserved` for a disclosure with no reservation, before any buffer is produced. */
  prepare(disclosure: string): Result<DisclosureBudget, Refusal>;
  /** The last current check and the start of `send`, in one step of the barrier's order. */
  handoff<T>(disclosure: string, send: () => T): Promise<Result<HandoffResult<T>, Refusal>>;
  /** Revokes, in the barrier's order; a handoff already started is recorded as before it. */
  revoke(): Promise<{ readonly after: readonly string[] }>;
  erase(): Promise<{ readonly after: readonly string[] }>;
}
export interface DisclosureGateConfig {
  readonly account: AccountRef;
  readonly run: RunRef;
  readonly captureBytes: number;
  readonly recipients: number;
}
export interface DisclosureGateDeps {
  readonly meter: BudgetMeter;
}

/** The disclosure gate over the account's meter (REQ-SEC-716; S5 §5.4's state machine, C0 slice). */
export function createDisclosureGate(
  config: DisclosureGateConfig,
  deps: DisclosureGateDeps,
): DisclosureGate {
  requireSeams(PART, deps, ["meter"]);
  const reserved = new Map<string, DisclosureBudget>();
  const handedOff: string[] = [];
  let capture = config.captureBytes;
  let recipients = config.recipients;
  let stopped: "revoke" | "erase" | undefined;
  let barrier: Promise<unknown> = Promise.resolve();
  /** Runs `step` after every earlier barrier step, alone. */
  const ordered = <T>(step: () => T): Promise<T> => {
    const next = barrier.then(step);
    barrier = next.catch(() => undefined);
    return next;
  };
  const stop = (by: "revoke" | "erase") =>
    ordered(() => ((stopped ??= by), { after: [...handedOff] }));
  return {
    async reserve(disclosure, budget, expectedRevision, operation) {
      if (reserved.has(disclosure)) {
        return err(refusal("disclosure_reserved", "a disclosure reserves once", ["disclosure"]));
      }
      if (budget.captureBytes > capture || budget.recipients > recipients) {
        return err(
          refusal(
            "disclosure_budget_exhausted",
            "the capture or recipient budget does not cover the disclosure",
            ["budget"],
          ),
        );
      }
      const r = await deps.meter.reserve(
        {
          account: config.account,
          owner: config.run,
          reservation: `disclosure-${disclosure}` as never,
          amount: budget.resource,
          binding: unwrap(digest({ disclosure }), PART) as Digest,
          expectedRevision,
        },
        operation,
      );
      if (r.kind !== "accepted") {
        return err(
          refusal(
            "disclosure_budget_exhausted",
            "the resource budget is reserved on the account before preparing",
            ["budget", "resource"],
          ),
        );
      }
      capture -= budget.captureBytes;
      recipients -= budget.recipients;
      reserved.set(disclosure, budget);
      return ok(budget);
    },
    prepare(disclosure) {
      const b = reserved.get(disclosure);
      return b
        ? ok(b)
        : err(
            refusal(
              "disclosure_unreserved",
              "a disclosure is prepared only after its budgets are reserved",
              ["disclosure"],
            ),
          );
    },
    handoff(disclosure, send) {
      return ordered(() => {
        if (!reserved.has(disclosure)) {
          return err(
            refusal(
              "disclosure_unreserved",
              "a disclosure is handed off only after its budgets are reserved",
              ["disclosure"],
            ),
          );
        }
        if (stopped) {
          return ok({ kind: "cancelled" as const, by: stopped });
        }
        handedOff.push(disclosure);
        return ok({ kind: "handed_off" as const, value: send() });
      });
    },
    revoke: () => stop("revoke"),
    erase: () => stop("erase"),
  };
}
