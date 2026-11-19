/**
 * The run lease (SD-061; ADR-118; REQ-RUN-330, REQ-RUN-331, REQ-DX-154, REQ-SCOPE-307; R3 §5.2–§5.4,
 * §5.8): `contracts`' `RunLease` over a store adapter. The lease is on the run's row beside its writer
 * fence, its expiry on the store's clock. A timer renews it every `leaseMs / 3`, whatever the run's
 * loop is doing, by compare-and-set on the fence and holder instance, and a renewal is never an event.
 * A renewal refused because the fence was raised, or failing until the lease has expired, loses the
 * lease: its observers are told once, its timer stops, and its writer's next append is refused.
 * Expiry permits a takeover; it never revokes a lease, so a holder renewing late keeps it while no
 * takeover has happened.
 */
import type { Instant, SchemaRef, StreamRef, WriterFence } from "@heniochos/contracts";
import type { LeaseHolder, LeaseStatus, RunLease } from "@heniochos/contracts/run";
import type { StoreAdapter } from "./store.js";

/** The local tier's lease length (R3 §5.2), renewed every third of it: 30 s and 10 s. */
export const DEFAULT_LEASE_MS = 30_000;

/** The committed schema of each kind T25 and T41 state, named by its canonical digest; a test holds each equal to the committed file. */
export const LEASE_SCHEMAS = {
  "ledger.run.resumed": {
    id: "heniochos/ledger/run-resumed@1",
    digest: "sha256:70509359d8ba100ed62ac5a6ae5a9a33fe0e7b538c4992e3e9203bb4e13e8a44",
  },
  "ledger.run.unparked": {
    id: "heniochos/ledger/run-unparked@1",
    digest: "sha256:812851514e0962222255df51281148ebf1a02421e08a9eb3ae8e35cd9d9fa692",
  },
  "ledger.run.parked": {
    id: "heniochos/ledger/run-parked@1",
    digest: "sha256:6ba1b0ffcf97724d647a6babb33feb00b04d87d6f58b1d02408bca766bca5dc5",
  },
  "ledger.maintenance.fence_taken": {
    id: "heniochos/ledger/maintenance-fence-taken@1",
    digest: "sha256:65dfe719d18faf12045151b2e562ae6a5ae97525f40bfa48eaab7d07171f4dcc",
  },
  "ledger.maintenance.fence_released": {
    id: "heniochos/ledger/maintenance-fence-released@1",
    digest: "sha256:7b2263b6fc7f8c79963f1ce53e48596429705fa397f129c30c742b68b11dde65",
  },
  "ledger.migration.step_applied": {
    id: "heniochos/ledger/migration-step-applied@1",
    digest: "sha256:5b3f1edcb1d6828280e3b324c2005df9e3be8d8c232e7094a6abda6fc8f93b1f",
  },
} as const satisfies Record<string, SchemaRef>;

/** A repeating timer: `every(ms, tick)` calls `tick` every `ms` until the function it returns is called; a tick may return the work it started. */
export interface LeaseTimers {
  every(ms: number, tick: () => unknown): () => void;
}
/** The real timer: an interval that never keeps the process alive on its own. */
export const systemTimers: LeaseTimers = {
  every(ms, tick) {
    const t = setInterval(() => void Promise.resolve(tick()).catch(() => undefined), ms);
    (t as { unref?: () => void }).unref?.();
    return () => clearInterval(t);
  },
};

/** What a host can observe of a holder's process: gone, running (with its start time where readable), or nothing. */
export type ProcessProbe =
  | { readonly kind: "gone" }
  | { readonly kind: "running"; readonly processStart?: Instant }
  | { readonly kind: "unknown" };
/** The host lease holders run on: the holding process, and a probe of another holder's process on this host. */
export interface LeaseHost {
  readonly process: Omit<LeaseHolder, "instance">;
  probe(holder: LeaseHolder): ProcessProbe;
}
/**
 * A host that observes nothing, the default where no built-in may load: its holders are never found
 * dead, so a takeover waits for an expiry or a release. `localHost()` on `@heniochos/ledger/sqlite`
 * observes this host's processes.
 */
export const opaqueHost: LeaseHost = {
  process: { host: "unknown", pid: 0, processStart: new Date(0).toISOString() as Instant },
  probe: () => ({ kind: "unknown" }),
};

/** Whether `holder` is a dead process on this host (R3 §5.3): its pid is gone, or belongs now to a process with another start time. */
export function holderDead(host: LeaseHost, holder: LeaseHolder): boolean {
  if (host.process.host === "unknown" || holder.host !== host.process.host) {
    return false;
  }
  const seen = host.probe(holder);
  return (
    seen.kind === "gone" ||
    (seen.kind === "running" &&
      seen.processStart !== undefined &&
      seen.processStart !== holder.processStart)
  );
}

/** A lease this process holds, as its writer sees it. */
export interface HeldLease extends RunLease {
  /** Why the lease is no longer held, once it is not; the writer then refuses every append. */
  readonly lost: "superseded" | "unavailable" | "released" | undefined;
  /** Marks the lease lost, after an append was refused `superseded`, and tells its observers. */
  lose(why: "superseded" | "unavailable"): void;
  /** Stops the timer once the run is closed. */
  stop(): void;
}

const iso = (ms: number) => new Date(ms).toISOString() as Instant;

/** Holds the lease `holder` has on `stream` at `fence` until `expiresAt` (store-clock milliseconds), renewing it on `timers`. */
export function holdLease(o: {
  readonly store: StoreAdapter;
  readonly stream: StreamRef;
  readonly fence: WriterFence;
  readonly holder: LeaseHolder;
  readonly leaseMs: number;
  readonly expiresAt: number;
  readonly timers: LeaseTimers;
}): HeldLease {
  let expiresAt = o.expiresAt;
  let lost: HeldLease["lost"];
  let renewing: Promise<LeaseStatus> | undefined;
  const observers = new Set<(why: "superseded" | "unavailable") => void>();
  // A released lease reads as superseded: the next holder may take the run over at once.
  const gone = (): LeaseStatus => ({
    kind: "lost",
    why: lost === "unavailable" ? "unavailable" : "superseded",
  });
  const lose = (why: "superseded" | "unavailable") => {
    if (lost) {
      return;
    }
    lost = why;
    cancel();
    for (const f of observers) {
      try {
        f(why);
      } catch {
        // an observer never affects the lease
      }
    }
  };
  async function renewal(): Promise<LeaseStatus> {
    const r = await o.store
      .keep(o.stream, { fence: o.fence.fence, instance: o.holder.instance, leaseMs: o.leaseMs })
      .catch(() => ({ kind: "refused" as const, code: "store_error" }));
    if (lost) {
      return gone();
    }
    if (r.kind === "kept") {
      return ((expiresAt = r.lease.expiresAt), { kind: "held", expiresAt: iso(expiresAt) });
    }
    if (r.kind === "superseded") {
      return (lose("superseded"), gone());
    }
    // A failed renewal keeps the lease until it expires on the store's clock; after that the holder stops.
    if (o.store.now() >= expiresAt) {
      return (lose("unavailable"), gone());
    }
    return { kind: "expiring", expiresAt: iso(expiresAt) };
  }
  const lease: HeldLease = {
    get fence() {
      return o.fence;
    },
    get expiresAt() {
      return iso(expiresAt);
    },
    get lost() {
      return lost;
    },
    renew() {
      if (lost) {
        return Promise.resolve(gone());
      }
      // One renewal at a time: a tick that lands during a slow renewal joins it.
      renewing ??= renewal().finally(() => (renewing = undefined));
      return renewing;
    },
    async release() {
      if (lost) {
        return;
      }
      lost = "released";
      cancel();
      await o.store
        .keep(o.stream, { fence: o.fence.fence, instance: o.holder.instance, release: true })
        .catch(() => undefined);
    },
    onLost(observer) {
      observers.add(observer);
      return () => void observers.delete(observer);
    },
    async assertDispatchable(minRemainingMs) {
      if (lost) {
        return gone();
      }
      const left = () => expiresAt - o.store.now();
      if (left() >= minRemainingMs) {
        return { kind: "held", expiresAt: iso(expiresAt) };
      }
      const r = await lease.renew();
      return r.kind === "held" && left() < minRemainingMs
        ? { kind: "expiring", expiresAt: r.expiresAt }
        : r;
    },
    lose,
    stop: () => cancel(),
  };
  const cancel = o.timers.every(Math.max(1, Math.floor(o.leaseMs / 3)), () => lease.renew());
  return lease;
}
