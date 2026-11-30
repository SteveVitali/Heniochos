/**
 * The deployment supervisor's three role ports for the composition (D-T85-3; ADR-279; ADR-297
 * decision 5; ADR-299). T85's `launch` starts them in order, custody, then the store, then the engine,
 * and starts no role while an earlier one is not ready.
 * - **Custody** is T94a's sidecar child with the keystore port over its channel. The port hands the
 *   imported secrets to the child before it answers ready, and is ready only once custody answers its
 *   custody report. Its generation is new on every start, `recover`'s restart included, and is not the
 *   keystore's master generation. A token is minted and verified by the keystore port's `mac` in the
 *   child, over the generation and the data, so a brokered call and a token check reach custody only
 *   through the supervisor's gate, and a token's value is bound to the start that minted it.
 * - **The store** opens the scope's one SQLite store at the layout's ledger path, under `createLedger`,
 *   which seals captured content through the keystore port of the current custody start.
 * - **The engine** is the in-process engine, scoped to that store, over the engine seams the caller
 *   gives until T94h binds them.
 */
import {
  type AmbientDeps,
  type JsonValue,
  type Refusal,
  RefusedError,
  type StoreScope,
  refusal,
} from "@heniochos/contracts";
import { ENGINE_REVISION, type Engine } from "@heniochos/contracts/engine";
import type {
  CustodyConnection,
  CustodyPort,
  CustodyToken,
  EngineConnection,
  EnginePort,
  RoleBinding,
  RoleCheck,
  RoleUnavailable,
  StoreConnection,
  StorePort,
} from "@heniochos/deployment";
import { type EngineDeps, createEngine } from "@heniochos/kernel";
import {
  type CustodyKeystore,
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
import { type CustodySidecar, startCustodySidecar } from "./sidecar.js";

const PART = "sdk";
const UNAVAILABLE: RoleUnavailable = Object.freeze({ kind: "unavailable" });

/** One custody start: its sidecar child, the keystore port over its channel and its generation. */
export interface CustodyStart {
  readonly sidecar: CustodySidecar;
  readonly keystore: CustodyKeystore;
  readonly generation: number;
}
/** The scope's started store: its SQLite store and the ledger over it. */
export interface LiveStore {
  readonly scope: StoreScope;
  readonly store: SqliteStore;
  readonly ledger: RunLedger;
}
/** The started in-process engine and the store scope it serves. */
export interface LiveEngine {
  readonly scope: StoreScope;
  readonly engine: Engine;
}
/** Where each port keeps its started role, for the composition's fields. */
export interface RoleSlots {
  custody?: CustodyStart;
  store?: LiveStore;
  engine?: LiveEngine;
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

/** The custody port: T94a's sidecar, handed `take()`'s imported values before it answers ready. */
export function custodyPort(
  slots: RoleSlots,
  take: () => ReadonlyMap<string, string>,
  deps: AmbientDeps,
): CustodyPort {
  let generations = 0;
  return {
    check: accepts("kek-file", "keystore/kek-file"),
    async start(_binding, roots): Promise<CustodyConnection | RoleUnavailable> {
      const started = await startCustodySidecar({ imported: take() });
      if (!started.ok) {
        return UNAVAILABLE;
      }
      const sidecar = started.value;
      let keystore: CustodyKeystore;
      try {
        keystore = createKeystore(
          { dir: roots.keys, custodyDir: roots.custodyRoot, custody: "sidecar" },
          { ...deps, channel: sidecar.channel },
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
      const c: CustodyStart = { sidecar, keystore, generation: generations };
      slots.custody = c;
      return {
        kind: "ready",
        generation: c.generation,
        onLost: (listener) => void sidecar.lost.then(listener),
        stop: async () => {
          if (slots.custody === c) {
            delete slots.custody;
          }
          await keystore.close();
          await sidecar.stop();
        },
        call: (request) => mint(c, request),
        verify: (token) => verify(c, token),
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

/** The engine port: the in-process engine over `seams`, scoped to the started store. */
export function enginePort(slots: RoleSlots, scope: StoreScope, seams: EngineDeps): EnginePort {
  return {
    check: accepts("embedded", `kernel/embedded@${ENGINE_REVISION}`),
    // T85's `launch` starts the engine only once the store is ready, so the store serves `scope`.
    start(): Promise<EngineConnection | RoleUnavailable> {
      let engine: Engine;
      try {
        engine = createEngine({ store: scope }, seams);
      } catch {
        return Promise.resolve(UNAVAILABLE);
      }
      const e: LiveEngine = { scope, engine };
      slots.engine = e;
      return Promise.resolve({
        kind: "ready",
        // An in-process engine is lost only with the orchestrator itself.
        onLost: () => undefined,
        stop: () => {
          if (slots.engine === e) {
            delete slots.engine;
          }
          return Promise.resolve();
        },
        // Runs are admitted through `launch` (T94h); none is left to drain before that binding.
        drain: () => Promise.resolve({ completed: true, suspended: 0 }),
      });
    },
  };
}
