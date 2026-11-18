/**
 * The custody core (SD-122; REQ-ARCH-930, REQ-SEC-429, -432, -433, -434, REQ-PLAT-311, -517; S4 §5):
 * the one dispatcher both placements answer through, run inside the custody child (`serveCustody`)
 * or in the adopter's own process (`custody: 'in-process'`).
 * - **`kek-file`.** The KEK of epoch e is `kek-<e>.key`, 32 bytes, 0600, in the 0700 custody
 *   directory; it is never written anywhere else. `keys.db` is its own SQLite database in the 0700
 *   keystore directory, never the ledger store: a header row with the KEK epoch, provider and profile,
 *   and one row per wrapped key `(id, class, subject, scope_epoch, kek_epoch, wrapped, state, created)`.
 * - **Release.** Only `scope-key` leaves custody, and only as the derived data and MAC keys: to the
 *   scope's content writer for its one current scope, or to a recipient a content-release decision
 *   names. The KEK, scope keys themselves, secrets and masters never leave.
 * - **Report.** The provider per key class, the escrow profile, the KEK epoch, the protected roots and
 *   the ledger-backup verdict, which is `unverified` until a backup set has been checked.
 * Every request is answered with a value or a typed `Refusal`; nothing here logs a key or a secret.
 */
import { chmodSync, closeSync, constants, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, statSync, writeSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type AmbientDeps, type Digest, type Refusal, RefusedError, ambient, digest, refusal } from "@heniochos/contracts";
import type { ContentRelease, ErasureScopeRef, ProtectedRoot } from "@heniochos/contracts/authority";
import { type KeyClass, type KeystoreConfig, KEY_CLASSES, MAX_SECRET_BYTES, PART, checkRoots, isEpoch, isScopeRef, within } from "./config.js";
import { KEY_BYTES, bytesDigest, deriveScopeKeys, newKey, scopeSubject, unwrapKey, wrapKey, zeroize } from "./hierarchy.js";

/** The ledger-backup verdict: `verified` or `violated` only after a backup set was checked, never inferred from a path. */
export type BackupExclusion =
  | { readonly kind: "unverified" }
  | { readonly kind: "verified"; readonly backupSet: Digest; readonly files: number }
  | { readonly kind: "violated"; readonly backupSet: Digest; readonly files: number; readonly included: number };
/** The per-run custody record (REQ-SEC-433, REQ-PLAT-311; S4 §5.8 `keystore.custody`). */
export interface CustodyReport {
  /** `sidecar` (the custody child) or `in-process` (the standalone mode, S4 §5.1). */
  readonly placement: "sidecar" | "in-process";
  readonly providers: Readonly<Record<KeyClass, "kek-file">>;
  readonly escrow: "no-escrow";
  /** The KEK epoch, from the keystore's header row. */
  readonly epoch: number;
  /** The keystore and custody roots; the platform's own backup exclusion is `unobserved` until a platform leg observes it. */
  readonly roots: readonly ProtectedRoot[];
  /** Whether `keys.db` and the KEK are outside the ledger and blob backup set, as last checked. */
  readonly ledgerBackup: BackupExclusion;
}
export type CustodyRequest = { readonly op: string } & Readonly<Record<string, unknown>>;
export interface Custody {
  handle(request: CustodyRequest): unknown;
  close(): void;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS header (one INTEGER PRIMARY KEY CHECK (one = 1), epoch INTEGER NOT NULL, provider TEXT NOT NULL, profile TEXT NOT NULL, created TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS keys (id TEXT PRIMARY KEY, class TEXT NOT NULL CHECK (class IN ('scope-key', 'secret', 'master')), subject TEXT NOT NULL,
  scope_epoch INTEGER NOT NULL, kek_epoch INTEGER NOT NULL, wrapped BLOB NOT NULL, state TEXT NOT NULL CHECK (state = 'active'), created TEXT NOT NULL,
  UNIQUE (class, subject, scope_epoch)) STRICT;`;
const NAME = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const refuse = (code: string, reason: string) => new RefusedError(PART, refusal(code, reason, ["config"]));
const realOr = (path: string): string => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};
const sameScope = (a: object, b: object) => ["deployment", "tenant", "store", "storeEpoch"].every((k) => (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k]);

/** A root directory: created 0700 when absent; refused when it is not a directory or others can reach it. */
function protectedDir(path: string): string {
  if (mkdirSync(path, { recursive: true, mode: 0o700 }) !== undefined) chmodSync(path, 0o700);
  const real = realpathSync(path);
  const st = statSync(real);
  if (!st.isDirectory() || (st.mode & 0o077) !== 0) throw refuse("custody_root_unprotected", "a keystore or custody root is a directory only its owner can reach (0700)");
  return real;
}
function readKek(path: string): Buffer {
  let st;
  try {
    st = lstatSync(path);
  } catch {
    throw refuse("custody_unavailable", "the KEK of the keystore's epoch is not in custody, so nothing can be unwrapped");
  }
  if (!st.isFile() || (st.mode & 0o077) !== 0) throw refuse("custody_root_unprotected", "the KEK file is a regular file only its owner can read (0600)");
  const kek = readFileSync(path);
  if (kek.byteLength === KEY_BYTES) return kek;
  zeroize(kek);
  throw refuse("custody_unavailable", "the KEK file does not hold a 256-bit key");
}
function writeKek(dir: string, path: string, kek: Uint8Array): void {
  let fd: number;
  try {
    fd = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, 0o600);
  } catch {
    throw refuse("custody_state_conflict", "a KEK exists for a keystore with no header; it is never overwritten");
  }
  try {
    writeSync(fd, kek);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  const d = openSync(dir, "r");
  try {
    fsyncSync(d);
  } catch {
    // a platform that cannot fsync a directory keeps the file's own fsync
  } finally {
    closeSync(d);
  }
}

/** Opens custody over `config`'s roots: creates the keystore (KEK epoch 0) on first use, else reads its header epoch's KEK. Throws a typed `RefusedError`. */
export function openCustody(config: KeystoreConfig, deps: AmbientDeps, placement: CustodyReport["placement"]): Custody {
  const { clock, ids } = ambient(deps);
  const dir = protectedDir(config.dir);
  const custodyDir = protectedDir(config.custodyDir);
  checkRoots(dir, custodyDir, (config.workloadRoots ?? []).map(realOr));
  const file = join(dir, "keys.db");
  const db = new DatabaseSync(file, { timeout: 5000 });
  let kek: Buffer | undefined;
  let epoch = 0;
  try {
    db.exec("PRAGMA secure_delete=ON; PRAGMA journal_mode=WAL;");
    chmodSync(file, 0o600);
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(SCHEMA);
      const header = db.prepare("SELECT epoch FROM header WHERE one = 1").get();
      if (header) {
        epoch = Number(header["epoch"]);
        kek = readKek(join(custodyDir, `kek-${epoch}.key`));
      } else {
        kek = newKey();
        writeKek(custodyDir, join(custodyDir, "kek-0.key"), kek);
        db.prepare("INSERT INTO header VALUES (1, 0, 'kek-file', 'no-escrow', ?)").run(new Date(clock.now()).toISOString());
      }
      db.exec("COMMIT");
    } catch (e) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    if (kek) zeroize(kek);
    db.close();
    throw e instanceof RefusedError ? e : refuse("custody_unavailable", "the keystore database could not be opened");
  }
  const KEK: Buffer = kek;

  const q = {
    row: db.prepare("SELECT id, kek_epoch, wrapped FROM keys WHERE class = ? AND subject = ? AND scope_epoch = ?"),
    current: db.prepare("SELECT max(scope_epoch) AS e FROM keys WHERE class = 'scope-key' AND subject = ?"),
    insert: db.prepare("INSERT INTO keys VALUES (?, ?, ?, ?, ?, ?, 'active', ?) ON CONFLICT (class, subject, scope_epoch) DO NOTHING"),
    remove: db.prepare("DELETE FROM keys WHERE class = ? AND subject = ?"),
  };
  const leases = new Map<string, { readonly writer: string | undefined }>();
  const writers = new Map<string, { readonly lease: string; readonly subject: string; readonly epoch: number }>();
  const root = (path: string, purpose: ProtectedRoot["purpose"]): ProtectedRoot => ({ root: path, purpose, backup: { excluded: true, exclusion: { kind: "unobserved" } } }) as ProtectedRoot;
  const roots = Object.freeze([root(dir, "keystore"), root(custodyDir, "custody")]);
  let ledgerBackup: BackupExclusion = Object.freeze({ kind: "unverified" });
  let open = true;

  /** Wraps `key` into a new row; false when another process wrote that class, subject and epoch first. */
  const wrapNew = (cls: KeyClass, subject: string, scopeEpoch: number, key: Uint8Array): boolean => {
    const id = ids.next();
    return Number(q.insert.run(id, cls, subject, scopeEpoch, epoch, wrapKey(KEK, { id, class: cls, subject, epoch }, key), new Date(clock.now()).toISOString()).changes) === 1;
  };
  /** The scope key of `subject` at `scopeEpoch` (the caller zero-fills it), created on a writer's first write, or the refusal why it cannot be had. */
  const scopeKey = (subject: string, scopeEpoch: number, create: boolean): Buffer | Refusal => {
    let row = q.row.get("scope-key", subject, scopeEpoch);
    if (!row) {
      if (!create) return refusal("scope_key_absent", "no key exists for this scope at this epoch");
      const sk = newKey();
      if (wrapNew("scope-key", subject, scopeEpoch, sk)) return sk;
      // Another process sharing keys.db made this scope's first write: its key is the scope's.
      zeroize(sk);
      row = q.row.get("scope-key", subject, scopeEpoch);
      if (!row) return refusal("custody_failed", "the scope key could not be created");
    }
    const sk = unwrapKey(KEK, { id: String(row["id"]), class: "scope-key", subject, epoch: Number(row["kek_epoch"]) }, row["wrapped"] as Uint8Array);
    return sk ?? refusal("key_unwrap_failed", "the wrapped key does not authenticate under this epoch's KEK and its place");
  };

  /** A release to a holder other than the writer: a recipient-bound `plaintext:true` decision on an immutable selection in this scope and epoch. */
  function checkRelease(r: ContentRelease | undefined, recipient: string, scope: ErasureScopeRef, scopeEpoch: number): Refusal | undefined {
    if (r === undefined || r === null) return refusal("release_decision_required", "keys leave custody for a holder other than the scope's content writer only on a recorded content-release decision", ["release"]);
    if (typeof r !== "object" || r.plaintext !== true || typeof r.recipient !== "string" || typeof r.decision !== "object") return refusal("release_invalid", "a release is a recorded plaintext:true decision for one recipient", ["release"]);
    if (r.recipient !== recipient) return refusal("release_recipient_mismatch", "the decision names another recipient", ["release", "recipient"]);
    const items: unknown = r.selection?.items;
    if (r.selection?.kind !== "immutable" || !Array.isArray(items) || items.length === 0) return refusal("release_selection_mutable", "a release covers an immutable selection only", ["release", "selection"]);
    const pinned = digest(items);
    if (!pinned.ok || pinned.value !== r.selection.digest) return refusal("release_selection_unpinned", "the selection's digest does not pin its items", ["release", "selection", "digest"]);
    const inScope = (i: unknown): boolean => {
      const item = i as { readonly origin?: object; readonly erasureScope?: unknown; readonly epoch?: unknown } | null;
      return isScopeRef({ scope: item?.origin, erasureScope: item?.erasureScope }) && sameScope(item?.origin as object, scope.scope) && item?.erasureScope === scope.erasureScope && item?.epoch === scopeEpoch;
    };
    return items.every(inScope) ? undefined : refusal("release_scope_mismatch", "every selected item lies in the requested scope and epoch", ["release", "selection", "items"]);
  }

  function keys(req: CustodyRequest): unknown {
    if (req["class"] !== "scope-key") return refusal("key_class_not_releasable", "only a scope's data and MAC keys leave custody; the KEK, secrets and masters never do", ["class"]);
    const { scope, epoch: scopeEpoch, writer, recipient } = req as { scope?: unknown; epoch?: unknown; writer?: unknown; recipient?: unknown };
    if (!isScopeRef(scope) || !isEpoch(scopeEpoch) || (typeof writer === "string") === (typeof recipient === "string")) return refusal("request_invalid", "a key request names one scope, its epoch, and its writer or its recipient");
    const subject = scopeSubject(scope);
    const current = q.current.get(subject)?.["e"];
    if (typeof writer === "string") {
      const held = writers.get(writer);
      if (held && (held.subject !== subject || held.epoch !== scopeEpoch)) return refusal("scope_not_current", "a content writer holds the keys of its one current scope", ["scope"]);
      if (typeof current === "number" && current !== scopeEpoch) return refusal("scope_epoch_not_current", "keys are released for writing only at the scope's current epoch", ["epoch"]);
    } else {
      const bad = checkRelease(req["release"] as ContentRelease | undefined, recipient as string, scope, scopeEpoch);
      if (bad) return bad;
    }
    const sk = scopeKey(subject, scopeEpoch, typeof writer === "string" && req["create"] === true);
    if (!(sk instanceof Uint8Array)) return sk;
    const { dek, mac } = deriveScopeKeys(sk, subject, scopeEpoch);
    zeroize(sk);
    const lease = ids.next();
    leases.set(lease, { writer: typeof writer === "string" ? writer : undefined });
    if (typeof writer === "string") writers.set(writer, { lease, subject, epoch: scopeEpoch });
    return { kind: "released", lease, scope: { scope: scope.scope, erasureScope: scope.erasureScope }, epoch: scopeEpoch, dek, mac };
  }

  function backupCheck(files: unknown): unknown {
    if (!Array.isArray(files) || files.length > 100_000 || !files.every((f) => typeof f === "string" && f.length > 0)) return refusal("request_invalid", "a backup set lists file paths", ["files"]);
    const guarded = [join(dir, "keys.db"), join(dir, "keys.db-wal"), join(dir, "keys.db-shm"), ...readdirSync(custodyDir).map((f) => join(custodyDir, f))].flatMap((p) => {
      try {
        const st = statSync(p);
        return [{ id: `${st.dev}:${st.ino}`, size: st.size, path: p }];
      } catch {
        return [];
      }
    });
    const digests = new Map<number, Set<Digest>>();
    for (const g of guarded) digests.set(g.size, (digests.get(g.size) ?? new Set()).add(bytesDigest(readFileSync(g.path))));
    const reals: string[] = [];
    let included = 0;
    for (const f of files as string[]) {
      let real: string;
      let st;
      try {
        real = realpathSync(f);
        st = statSync(real);
      } catch {
        return (ledgerBackup = Object.freeze({ kind: "unverified" }));
      }
      reals.push(real);
      const contains = [dir, custodyDir].some((r) => within(r, real) || within(real, r));
      const same = guarded.some((g) => g.id === `${st.dev}:${st.ino}`);
      const copy = st.isFile() && digests.has(st.size) && (digests.get(st.size) as Set<Digest>).has(bytesDigest(readFileSync(real)));
      if (contains || same || copy) included += 1;
    }
    const set = digest(reals.sort());
    if (!set.ok) return set.error;
    return (ledgerBackup = Object.freeze(included ? { kind: "violated", backupSet: set.value, files: reals.length, included } : { kind: "verified", backupSet: set.value, files: reals.length }));
  }

  function secret(req: CustodyRequest): unknown {
    const name = req["name"];
    if (typeof name !== "string" || !NAME.test(name)) return refusal("secret_name_invalid", "a secret name is an opaque identifier", ["name"]);
    if (req.op === "secret.has") return { kind: q.row.get("secret", name, 0) ? "present" : "absent" };
    if (req.op === "secret.remove") return { kind: Number(q.remove.run("secret", name).changes) > 0 ? "removed" : "absent" };
    const value = req["value"];
    if (!(value instanceof Uint8Array) || value.byteLength === 0 || value.byteLength > MAX_SECRET_BYTES) return refusal("secret_value_invalid", `a secret value is 1 to ${MAX_SECRET_BYTES} bytes`, ["value"]);
    try {
      db.exec("BEGIN IMMEDIATE");
      q.remove.run("secret", name);
      wrapNew("secret", name, 0, value);
      db.exec("COMMIT");
    } catch {
      if (db.isTransaction) db.exec("ROLLBACK");
      return refusal("custody_failed", "the secret could not be stored");
    } finally {
      zeroize(value);
    }
    return { kind: "stored" };
  }

  /** A holder's lease ends: its writer may then take another scope. */
  function giveBack(lease: unknown): unknown {
    const held = typeof lease === "string" ? leases.get(lease) : undefined;
    if (held) {
      leases.delete(lease as string);
      if (held.writer !== undefined && writers.get(held.writer)?.lease === lease) writers.delete(held.writer);
    }
    return { kind: "returned" };
  }

  const report = (): CustodyReport => Object.freeze({ placement, providers: Object.freeze(Object.fromEntries(KEY_CLASSES.map((c) => [c, "kek-file"]))) as CustodyReport["providers"], escrow: "no-escrow", epoch, roots, ledgerBackup });

  return {
    handle(req) {
      if (!open) return refusal("custody_unavailable", "custody is closed");
      try {
        switch (req.op) {
          case "keys":
            return keys(req);
          case "return":
            return giveBack(req["lease"]);
          case "secret.put":
          case "secret.has":
          case "secret.remove":
            return secret(req);
          case "custody":
            return report();
          case "backup.check":
            return backupCheck(req["files"]);
          default:
            return refusal("custody_op_unknown", "the custody module answers a closed set of requests", ["op"]);
        }
      } catch {
        return refusal("custody_failed", "the custody request failed");
      }
    },
    close() {
      if (!open) return;
      open = false;
      zeroize(KEK);
      leases.clear();
      writers.clear();
      db.close();
    },
  };
}
