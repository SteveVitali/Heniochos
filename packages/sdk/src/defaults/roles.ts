/**
 * The deployment supervisor's three role ports for the composition (D-T85-3; ADR-279; ADR-297
 * decision 5; ADR-299). T85's `launch` starts them in order, custody, then the store, then the engine,
 * and starts no role while an earlier one is not ready.
 * - **Custody** is T94a's sidecar child with the keystore port over its channel. The port hands the
 *   imported secrets to the child before it answers ready, and is ready only once custody answers its
 *   custody report. Its generation is new on every start, `recover`'s restart included, and is not the
 *   keystore's master generation. A token is minted and verified by the keystore port's `mac` in the
 *   child, over the generation and the data, so a brokered call and a token check reach custody only
 *   through the supervisor's gate, and a token's value is bound to the start that minted it. Every
 *   keystore port of a start, its own and each scope's, reaches the child through the start's one view
 *   of its channel. The view is severed by the child's `exit` or `disconnect`, or by a gate call the
 *   connection rejects, so no port answers from a held key once custody is lost (T94n.1b; ADR-338).
 * - **The store** opens the scope's one SQLite store at the layout's ledger path, under `createLedger`,
 *   which seals captured content through the keystore port of the current custody start.
 * - **The engine** is the in-process engine, scoped to that store. Its four seams are bound when the
 *   role starts, over the started store, the custody start and the supervisor's gate (T94h; ADR-311),
 *   and its drain stops each run the composition drives.
 */
import {
  type AmbientDeps,
  type JsonValue,
  type Refusal,
  RefusedError,
  type Result,
  type StoreScope,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import { ENGINE_REVISION, type Engine, type EngineFrame } from "@heniochos/contracts/engine";
import type {
  CustodyConnection,
  CustodyPort,
  CustodyToken,
  EngineConnection,
  EnginePort,
  EngineStart,
  RoleBinding,
  RoleCheck,
  RoleUnavailable,
  StoreConnection,
  StorePort,
} from "@heniochos/deployment";
import {
  type CustodyChannel,
  type CustodyKeystore,
  KEYSTORE_CHANNEL,
  MAC_PURPOSES,
  type MacPurpose,
  createKeystore,
} from "@heniochos/keystore";
import { type KeystoreProvider, type RunLedger, createLedger } from "@heniochos/ledger";
import {
  SQLITE_SCHEMA_VERSION,
  type SqliteStore,
  localHost,
  openSqliteStore,
} from "@heniochos/ledger/sqlite";
import type { EnginePlane, LiveClient } from "./composed-engine.js";
import { custodyRecorder } from "./custody-recorder.js";
import { type CustodySidecar, startCustodySidecar } from "./sidecar.js";

const PART = "sdk";
const UNAVAILABLE: RoleUnavailable = Object.freeze({ kind: "unavailable" });

/** One custody start: its sidecar child, the keystore port over its channel and its generation. */
export interface CustodyStart {
  readonly sidecar: CustodySidecar;
  readonly keystore: CustodyKeystore;
  readonly generation: number;
  /**
   * The content port of one erasure scope, over the same channel: custody lets a content writer hold one
   * scope's keys (`scope_not_current`), so the ledger seals each scope through its own port (T94h; ADR-311).
   */
  scoped(scope: ErasureScopeRef): CustodyKeystore;
  /** Closes a scope's port once its run has exited; a later read of the scope opens one again. */
  retire(scope: ErasureScopeRef): Promise<void>;
}
/** The scope's started store: its SQLite store and the ledger over it. */
export interface LiveStore {
  readonly scope: StoreScope;
  readonly store: SqliteStore;
  readonly ledger: RunLedger;
}
/** The started in-process engine, the store scope it serves, and its in-process clients (ADR-311). */
export interface LiveEngine {
  readonly scope: StoreScope;
  readonly engine: Engine;
  /** Binds `credential`, or the owner's new auth session, as one in-process client, which the host closes. */
  connect(credential?: unknown): Result<LiveClient, Refusal>;
  /** A subscription's frames, in order, delivered to its in-process client. */
  frames(subscription: string): AsyncIterable<EngineFrame>;
  /** The host's beat: a heartbeat frame to every open subscription. */
  heartbeat(): void;
  /**
   * Settles once this engine's start-up sweep has ended, however it ended, and at once where there is
   * nothing to sweep. It never rejects and reports nothing (ADR-464).
   */
  readonly swept: Promise<void>;
}
/** Where each port keeps its started role, for the composition's fields. */
export interface RoleSlots {
  custody?: CustodyStart;
  store?: LiveStore;
  engine?: LiveEngine;
  /** The started engine's governance module and erase coordinator (T94l; ADR-325). */
  data?: Pick<EnginePlane, "governance" | "erasure">;
}

const isRefused = (r: unknown): r is Refusal =>
  (r as { kind?: unknown } | null)?.kind === "refused";
/** A check that accepts only the binding `kind`, reporting `version`. */
const accepts =
  (kind: string, version: string) =>
  (binding: RoleBinding): Promise<RoleCheck> =>
    Promise.resolve(
      binding.kind === kind
        ? { kind: "ok", version }
        : {
            kind: "issues",
            issues: [
              { code: "binding_unsupported", path: ["kind"], message: `binds ${kind} only` },
            ],
          },
    );

const text = (s: string) => new TextEncoder().encode(s);
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
const unb64 = (s: unknown) =>
  typeof s === "string" ? new Uint8Array(Buffer.from(s, "base64url")) : undefined;
/** A token's value: custody's MAC token and the data it covers, encoded; it holds no key. */
interface TokenBody {
  readonly purpose: MacPurpose;
  readonly subject: string;
  readonly generation: number;
  readonly tag: Uint8Array;
  readonly data: Uint8Array;
}
const encode = (t: TokenBody): string =>
  b64(text(JSON.stringify({ ...t, tag: b64(t.tag), data: b64(t.data) })));
function decode(value: string): TokenBody | undefined {
  try {
    const t = JSON.parse(new TextDecoder().decode(unb64(value))) as Record<string, unknown>;
    const [tag, data] = [unb64(t.tag), unb64(t.data)];
    const purpose = MAC_PURPOSES.find((p) => p === t.purpose);
    return purpose &&
      typeof t.subject === "string" &&
      Number.isSafeInteger(t.generation) &&
      tag &&
      data
      ? { purpose, subject: t.subject, generation: t.generation as number, tag, data }
      : undefined;
  } catch {
    return undefined;
  }
}
/** What a token's MAC covers: the custody start's generation, then the data, so a token is bound to the start that minted it. */
function covered(generation: number, data: Uint8Array): Uint8Array {
  const head = text(`heniochos/custody-token@1:${generation}:`);
  const out = new Uint8Array(head.byteLength + data.byteLength);
  out.set(head);
  out.set(data, head.byteLength);
  return out;
}
/** Custody's loss, thrown so that the gate fails closed and marks custody lost. */
const lost = (r: Refusal): Refusal => {
  if (r.code === "custody_unavailable") {
    throw new RefusedError(PART, r);
  }
  return r;
};

/** A custody start's one view of its sidecar's channel, which every keystore port of the start takes. */
export interface CustodyChannelView extends CustodyChannel {
  /** Severs the view now, for a loss the gate marks; a second sever does nothing. */
  sever(): void;
}
/**
 * The view of `child`'s channel that every keystore port of one custody start takes (T94n.1b; ADR-338).
 * Its `send` and `message` subscriptions are the child's own, and its `disconnect` listeners its own
 * set. It is severed by the first of the child's `exit`, its `disconnect`, or `sever()`: each listener
 * runs once, so every port's transport settles its pending calls `custody_unavailable` and zero-fills
 * every key pair it holds (`keystore`'s `dropAll`). The sidecar's `lost` subscribed to `exit` at the
 * fork, so its resolution comes first and the supervisor's `lose` runs only after every key is
 * zero-filled. After the sever, `send` throws, so a port first called then refuses at once with no
 * frame sent; a listener added then is not attached; and a keystore frame that still arrives has its
 * released key bytes zero-filled, as `keystore`'s `scrub` does for a reply its client stopped awaiting.
 */
export function custodyChannel(
  child: CustodyChannel & { once(event: "exit", listener: () => void): unknown },
): CustodyChannelView {
  const gone = new Set<() => void>();
  let severed = false;
  const late = (m: unknown) => {
    const f = m as { channel?: unknown; result?: { dek?: unknown; mac?: unknown } | null } | null;
    if (f?.channel !== KEYSTORE_CHANNEL) {
      return;
    }
    for (const b of [f.result?.dek, f.result?.mac]) {
      if (b instanceof Uint8Array) {
        b.fill(0);
      }
    }
  };
  const sever = () => {
    if (severed) {
      return;
    }
    severed = true;
    child.off("disconnect", sever);
    child.on("message", late);
    for (const listener of [...gone]) {
      listener();
    }
    gone.clear();
  };
  child.once("exit", sever);
  child.on("disconnect", sever);
  return {
    send(message: unknown, callback?: (error: Error | null) => void) {
      if (severed) {
        throw new RefusedError(PART, refusal("custody_unavailable", "the custody child is lost"));
      }
      return child.send(message, callback);
    },
    on(event: "message" | "disconnect", listener: (message?: unknown) => void) {
      if (severed) {
        return;
      }
      if (event === "disconnect") {
        gone.add(listener);
      } else {
        child.on("message", listener);
      }
    },
    off(event: "message" | "disconnect", listener: (message?: unknown) => void) {
      if (event === "disconnect") {
        gone.delete(listener);
      } else {
        child.off("message", listener);
      }
    },
    sever,
  };
}

/**
 * A gate call the connection rejects is custody's loss to the gate (ADR-279), so the start's view is
 * severed in the rejection's own handler, before the gate's `catch` resumes and marks custody lost.
 */
const severing = <T>(channel: CustodyChannelView, call: Promise<T>): Promise<T> =>
  call.catch((e: unknown) => {
    channel.sever();
    throw e;
  });

/** The connection's brokered call: `mac.mint` of a token, answered with the gate's token form. */
async function mint(c: CustodyStart, request: JsonValue): Promise<JsonValue> {
  const r = (request ?? {}) as {
    op?: unknown;
    purpose?: unknown;
    subject?: unknown;
    data?: unknown;
  };
  const purpose = MAC_PURPOSES.find((p) => p === r.purpose);
  if (
    r.op !== "mac.mint" ||
    !purpose ||
    typeof r.subject !== "string" ||
    typeof r.data !== "string"
  ) {
    return refusal(
      "request_invalid",
      "custody's gate call is a mac.mint of a purpose, subject and data",
      ["request"],
    ) as unknown as JsonValue;
  }
  const data = text(r.data);
  const minted = await c.keystore.mac.mint(purpose, r.subject, covered(c.generation, data));
  if (isRefused(minted)) {
    return lost(minted) as unknown as JsonValue;
  }
  const { tag, generation, subject } = minted.token;
  return {
    kind: "minted",
    token: { generation: c.generation, value: encode({ purpose, subject, generation, tag, data }) },
  };
}
/** The connection's token check, by the keystore port's `mac` in custody. */
async function verify(c: CustodyStart, token: CustodyToken): Promise<boolean> {
  const t = decode(token.value);
  if (!t) {
    return false;
  }
  const { data, ...mac } = t;
  const r = await c.keystore.mac.verify(mac, covered(token.generation, data));
  if (isRefused(r)) {
    lost(r);
    return false;
  }
  return r.kind === "verified";
}

/**
 * The custody port: T94a's sidecar, handed `take()`'s imported values before it answers ready. Every
 * keystore port a start hands out, its own and each scope's, is wrapped by the one custody recorder,
 * which commits each custody fact on the started store before the call answers (T94m.1; ADR-329).
 */
export function custodyPort(
  slots: RoleSlots,
  take: () => ReadonlyMap<string, string>,
  deps: AmbientDeps,
): CustodyPort {
  let generations = 0;
  const recorder = custodyRecorder(() => slots.store);
  return {
    check: accepts("kek-file", "keystore/kek-file"),
    async start(_binding, roots): Promise<CustodyConnection | RoleUnavailable> {
      const started = await startCustodySidecar({ imported: take() });
      if (!started.ok) {
        return UNAVAILABLE;
      }
      const sidecar = started.value;
      // Every keystore port of this start reaches the child through its one view (ADR-338).
      const channel = custodyChannel(sidecar.channel);
      let keystore: CustodyKeystore;
      try {
        keystore = createKeystore(
          { dir: roots.keys, custodyDir: roots.custodyRoot, custody: "sidecar" },
          { ...deps, channel },
        );
      } catch {
        await sidecar.stop();
        return UNAVAILABLE;
      }
      // Ready only once custody answers: it opens custody's root in the child, and attaches the port.
      // A refusal or a failed call leaves the child stopped here, never running unready.
      const report = await keystore.custody().catch(() => null);
      if (report === null || isRefused(report)) {
        await keystore.close();
        await sidecar.stop();
        return UNAVAILABLE;
      }
      generations += 1;
      const ports = new Map<string, CustodyKeystore>();
      const keyOf = ({ scope: s, erasureScope }: ErasureScopeRef) =>
        JSON.stringify([s.deployment, s.tenant, s.store, s.storeEpoch, erasureScope]);
      const c: CustodyStart = {
        sidecar,
        keystore: recorder.wrap(keystore),
        generation: generations,
        scoped(scope) {
          const key = keyOf(scope);
          let port = ports.get(key);
          if (!port) {
            port = recorder.wrap(
              createKeystore(
                { dir: roots.keys, custodyDir: roots.custodyRoot, custody: "sidecar" },
                { ...deps, channel },
              ),
            );
            ports.set(key, port);
          }
          return port;
        },
        async retire(scope) {
          const key = keyOf(scope);
          const port = ports.get(key);
          ports.delete(key);
          await port?.close();
        },
      };
      slots.custody = c;
      return {
        kind: "ready",
        generation: c.generation,
        onLost: (listener) => void sidecar.lost.then(listener),
        stop: async () => {
          if (slots.custody === c) {
            delete slots.custody;
          }
          for (const port of ports.values()) {
            await port.close();
          }
          ports.clear();
          await keystore.close();
          await sidecar.stop();
        },
        call: (request) => severing(channel, mint(c, request)),
        verify: (token) => severing(channel, verify(c, token)),
      };
    },
  };
}

/** The store port: the scope's one SQLite store at the layout's ledger path, and its ledger. */
export function storePort(
  slots: RoleSlots,
  scope: StoreScope,
  keystore: KeystoreProvider,
  deps: AmbientDeps,
): StorePort {
  return {
    check: accepts("sqlite", `ledger/sqlite@${SQLITE_SCHEMA_VERSION}`),
    start(_binding, roots): Promise<StoreConnection | RoleUnavailable> {
      let store: SqliteStore | undefined;
      try {
        store = openSqliteStore({ scope, path: roots.ledger }, deps);
        const ledger = createLedger({}, { ...deps, store, keystore, host: localHost() });
        const s: LiveStore = { scope, store, ledger };
        slots.store = s;
        return Promise.resolve({
          kind: "ready",
          storeId: scope.store,
          onLost: () => undefined,
          stop: () => {
            if (slots.store === s) {
              delete slots.store;
            }
            s.store.close();
            return Promise.resolve();
          },
        });
      } catch {
        store?.close();
        return Promise.resolve(UNAVAILABLE);
      }
    },
  };
}

/** The engine port: the in-process engine whose seams `plane` binds at the role's start, scoped to the started store. */
export function enginePort(
  slots: RoleSlots,
  scope: StoreScope,
  plane: (start: EngineStart) => Promise<Result<EnginePlane, Refusal>>,
): EnginePort {
  return {
    check: accepts("embedded", `kernel/embedded@${ENGINE_REVISION}`),
    // T85's `launch` starts the engine only once the store is ready, so the store serves `scope`.
    async start(_binding, input): Promise<EngineConnection | RoleUnavailable> {
      let built: Result<EnginePlane, Refusal>;
      try {
        built = await plane(input);
      } catch {
        return UNAVAILABLE;
      }
      if (!built.ok) {
        return UNAVAILABLE;
      }
      const p = built.value;
      const e: LiveEngine = {
        scope,
        engine: p.engine,
        connect: (credential) => p.connect(credential),
        frames: (subscription) => p.frames(subscription),
        heartbeat: () => p.heartbeat(),
        swept: p.swept,
      };
      slots.engine = e;
      const data = { governance: p.governance, erasure: p.erasure };
      slots.data = data;
      return {
        kind: "ready",
        // An in-process engine is lost only with the orchestrator itself.
        onLost: () => undefined,
        stop: () => {
          if (slots.engine === e) {
            delete slots.engine;
          }
          if (slots.data === data) {
            delete slots.data;
          }
          return Promise.resolve();
        },
        // Each driven run is stopped with the host-shutdown driver stop, and reported by the deadline.
        drain: (deadline) => p.drain(deadline),
      };
    },
  };
}
