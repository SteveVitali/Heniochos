/**
 * The lease frames to the custody and broker sidecar (T94m; ADR-328; REQ-SEC-413, REQ-OBS-319), on the
 * entry's own tag, which neither the custody nor the broker module reads. One run's broker connection
 * hands the child its estimate inputs, asks it to grant and close leases over the child's own lease log,
 * and hears each estimate the child makes. A grant's account reservation comes back as one meter frame,
 * answered once and only for the grant it belongs to, with the account, owner, amount and revision this
 * side asked for. A child that is gone answers every request refused, so no wait hangs.
 */
import { type Refusal, type Result, err, refusal } from "@heniochos/contracts";
import type { AccountVector, ControlOutcome } from "@heniochos/contracts/run";
import type { LeaseGranter, LeaseGrant, TariffBound } from "@heniochos/budget";
import type { BrokerClientDeps } from "@heniochos/egress";
import type { SidecarChannel } from "./sidecar.js";

const TAG = "heniochos/custody-sidecar@1";
/** What the child estimates a metered body by: the account's funded keys and the run's tariff per model. */
export interface EstimateInputs {
  readonly funded: readonly string[];
  readonly tariffs: ReadonlyMap<string, TariffBound>;
}
/** What a closed lease released and still holds, as the child's lease broker answers. */
export interface LeaseClosed {
  readonly released: AccountVector;
  readonly held: AccountVector;
}
export interface LeaseFrames {
  /** Hands the child `inputs`, before the model placement's `load`. */
  inputs(inputs: EstimateInputs): Promise<void>;
  /** `LeaseBroker.grant` in the child, its reservation made on `meter` here. */
  readonly grant: LeaseGranter;
  close(lease: string): Promise<Result<LeaseClosed, Refusal>>;
  /** The latest estimate the child made: the asking call's, when read as its renewal ask arrives. */
  estimated(): AccountVector | undefined;
  /** Detaches from the channel; every request from then on is refused. */
  stop(): void;
}
type MeterFrame = {
  readonly request: Parameters<Parameters<LeaseGranter>[0]["reserve"]>[0];
  readonly operation: Parameters<LeaseGranter>[2];
};
interface Frame {
  readonly channel?: unknown;
  readonly id?: string;
  readonly estimated?: AccountVector;
  readonly reserve?: MeterFrame;
  readonly result?: unknown;
}
interface Pending {
  readonly settle: (result: unknown) => void;
  reserve?: ((m: MeterFrame) => Promise<ControlOutcome>) | undefined;
}

/** The run's broker client deps take the sidecar's channel under this key, which no interface names. */
const TAKES = Symbol.for("heniochos/sdk/lease-channel");
/** The client deps' member that `take`s the channel of the sidecar the composition connects them to. */
export const takesLeaseChannel = (take: (channel: SidecarChannel) => void): object => ({
  [TAKES]: take,
});
/** Hands `deps` the sidecar's channel, where a run's broker takes one. */
export const giveLeaseChannel = (deps: BrokerClientDeps, channel: SidecarChannel): void =>
  (deps as { readonly [TAKES]?: (channel: SidecarChannel) => void })[TAKES]?.(channel);

const gone = (): Refusal =>
  refusal("custody_unavailable", "the custody and broker sidecar answered no lease request");

/** The lease frames over the sidecar's `channel`; none where no sidecar child serves the run. */
export function leaseFrames(channel: SidecarChannel | undefined): LeaseFrames | undefined {
  if (!channel) {
    return undefined;
  }
  const pending = new Map<string, Pending>();
  let estimated: AccountVector | undefined;
  let stopped = false;
  const send = (frame: object): void =>
    void channel.send({ channel: TAG, ...frame }, (e) => (e ? stop() : undefined));
  const onMessage = (m: unknown) => {
    const f = m as Frame | null;
    if (f?.channel !== TAG) {
      return;
    }
    if (f.estimated) {
      estimated = f.estimated;
      return;
    }
    const p = f.id === undefined ? undefined : pending.get(f.id);
    if (p && f.reserve) {
      const { reserve } = p;
      p.reserve = undefined;
      void reserve?.(f.reserve).then(
        (outcome) => send({ id: f.id, outcome }),
        () => send({ id: f.id, outcome: undefined }),
      );
    } else if (p && f.id !== undefined && Object.hasOwn(f, "result")) {
      pending.delete(f.id);
      p.settle(f.result);
    }
  };
  const stop = (): void => {
    stopped = true;
    channel.off("message", onMessage);
    channel.off("disconnect", stop);
    for (const p of pending.values()) {
      p.settle(undefined);
    }
    pending.clear();
  };
  channel.on("message", onMessage);
  channel.on("disconnect", stop);
  const ask = (request: object, reserve?: Pending["reserve"]): Promise<unknown> =>
    new Promise((settle) => {
      if (stopped) {
        settle(undefined);
        return;
      }
      const id = crypto.randomUUID();
      pending.set(id, { settle, reserve });
      try {
        send({ id, request });
      } catch {
        // The channel closed under the send: `stop` answers every pending request.
        stop();
      }
    });
  const result = <T>(r: unknown): Result<T, Refusal> =>
    typeof (r as { ok?: unknown } | undefined)?.ok === "boolean"
      ? (r as Result<T, Refusal>)
      : err(gone());
  return {
    inputs: async (inputs) => void (await ask({ op: "inputs", ...inputs })),
    grant: async (meter, request, operation) =>
      result<LeaseGrant>(
        await ask({ op: "grant", request, operation }, (m) =>
          meter.reserve(
            {
              ...m.request,
              account: request.account,
              owner: request.run,
              amount: request.vector,
              expectedRevision: request.expectedRevision,
            },
            operation,
          ),
        ),
      ),
    close: async (lease) => result<LeaseClosed>(await ask({ op: "close", lease })),
    estimated: () => estimated,
    stop,
  };
}
