/**
 * The custody module over IPC (SD-122; REQ-ARCH-930, REQ-SEC-434; S4 §3.1, §5.1): `serveCustody` runs
 * inside the one custody and broker child process and answers the keystore's frames on its IPC
 * channel; the client side sends them. Frames carry the `heniochos/keystore@1` tag, so the broker
 * module can share the channel and each module ignores the other's. The channel uses Node's
 * `advanced` serialization, so key bytes travel as byte arrays; the custody side zero-fills its copy
 * of every released key once the frame is written, and a client zero-fills a reply that arrives after
 * it stopped waiting. The child is launched under the spawn-environment contract by its host; its
 * configuration and every secret arrive as frames, never as argv or environment.
 */
import {
  type AmbientDeps,
  type Refusal,
  RefusedError,
  canonicalize,
  refusal,
} from "@heniochos/contracts";
import { type KeystoreConfig, admitConfig } from "./config.js";
import { type Custody, type CustodyRequest, openCustody } from "./custody.js";
import { zeroize } from "./hierarchy.js";

/** The tag on every keystore frame. */
export const KEYSTORE_CHANNEL = "heniochos/keystore@1";
/** An IPC endpoint: a forked `ChildProcess` on the orchestrator's side, or the child's own `process`, both with `serialization: 'advanced'`. */
export interface CustodyChannel {
  send(message: unknown, callback?: (error: Error | null) => void): unknown;
  on(event: "message", listener: (message: unknown) => void): unknown;
  on(event: "disconnect", listener: () => void): unknown;
  off(event: "message", listener: (message: unknown) => void): unknown;
  off(event: "disconnect", listener: () => void): unknown;
}
/** A running custody module: `closed` settles when its channel disconnects or `close` is called; custody's KEK is zero-filled then. */
export interface CustodyServer {
  readonly closed: Promise<void>;
  close(): void;
}
interface Frame {
  readonly channel: typeof KEYSTORE_CHANNEL;
  readonly id: string;
  readonly request?: CustodyRequest;
  readonly result?: unknown;
}
const isFrame = (m: unknown): m is Frame =>
  typeof m === "object" &&
  m !== null &&
  (m as Frame).channel === KEYSTORE_CHANNEL &&
  typeof (m as Frame).id === "string";
export const isRefusal = (v: unknown): v is Refusal =>
  typeof v === "object" && v !== null && (v as Refusal).kind === "refused";
/** Zero-fills the released key bytes a result carries. */
export const scrub = (result: unknown): void => {
  const r = result as { dek?: unknown; mac?: unknown } | null;
  for (const b of [r?.dek, r?.mac]) {
    if (b instanceof Uint8Array) {
      zeroize(b);
    }
  }
};
const refusalOf = (e: unknown): Refusal =>
  e instanceof RefusedError
    ? e.refusal
    : refusal("custody_unavailable", "custody could not be opened");
const sameRoots = (a: KeystoreConfig, b: KeystoreConfig) => {
  const key = (c: KeystoreConfig) =>
    canonicalize({
      dir: c.dir,
      custodyDir: c.custodyDir,
      provider: c.provider,
      backup: c.backup,
      workloadRoots: c.workloadRoots ?? [],
    });
  const [x, y] = [key(a), key(b)];
  return x.ok && y.ok && x.value === y.value;
};

/** Each custody server this process serves, with its open custody once the first frame opened it: for custody's in-process read only. */
const SERVED = new WeakMap<CustodyServer, () => Custody | undefined>();
/** The custody `server` serves in this process, or `null` when no frame has opened it yet; `undefined` for a server this process does not serve. */
export const servedCustody = (server: CustodyServer): Custody | null | undefined => {
  const open = SERVED.get(server);
  return open ? (open() ?? null) : undefined;
};

/** Serves the custody module on `channel`: its first frame opens custody with the client's configuration, and every later frame is answered by it. */
export function serveCustody(channel: CustodyChannel, deps: AmbientDeps = {}): CustodyServer {
  let custody: { readonly config: KeystoreConfig; readonly core: Custody } | undefined;
  let done!: () => void;
  const closed = new Promise<void>((resolve) => (done = resolve));
  const answer = (req: CustodyRequest): unknown => {
    if (req.op !== "open") {
      return custody
        ? custody.core.handle(req)
        : refusal("custody_unavailable", "custody is not open");
    }
    try {
      const config = admitConfig(req.config as KeystoreConfig);
      if (custody) {
        return sameRoots(custody.config, config)
          ? { kind: "opened" }
          : refusal("custody_config_conflict", "this custody module is open over other roots");
      }
      custody = { config, core: openCustody(config, deps, "sidecar") };
      return { kind: "opened" };
    } catch (e) {
      return refusalOf(e);
    }
  };
  const onMessage = (m: unknown) => {
    if (!isFrame(m) || m.request === undefined) {
      return;
    }
    const result = answer(m.request);
    try {
      channel.send({ channel: KEYSTORE_CHANNEL, id: m.id, result }, () => scrub(result));
    } catch {
      scrub(result);
    }
  };
  const close = () => {
    channel.off("message", onMessage);
    channel.off("disconnect", close);
    custody?.core.close();
    done();
  };
  channel.on("message", onMessage);
  channel.on("disconnect", close);
  const server = { closed, close };
  SERVED.set(server, () => custody?.core);
  return server;
}

/** The client side of one keystore: how it reaches custody. */
export interface Transport {
  call(request: CustodyRequest): Promise<unknown>;
  close(): void;
}

/** Custody in this process (the standalone mode): opened on the first call, retried on the next after a failure. */
export function localTransport(config: KeystoreConfig, deps: AmbientDeps): Transport {
  let core: Custody | undefined;
  return {
    async call(req) {
      try {
        core ??= openCustody(config, deps, "in-process");
      } catch (e) {
        return refusalOf(e);
      }
      return core.handle(req);
    },
    close: () => core?.close(),
  };
}

/** Custody in the child at the other end of `channel`: opened by the first call's frame, bounded by `timeoutMs`, and failed closed when the channel goes (`onGone`). */
export function channelTransport(
  channel: CustodyChannel,
  config: KeystoreConfig,
  timeoutMs: number,
  nextId: () => string,
  onGone: () => void,
): Transport {
  const pending = new Map<string, (result: unknown) => void>();
  const abandoned = new Set<string>();
  let state: "idle" | "attached" | "gone" = "idle";
  let opened: Promise<unknown> | undefined;
  const onMessage = (m: unknown) => {
    if (!isFrame(m) || !Object.hasOwn(m, "result")) {
      return;
    }
    const settle = pending.get(m.id);
    if (settle) {
      settle(m.result);
    } else if (abandoned.delete(m.id)) {
      scrub(m.result);
    }
  };
  const gone = () => {
    state = "gone";
    channel.off("message", onMessage);
    channel.off("disconnect", gone);
    for (const settle of [...pending.values()]) {
      settle(refusal("custody_unavailable", "the custody child is gone"));
    }
    onGone();
  };
  const send = (request: CustodyRequest): Promise<unknown> => {
    if (state === "gone") {
      return Promise.resolve(refusal("custody_unavailable", "the custody child is gone"));
    }
    if (state === "idle") {
      channel.on("message", onMessage);
      channel.on("disconnect", gone);
      state = "attached";
    }
    const id = nextId();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        abandoned.add(id);
        settle(refusal("custody_unavailable", "the custody child did not answer in time"));
      }, timeoutMs);
      const settle = (result: unknown) => {
        clearTimeout(timer);
        pending.delete(id);
        resolve(result);
      };
      pending.set(id, settle);
      try {
        channel.send({ channel: KEYSTORE_CHANNEL, id, request });
      } catch {
        settle(refusal("custody_unavailable", "the custody channel is closed"));
      }
    });
  };
  return {
    async call(req) {
      opened ??= send({ op: "open", config }).then((r) => {
        if (isRefusal(r)) {
          opened = undefined;
        }
        return r;
      });
      const r = await opened;
      return isRefusal(r) ? r : send(req);
    },
    close() {
      if (state !== "gone") {
        gone();
      }
    },
  };
}
