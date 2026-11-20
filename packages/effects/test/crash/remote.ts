// The memory store under a real SIGKILL (SD-077). A memory store dies with its process, so the matrix
// keeps it in the harness's process and lends it to each crash child over the child's IPC channel
// (`serialization: "advanced"`, so blobs cross as bytes): the child's ledger runs over `remoteStore`,
// every call is the memory store's own, and a SIGKILL ends the child, never the store. A request
// the store received before the kill is applied whole, as a commit that reached a store is. The two
// sync members are local: the descriptor comes with the child's input, and the clock is the host's,
// which is the memory store's default.
import type { ChildProcess } from "node:child_process";
import type { EventEnvelope, StoreScope } from "@heniochos/contracts";
import type { StoreAdapter } from "@heniochos/ledger";

type Op = Exclude<keyof StoreAdapter, "scope" | "describe" | "now" | "versions">;
interface Call {
  readonly id: number;
  readonly op: Op;
  readonly args: readonly unknown[];
}
interface Reply {
  readonly id: number;
  readonly ok: boolean;
  readonly value?: unknown;
}
export type StoreDescriptorOf = ReturnType<StoreAdapter["describe"]>;

/** Serves `store` to `child`'s `remoteStore` until the child exits. */
export function serveStore(child: ChildProcess, store: StoreAdapter): void {
  const invoke = async (c: Call): Promise<unknown> => {
    if (c.op === "read") {
      const out: unknown[] = [];
      for await (const e of store.read(...(c.args as Parameters<StoreAdapter["read"]>))) {
        out.push(e);
      }
      return out;
    }
    return (store[c.op] as (...args: unknown[]) => Promise<unknown>).apply(store, [...c.args]);
  };
  child.on("message", (m: Call) => {
    const answer = (r: Reply) => {
      if (child.connected) {
        child.send(r);
      }
    };
    invoke(m).then(
      (value) => answer({ id: m.id, ok: true, value }),
      (e: unknown) => answer({ id: m.id, ok: false, value: String(e) }),
    );
  });
}

/** In a crash child: the harness's memory store, over this process's IPC channel. */
export function remoteStore(scope: StoreScope, descriptor: StoreDescriptorOf): StoreAdapter {
  let next = 0;
  const waiting = new Map<number, (r: Reply) => void>();
  process.on("message", (r: Reply) => waiting.get(r.id)?.(r));
  const call = <T>(op: Op, ...args: readonly unknown[]): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      next += 1;
      const id = next;
      waiting.set(id, (r) => {
        waiting.delete(id);
        if (r.ok) {
          resolve(r.value as T);
        } else {
          reject(new Error(String(r.value)));
        }
      });
      process.send?.({ id, op, args } satisfies Call);
    });
  return {
    scope,
    describe: () => descriptor,
    now: () => Date.now(),
    state: (stream) => call("state", stream),
    async *read(stream, range) {
      // Only the range crosses: a caller's options (a signal, its own hooks) stay in this process.
      const r = range && {
        ...(range.after === undefined ? {} : { after: range.after }),
        ...(range.until === undefined ? {} : { until: range.until }),
      };
      yield* await call<readonly EventEnvelope[]>("read", stream, r);
    },
    streams: () => call("streams"),
    intent: (stream, key) => call("intent", stream, key),
    blob: (digest) => call("blob", digest),
    commit: (request) => call("commit", request),
    raiseFence: (stream, expected) => call("raiseFence", stream, expected),
    keep: (stream, request) => call("keep", stream, request),
    leases: () => call("leases"),
    maintenance: () => call("maintenance"),
  };
}
