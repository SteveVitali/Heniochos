/**
 * The custody and broker sidecar's starter (SD-182; ADR-297; S4 §3.1, §4.6, §5.1; REQ-SEC-418,
 * REQ-SEC-437). `startCustodySidecar` forks the one sidecar entry, `child/sidecar.mjs`, as egress's
 * `startEgressBroker` forks its child: an empty environment, no argument, no `execArgv`,
 * `serialization: 'advanced'`, and the standard streams ignored beside the IPC channel.
 * - **One channel for both clients.** It returns the child as the channel the keystore port takes
 *   (`createKeystore({ …, custody: "sidecar" }, { channel })`) and the broker client takes
 *   (`connectBroker(channel, start, deps)`), with its pid, a loss signal and a stop.
 * - **Nothing on argv or in the environment.** Custody's roots reach the child only in the keystore
 *   client's first frame. The env-import values reach it only in the entry's own intake frames, each
 *   acknowledged before this resolves, and no frame brings a value back.
 * It adds no mechanism: the custody read and the env-import holder are `keystore`'s.
 */
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { type Refusal, type Result, err, ok, refusal } from "@heniochos/contracts";
import type { BrokerChannel } from "@heniochos/egress";
import type { CustodyChannel } from "@heniochos/keystore";

/** The sidecar child's IPC endpoint, which the keystore port and the broker client share. */
export type SidecarChannel = CustodyChannel &
  BrokerChannel & { once(event: "exit", listener: () => void): unknown };
/** A running custody and broker sidecar, for T94b's supervisor and `LiveCoreComposition`. */
export interface CustodySidecar {
  readonly channel: SidecarChannel;
  /** The child's pid: the broker handle's `pid` reads the same. */
  readonly pid: number;
  /** Settles once the child has exited, by any cause; both ports then refuse. */
  readonly lost: Promise<void>;
  /** Closes the channel from this side; the child closes both modules and exits, and this settles then. */
  stop(): Promise<void>;
}
export interface CustodySidecarOptions {
  /** The values taken from the orchestrator's environment (sandbox's `takeImportedSecrets`), by secret name; each is held in the child with custody `env-import`. */
  readonly imported?: ReadonlyMap<string, string>;
}

const ENTRY = new URL("../../child/sidecar.mjs", import.meta.url);
/** The tag on the entry's own intake frames, which neither module reads. */
const INTAKE = "heniochos/custody-sidecar@1";
const gone = () => refusal("custody_unavailable", "the custody and broker sidecar is gone");

/** Whether `m` is the intake's answer to frame `id`. */
const isAnswer = (m: unknown, id: string): m is { readonly result: unknown } =>
  (m as { channel?: unknown } | null)?.channel === INTAKE && (m as { id?: unknown }).id === id;

/** Sends one imported value into the child, then settles on its acknowledgement or the child's loss. */
function intake(
  channel: SidecarChannel,
  lost: Promise<void>,
  name: string,
  value: string,
): Promise<{ readonly kind: "stored" } | Refusal> {
  const id = randomUUID();
  const bytes = new TextEncoder().encode(value);
  return new Promise((resolve) => {
    const onMessage = (m: unknown) => {
      if (!isAnswer(m, id)) {
        return;
      }
      channel.off("message", onMessage);
      const stored = (m.result as { kind?: unknown } | null)?.kind === "stored";
      resolve(stored ? { kind: "stored" } : ((m.result as Refusal | null) ?? gone()));
    };
    channel.on("message", onMessage);
    // The loss settles a frame the child never answered; after an answer this resolve is a no-op.
    void lost.then(() => resolve(gone()));
    try {
      channel.send({ channel: INTAKE, id, request: { op: "import", name, value: bytes } }, () =>
        bytes.fill(0),
      );
    } catch {
      bytes.fill(0);
      resolve(gone());
    }
  });
}

/**
 * Starts the custody and broker sidecar and passes it the imported values before the first `bind`.
 * Refuses `custody_unavailable` when the child is gone before it answers, and an imported value's own
 * refusal (`secret_name_invalid`, `secret_value_invalid`), after which the child is stopped.
 */
export async function startCustodySidecar(
  options: CustodySidecarOptions = {},
): Promise<Result<CustodySidecar, Refusal>> {
  const child = fork(ENTRY, [], {
    env: {},
    execArgv: [],
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  const lost = new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
    // A child that never spawned has no exit. Any later error is a send on a closed channel, which
    // each port already fails closed (`custody_unavailable`, `egress_unavailable`), so it is dropped.
    child.on("error", () => {
      if (child.pid === undefined) {
        resolve();
      }
    });
  });
  // A forked child with an IPC channel is both modules' endpoint: `send`, `on`, `off` and `once`.
  const channel = child as unknown as SidecarChannel;
  const stop = async () => {
    if (child.connected) {
      child.disconnect();
    }
    await lost;
  };
  const pid = child.pid;
  if (pid === undefined) {
    await lost;
    return err(gone());
  }
  for (const [name, value] of options.imported ?? []) {
    const r = await intake(channel, lost, name, value);
    if (r.kind === "refused") {
      child.kill("SIGKILL");
      await lost;
      return err(r);
    }
  }
  return ok(Object.freeze({ channel, pid, lost, stop }));
}
