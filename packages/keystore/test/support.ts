// Shared test support for T32 and T50 (public entry points and Node built-ins only, so the kit can take
// it as it is). Every keystore a test opens lives under a fresh directory of the OS temp directory,
// which the test removes; no key byte is ever printed, only compared.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ContentRef, type StoreScope, digest } from "@heniochos/contracts";
import type { ContentRelease, ErasureScopeRef, ScopeFreeze } from "@heniochos/contracts/authority";
import { DatabaseSync } from "node:sqlite";

/** Fictitious store scope of every fixture. */
export const STORE = {
  deployment: "dep-t32",
  tenant: "ten-t32",
  store: "store-t32",
  storeEpoch: 0,
} as StoreScope;
export const scopeOf = (erasureScope: string, scope: StoreScope = STORE): ErasureScopeRef =>
  ({ scope, erasureScope }) as ErasureScopeRef;
export interface Roots {
  readonly root: string;
  readonly dir: string;
  readonly custodyDir: string;
  remove(): void;
}
/** A fresh temporary root with the keystore and custody directories' paths (the keystore creates them). */
export function tempRoots(label: string): Roots {
  const root = mkdtempSync(join(tmpdir(), `heniochos-t32-${label}-`));
  return {
    root,
    dir: join(root, "keys"),
    custodyDir: join(root, "custody"),
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}
/** Every regular file under `path`, or `path` itself when it is one. */
export function filesUnder(path: string): string[] {
  const st = statSync(path);
  if (!st.isDirectory()) {
    return [path];
  }
  return readdirSync(path, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? filesUnder(join(path, d.name)) : d.isFile() ? [join(path, d.name)] : [],
  );
}
/** The written forms of a byte string: raw, hex in both cases, base64 and base64url. */
export const forms = (bytes: Uint8Array): Buffer[] => {
  const b = Buffer.from(bytes);
  const hex = b.toString("hex");
  return [
    b,
    Buffer.from(hex),
    Buffer.from(hex.toUpperCase()),
    Buffer.from(b.toString("base64")),
    Buffer.from(b.toString("base64url")),
  ];
};
/** Whether `body` holds any written form of `needle`. */
export const holds = (body: Uint8Array, needle: Uint8Array): boolean =>
  forms(needle).some((f) => Buffer.from(body).includes(f));
/** The files among `paths` that hold any form of any needle. */
export const holders = (paths: readonly string[], needles: readonly Uint8Array[]): string[] =>
  paths.filter((p) => needles.some((n) => holds(readFileSync(p), n)));
/** Every byte array reachable from a value (a frame, a result). */
export function byteArrays(v: unknown, out: Uint8Array[] = []): Uint8Array[] {
  if (v instanceof Uint8Array) {
    out.push(v);
  } else if (typeof v === "object" && v !== null) {
    for (const x of Object.values(v)) {
      byteArrays(x, out);
    }
  }
  return out;
}
/** A recorded content-release decision for `recipient` over `items`, its selection pinned by their digest (synthetic values). */
export function releaseFor(
  recipient: string,
  items: readonly ContentRef[],
  change: Record<string, unknown> = {},
): ContentRelease {
  const pinned = digest(items);
  const decision = {
    stream: { kind: "run", ref: { scope: STORE, run: "run-t32" } },
    seq: 1,
    hash: `sha256:${"a".repeat(64)}`,
  };
  return {
    plaintext: true,
    recipient,
    selection: {
      kind: "immutable",
      items,
      digest: pinned.ok ? pinned.value : `sha256:${"0".repeat(64)}`,
    },
    purpose: "export",
    principal: "principal-t32",
    decision,
    retainUntil: "2026-12-01T00:00:00Z",
    byteCap: 4096,
    ...change,
  } as unknown as ContentRelease;
}
export const text = (s: string): Uint8Array => new TextEncoder().encode(s);
/** One chunk at a time, the way stdin delivers bytes. */
export async function* stream(...chunks: readonly Uint8Array[]): AsyncIterable<Uint8Array> {
  for (const c of chunks) {
    yield c;
  }
}
/** A synthetic freeze record of `scope` at `epoch`, with no holder, copy or reservation inventoried. */
export const freezeOf = (
  scope: ErasureScopeRef,
  epoch = 0,
  holders: readonly string[] = [],
): ScopeFreeze =>
  ({
    scope: scope.scope,
    erasureScope: scope.erasureScope,
    epoch,
    freeze: {
      stream: { kind: "run", ref: { scope: STORE, run: "run-t50" } },
      seq: 2,
      hash: `sha256:${"b".repeat(64)}`,
    },
    holders,
    registeredCopies: [],
    inFlightReservations: [],
  }) as unknown as ScopeFreeze;
/** keys.db and its WAL and shared-memory files under `dir`, those that exist. */
export const dbFiles = (dir: string): string[] =>
  ["keys.db", "keys.db-wal", "keys.db-shm"].map((f) => join(dir, f)).filter((f) => existsSync(f));
/** Rows of keys.db read through a read-only connection of its own. */
export function rowsOf(
  file: string,
  sql: string,
  ...args: (string | number)[]
): Record<string, unknown>[] {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(sql).all(...args);
  } finally {
    db.close();
  }
}
/** The wrapped bytes of `erasureScope`'s scope keys, and of the masters, in keys.db under `dir`. */
export const wrappedOf = (dir: string, erasureScope: string): Uint8Array[] =>
  rowsOf(
    join(dir, "keys.db"),
    "SELECT wrapped FROM keys WHERE class = 'scope-key' AND instr(subject, ?) > 0",
    `"${erasureScope}"`,
  ).map((r) => r.wrapped as Uint8Array);
export const mastersOf = (file: string): Uint8Array[] =>
  rowsOf(file, "SELECT wrapped FROM keys WHERE class = 'master'").map(
    (r) => r.wrapped as Uint8Array,
  );
