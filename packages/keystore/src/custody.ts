/**
 * The custody core (SD-122, SD-123; REQ-ARCH-930, REQ-SEC-429 to -435, REQ-PLAT-311, -312, -513, -517,
 * -530; S4 §5): the one dispatcher both placements answer through, run inside the custody child
 * (`serveCustody`) or in the adopter's own process (`custody: 'in-process'`).
 * - **`kek-file`.** The KEK of epoch e is `kek-<e>.key`, 32 bytes, 0600, in the 0700 custody
 *   directory; it is never written anywhere else. `keys.db` is its own SQLite database in the 0700
 *   keystore directory, never the ledger store, opened with `secure_delete=ON` and WAL and read back,
 *   with no table but its own (so no FTS shadow table): a header row with the KEK epoch, one row per
 *   wrapped key `(id, class, subject, scope_epoch, kek_epoch, wrapped, state, created)`, and one
 *   destruction receipt per destroyed scope epoch.
 * - **Release.** Only `scope-key` leaves custody, and only as the derived data and MAC keys: to the
 *   scope's content writer for its one current scope, or to a recipient a content-release decision
 *   names. The KEK, scope keys themselves, secrets and masters never leave.
 * - **Destroy and the ratchet (ADR-189).** A destroy deletes the scope key's row under secure delete,
 *   records its receipt in the same transaction, checkpoints with truncation and ratchets the KEK: the
 *   next KEK is written as `kek-<e+1>.pending` inside the write lock, every live row and the header move
 *   to e+1 in one transaction, the pending KEK is promoted, and the old one is overwritten, unlinked and
 *   zero-filled. Opening resolves an interrupted ratchet by the header epoch.
 * - **Masters (ADR-190).** One `grant-token` and one `server-session` master, wrapped under the KEK like
 *   any live row and never released; mint and verify derive the per-run or per-generation key here.
 * - **Report.** The provider per key class, the escrow profile, the KEK epoch, the protected roots and
 *   the ledger-backup verdict, which is `unverified` until a backup set has been checked.
 * Every request is answered with a value or a typed `Refusal`; nothing here logs a key or a secret.
 */
import {
  chmodSync,
  closeSync,
  constants,
  copyFileSync,
  existsSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { timingSafeEqual } from "node:crypto";
import {
  type AmbientDeps,
  type Digest,
  type RecordRef,
  HeniochosError,
  type Refusal,
  RefusedError,
  ambient,
  digest,
  refusal,
} from "@heniochos/contracts";
import type {
  ContentRelease,
  ErasureScopeRef,
  ProtectedRoot,
} from "@heniochos/contracts/authority";
import {
  type KeyClass,
  type KeystoreConfig,
  KEY_CLASSES,
  MAC_PURPOSES,
  type MacPurpose,
  MAX_MAC_BYTES,
  MAX_SECRET_BYTES,
  PART,
  checkRoots,
  isEpoch,
  isScopeRef,
  within,
} from "./config.js";
import {
  KEY_BYTES,
  bytesDigest,
  deriveScopeKeys,
  macTag,
  newKey,
  scopeSubject,
  unwrapKey,
  wrapKey,
  zeroize,
} from "./hierarchy.js";

/** The ledger-backup verdict: `verified` or `violated` only after a backup set was checked, never inferred from a path. */
export type BackupExclusion =
  | { readonly kind: "unverified" }
  | { readonly kind: "verified"; readonly backupSet: Digest; readonly files: number }
  | {
      readonly kind: "violated";
      readonly backupSet: Digest;
      readonly files: number;
      readonly included: number;
    };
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
/** A destruction's completion (REQ-PLAT-530), as its receipt reads now: `complete` needs an observed platform exclusion, which custody never claims. */
export const RECEIPT_STATUSES = [
  "blocked",
  "applied",
  "escrow-pending",
  "boundary-qualified",
] as const;
export type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];
/** What still withholds `complete` for one destruction. */
export type ErasureResidual =
  | "ratchet-pending"
  | "ledger-backup-unverified"
  | "ledger-backup-violated"
  | "platform-exclusion-unobserved"
  | "wal-not-truncated";
/** One ratchet's evidence: the KEK epochs and the live rows it re-wrapped. */
export interface RatchetEvidence {
  readonly from: number;
  readonly to: number;
  readonly liveKeys: number;
}
/**
 * The custody destruction receipt of one scope epoch (SD-123): fixed at the first call that names the
 * scope epoch, so a repeat returns it again. `digest` covers its destruction facts, never the status,
 * which moves as the ratchet and the backup checks complete.
 */
export interface DestructionReceipt {
  readonly kind: "receipt";
  readonly id: string;
  readonly scope: ErasureScopeRef;
  readonly epoch: number;
  /** The freeze record the first call named. */
  readonly freeze: RecordRef;
  readonly status: ReceiptStatus;
  /** The live holders of the scope's keys that blocked it (0 once applied). */
  readonly holders: number;
  /** The destroyed wrapped key's row, absent when the scope epoch never had a key or the destruction is blocked. */
  readonly key?: string;
  /** The KEK epoch current at the destruction. */
  readonly kekEpoch?: number;
  readonly ratchet?: RatchetEvidence;
  readonly residuals: readonly ErasureResidual[];
  readonly digest: Digest;
}
export type CustodyRequest = { readonly op: string } & Readonly<Record<string, unknown>>;
export interface Custody {
  handle(request: CustodyRequest): unknown;
  /** A stored secret's value, for the broker in this same process only (SD-182; S4 §3.1); no request reaches it, so no frame answers with a value. */
  read(name: string): Buffer | Refusal;
  close(): void;
}
/** The crash points of a destroy and a ratchet (S4 §5.3), for the package's crash tests: a hook that throws there stands in for the process dying. */
export const CUSTODY_STEPS = [
  "destroy.committed",
  "ratchet.pending",
  "ratchet.rewrapped",
  "ratchet.committed",
  "ratchet.promoted",
  "ratchet.retired",
] as const;
export type CustodyStep = (typeof CUSTODY_STEPS)[number];
export interface CustodyHooks {
  step?(at: CustodyStep, retired?: Uint8Array): void;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS header (one INTEGER PRIMARY KEY CHECK (one = 1), epoch INTEGER NOT NULL, provider TEXT NOT NULL, profile TEXT NOT NULL, created TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS keys (id TEXT PRIMARY KEY, class TEXT NOT NULL CHECK (class IN ('scope-key', 'secret', 'master')), subject TEXT NOT NULL,
  scope_epoch INTEGER NOT NULL, kek_epoch INTEGER NOT NULL, wrapped BLOB NOT NULL, state TEXT NOT NULL CHECK (state = 'active'), created TEXT NOT NULL,
  UNIQUE (class, subject, scope_epoch)) STRICT;
CREATE TABLE IF NOT EXISTS receipts (subject TEXT NOT NULL, scope_epoch INTEGER NOT NULL, id TEXT NOT NULL UNIQUE, freeze TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('blocked', 'applied', 'ratcheted')), holders INTEGER NOT NULL, key TEXT, kek_epoch INTEGER NOT NULL,
  ratchet_from INTEGER, ratchet_to INTEGER, live_keys INTEGER, wal TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY (subject, scope_epoch)) STRICT;`;
const TABLES = new Set(["header", "keys", "receipts"]);
const NAME = /^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$/u;
const KEK_FILE = /^kek-(\d+)\.(?:key|pending)$/u;
const refuse = (code: string, reason: string) =>
  new RefusedError(PART, refusal(code, reason, ["config"]));
const realOr = (path: string): string => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};
const sameScope = (a: object, b: object) =>
  ["deployment", "tenant", "store", "storeEpoch"].every(
    (k) => (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k],
  );
const isRefusal = (v: unknown): v is Refusal => (v as Refusal | null)?.kind === "refused";
/** Unwinds a custody transaction on a refusal, so the transaction rolls back; its caller returns the refusal (ADR-231). */
class CustodyStop extends HeniochosError {
  constructor(readonly refusal: Refusal) {
    super("keystore/custody_stopped", "a custody transaction stopped on a refusal");
  }
}

/** A root directory: created 0700 when absent; refused when it is not a directory or others can reach it. */
function protectedDir(path: string): string {
  if (mkdirSync(path, { recursive: true, mode: 0o700 }) !== undefined) {
    chmodSync(path, 0o700);
  }
  const real = realpathSync(path);
  const st = statSync(real);
  if (!st.isDirectory() || (st.mode & 0o077) !== 0) {
    throw refuse(
      "custody_root_unprotected",
      "a keystore or custody root is a directory only its owner can reach (0700)",
    );
  }
  return real;
}
function readKek(path: string): Buffer {
  let st;
  try {
    st = lstatSync(path);
  } catch {
    throw refuse(
      "custody_unavailable",
      "the KEK of the keystore's epoch is not in custody, so nothing can be unwrapped",
    );
  }
  if (!st.isFile() || (st.mode & 0o077) !== 0) {
    throw refuse(
      "custody_root_unprotected",
      "the KEK file is a regular file only its owner can read (0600)",
    );
  }
  const kek = readFileSync(path);
  if (kek.byteLength === KEY_BYTES) {
    return kek;
  }
  zeroize(kek);
  throw refuse("custody_unavailable", "the KEK file does not hold a 256-bit key");
}
function fsyncDir(dir: string): void {
  const d = openSync(dir, "r");
  try {
    fsyncSync(d);
  } catch {
    // a platform that cannot fsync a directory keeps the file's own fsync
  } finally {
    closeSync(d);
  }
}
function writeKek(dir: string, path: string, kek: Uint8Array): void {
  let fd: number;
  try {
    fd = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, 0o600);
  } catch {
    throw refuse(
      "custody_state_conflict",
      "a KEK exists for a keystore with no header; it is never overwritten",
    );
  }
  try {
    writeSync(fd, kek);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  fsyncDir(dir);
}
/** Deletes a KEK file from custody (S4 §5.3 step 3.3): overwritten with zeros and synced, unlinked, and the directory synced. An absent file is already gone. */
function retire(dir: string, path: string): void {
  let fd: number;
  try {
    fd = openSync(path, "r+");
  } catch {
    return;
  }
  try {
    const size = fstatSync(fd).size;
    writeSync(fd, Buffer.alloc(size), 0, size, 0);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  unlinkSync(path);
  fsyncDir(dir);
}
/** REQ-SEC-430's file settings, read back on the connection that holds them, and the tables that are not the keystore's own. */
function settingsOf(db: DatabaseSync): {
  readonly secureDelete: number;
  readonly journalMode: string;
  readonly foreignTables: number;
} {
  const tables = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type IN ('table', 'view', 'trigger') AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'",
    )
    .all();
  return {
    secureDelete: Number(db.prepare("PRAGMA secure_delete").get()?.secure_delete),
    journalMode: String(db.prepare("PRAGMA journal_mode").get()?.journal_mode),
    foreignTables: tables.filter((t) => !TABLES.has(String(t.name))).length,
  };
}
function connect(file: string): DatabaseSync {
  const db = new DatabaseSync(file, { timeout: 5000 });
  try {
    db.exec("PRAGMA secure_delete=ON; PRAGMA journal_mode=WAL;");
    chmodSync(file, 0o600);
    return db;
  } catch (e) {
    db.close();
    throw e;
  }
}
const statements = (db: DatabaseSync) => ({
  header: db.prepare("SELECT epoch FROM header WHERE one = 1"),
  row: db.prepare(
    "SELECT id, kek_epoch, wrapped FROM keys WHERE class = ? AND subject = ? AND scope_epoch = ?",
  ),
  current: db.prepare(
    "SELECT max(scope_epoch) AS e FROM keys WHERE class = 'scope-key' AND subject = ?",
  ),
  // A row is written only under the header's epoch, so a process that missed another's ratchet never wraps under a retired KEK.
  insert: db.prepare(
    "INSERT INTO keys SELECT ?, ?, ?, ?, ?, ?, 'active', ? WHERE (SELECT epoch FROM header WHERE one = 1) = ? ON CONFLICT (class, subject, scope_epoch) DO NOTHING",
  ),
  remove: db.prepare("DELETE FROM keys WHERE class = ? AND subject = ?"),
  dropKey: db.prepare(
    "DELETE FROM keys WHERE class = 'scope-key' AND subject = ? AND scope_epoch = ?",
  ),
  live: db.prepare("SELECT id, class, subject, kek_epoch, wrapped FROM keys"),
  rewrap: db.prepare("UPDATE keys SET wrapped = ?, kek_epoch = ? WHERE id = ?"),
  setEpoch: db.prepare("UPDATE header SET epoch = ? WHERE one = 1"),
  receipt: db.prepare("SELECT * FROM receipts WHERE subject = ? AND scope_epoch = ?"),
  putReceipt: db.prepare(
    "INSERT INTO receipts VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, 'pending', ?) ON CONFLICT (subject, scope_epoch) DO UPDATE SET state = excluded.state, holders = excluded.holders, key = excluded.key, kek_epoch = excluded.kek_epoch",
  ),
  ratcheted: db.prepare(
    "UPDATE receipts SET state = 'ratcheted', ratchet_from = ?, ratchet_to = ?, live_keys = ? WHERE state = 'applied'",
  ),
  wal: db.prepare("UPDATE receipts SET wal = ? WHERE state <> 'blocked' AND wal <> 'truncated'"),
  master: db.prepare(
    "SELECT id, scope_epoch, kek_epoch, wrapped FROM keys WHERE class = 'master' AND subject = ? ORDER BY scope_epoch DESC LIMIT 1",
  ),
  dropMasters: db.prepare(
    "DELETE FROM keys WHERE class = 'master' AND subject = ? AND scope_epoch < ?",
  ),
  checkpoint: db.prepare("PRAGMA wal_checkpoint(TRUNCATE)"),
});

/** Opens custody over `config`'s roots: creates the keystore (KEK epoch 0) on first use, else reads its header epoch's KEK and retires every other KEK file. Throws a typed `RefusedError`. */
export function openCustody(
  config: KeystoreConfig,
  deps: AmbientDeps,
  placement: CustodyReport["placement"],
  hooks: CustodyHooks = {},
): Custody {
  const { clock, ids } = ambient(deps);
  const dir = protectedDir(config.dir);
  const custodyDir = protectedDir(config.custodyDir);
  checkRoots(dir, custodyDir, (config.workloadRoots ?? []).map(realOr));
  const file = join(dir, "keys.db");
  const kekPath = (e: number) => join(custodyDir, `kek-${e}.key`);
  const pendingPath = (e: number) => join(custodyDir, `kek-${e}.pending`);
  /** The committed epoch's pending KEK becomes its KEK by an exclusive copy, synced, and the pending file is retired; an existing KEK of that epoch is never overwritten. */
  const promote = (e: number) => {
    if (existsSync(kekPath(e))) {
      const [a, b] = [readFileSync(pendingPath(e)), readFileSync(kekPath(e))];
      const same = a.equals(b);
      zeroize(a, b);
      if (!same) {
        throw refuse(
          "custody_state_conflict",
          "a KEK of this epoch exists already, and a KEK is never overwritten",
        );
      }
    } else {
      copyFileSync(pendingPath(e), kekPath(e), constants.COPYFILE_EXCL);
      const fd = openSync(kekPath(e), "r");
      try {
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
    }
    retire(custodyDir, pendingPath(e));
  };
  const now = () => new Date(clock.now()).toISOString();
  const db = connect(file);
  let q!: ReturnType<typeof statements>;
  let kek: Buffer = Buffer.alloc(0);
  let epoch = 0;

  /** Wraps `key` into a new row under the header's epoch; false when another process wrote that class, subject and epoch first. */
  const wrapNew = (
    cls: KeyClass,
    subject: string,
    scopeEpoch: number,
    key: Uint8Array,
  ): boolean => {
    const id = ids.next();
    return (
      Number(
        q.insert.run(
          id,
          cls,
          subject,
          scopeEpoch,
          epoch,
          wrapKey(kek, { id, class: cls, subject, epoch }, key),
          now(),
          epoch,
        ).changes,
      ) === 1
    );
  };
  const newMaster = (purpose: MacPurpose, generation: number) => {
    const m = newKey();
    wrapNew("master", purpose, generation, m);
    zeroize(m);
  };
  /** Runs `work` in one `BEGIN IMMEDIATE` transaction, rolled back on any failure. */
  const atomically = <T>(work: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const out = work();
      db.exec("COMMIT");
      return out;
    } catch (e) {
      if (db.isTransaction) {
        db.exec("ROLLBACK");
      }
      throw e;
    }
  };
  const checkpoint = (): "truncated" | "busy" =>
    Number(q.checkpoint.get()?.busy) === 0 ? "truncated" : "busy";
  /** The schema, the settings read-back, the header epoch's KEK (made on first use), every other KEK file retired, and both masters. */
  const initialize = () =>
    atomically(() => {
      db.exec(SCHEMA);
      const s = settingsOf(db);
      if (s.secureDelete !== 1 || s.journalMode !== "wal" || s.foreignTables !== 0) {
        throw refuse(
          "keystore_settings_unenforced",
          "keys.db runs with secure delete on, in WAL mode, and holds no table but its own (no FTS)",
        );
      }
      q = statements(db);
      const header = q.header.get();
      if (header) {
        epoch = Number(header.epoch);
        // The header epoch decides an interrupted ratchet (S4 §5.3): its own pending KEK was committed, the next epoch's never was,
        // and an older KEK was left undeleted. A newer committed KEK is never touched.
        if (existsSync(pendingPath(epoch))) {
          promote(epoch);
        }
        retire(custodyDir, pendingPath(epoch + 1));
        for (const f of readdirSync(custodyDir)) {
          if (Number(KEK_FILE.exec(f)?.[1] ?? epoch) < epoch) {
            retire(custodyDir, join(custodyDir, f));
          }
        }
        kek = readKek(kekPath(epoch));
      } else {
        kek = newKey();
        writeKek(custodyDir, kekPath(0), kek);
        db.prepare("INSERT INTO header VALUES (1, 0, 'kek-file', 'no-escrow', ?)").run(now());
      }
      for (const p of MAC_PURPOSES) {
        if (!q.master.get(p)) {
          newMaster(p, 0);
        }
      }
    });
  try {
    initialize();
    q.wal.run(checkpoint());
  } catch (e) {
    zeroize(kek);
    db.close();
    throw e instanceof RefusedError
      ? e
      : refuse("custody_unavailable", "the keystore database could not be opened");
  }

  const leases = new Map<
    string,
    { readonly writer: string | undefined; readonly subject: string; readonly epoch: number }
  >();
  const writers = new Map<
    string,
    { readonly lease: string; readonly subject: string; readonly epoch: number }
  >();
  const root = (path: string, purpose: ProtectedRoot["purpose"]): ProtectedRoot =>
    ({
      root: path,
      purpose,
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    }) as ProtectedRoot;
  const roots = Object.freeze([root(dir, "keystore"), root(custodyDir, "custody")]);
  let ledgerBackup: BackupExclusion = Object.freeze({ kind: "unverified" });
  let open = true;

  /** Follows another process's ratchet: the header epoch moved, so its KEK replaces this one. */
  const sync = () => {
    const e = Number(q.header.get()?.epoch);
    if (e === epoch) {
      return;
    }
    const next = readKek(kekPath(e));
    zeroize(kek);
    [kek, epoch] = [next, e];
  };
  const unwrapRow = (row: Record<string, unknown>, cls: KeyClass, subject: string): Buffer | null =>
    unwrapKey(
      kek,
      { id: String(row.id), class: cls, subject, epoch: Number(row.kek_epoch) },
      row.wrapped as Uint8Array,
    );
  /** The scope key of `subject` at `scopeEpoch` (the caller zero-fills it), created on a writer's first write, or the refusal why it cannot be had. */
  const scopeKey = (subject: string, scopeEpoch: number, create: boolean): Buffer | Refusal => {
    let row = q.row.get("scope-key", subject, scopeEpoch);
    if (!row) {
      if (!create) {
        return refusal("scope_key_absent", "no key exists for this scope at this epoch");
      }
      const sk = newKey();
      // Not written: another process made this scope's first write (its key is the scope's), or ratcheted first.
      if (
        wrapNew("scope-key", subject, scopeEpoch, sk) ||
        (!q.row.get("scope-key", subject, scopeEpoch) &&
          (sync(), wrapNew("scope-key", subject, scopeEpoch, sk)))
      ) {
        return sk;
      }
      zeroize(sk);
      row = q.row.get("scope-key", subject, scopeEpoch);
      if (!row) {
        return refusal("custody_failed", "the scope key could not be created");
      }
    }
    return (
      unwrapRow(row, "scope-key", subject) ??
      refusal(
        "key_unwrap_failed",
        "the wrapped key does not authenticate under this epoch's KEK and its place",
      )
    );
  };

  /** A release to a holder other than the writer: a recipient-bound `plaintext:true` decision on an immutable selection in this scope and epoch. */
  function checkRelease(
    r: ContentRelease | undefined,
    recipient: string,
    scope: ErasureScopeRef,
    scopeEpoch: number,
  ): Refusal | undefined {
    if (r === undefined || r === null) {
      return refusal(
        "release_decision_required",
        "keys leave custody for a holder other than the scope's content writer only on a recorded content-release decision",
        ["release"],
      );
    }
    if (
      typeof r !== "object" ||
      r.plaintext !== true ||
      typeof r.recipient !== "string" ||
      typeof r.decision !== "object"
    ) {
      return refusal(
        "release_invalid",
        "a release is a recorded plaintext:true decision for one recipient",
        ["release"],
      );
    }
    if (r.recipient !== recipient) {
      return refusal("release_recipient_mismatch", "the decision names another recipient", [
        "release",
        "recipient",
      ]);
    }
    const items: unknown = r.selection?.items;
    if (r.selection?.kind !== "immutable" || !Array.isArray(items) || items.length === 0) {
      return refusal("release_selection_mutable", "a release covers an immutable selection only", [
        "release",
        "selection",
      ]);
    }
    const pinned = digest(items);
    if (!pinned.ok || pinned.value !== r.selection.digest) {
      return refusal(
        "release_selection_unpinned",
        "the selection's digest does not pin its items",
        ["release", "selection", "digest"],
      );
    }
    const inScope = (i: unknown): boolean => {
      const item = i as {
        readonly origin?: object;
        readonly erasureScope?: unknown;
        readonly epoch?: unknown;
      } | null;
      return (
        isScopeRef({ scope: item?.origin, erasureScope: item?.erasureScope }) &&
        sameScope(item?.origin as object, scope.scope) &&
        item?.erasureScope === scope.erasureScope &&
        item?.epoch === scopeEpoch
      );
    };
    return items.every(inScope)
      ? undefined
      : refusal(
          "release_scope_mismatch",
          "every selected item lies in the requested scope and epoch",
          ["release", "selection", "items"],
        );
  }

  function keys(req: CustodyRequest): unknown {
    if (req.class !== "scope-key") {
      return refusal(
        "key_class_not_releasable",
        "only a scope's data and MAC keys leave custody; the KEK, secrets and masters never do",
        ["class"],
      );
    }
    const {
      scope,
      epoch: scopeEpoch,
      writer,
      recipient,
    } = req as { scope?: unknown; epoch?: unknown; writer?: unknown; recipient?: unknown };
    if (
      !isScopeRef(scope) ||
      !isEpoch(scopeEpoch) ||
      (typeof writer === "string") === (typeof recipient === "string")
    ) {
      return refusal(
        "request_invalid",
        "a key request names one scope, its epoch, and its writer or its recipient",
      );
    }
    const subject = scopeSubject(scope);
    const tomb = q.receipt.get(subject, scopeEpoch);
    if (tomb) {
      return tomb.state === "blocked"
        ? refusal(
            "scope_frozen",
            "the scope epoch is frozen for erasure, so no key is released for it",
            ["scope"],
          )
        : refusal(
            "scope_destroyed",
            "the scope epoch's key is destroyed, so its content no longer decrypts",
            ["scope"],
          );
    }
    const current = q.current.get(subject)?.e;
    if (typeof writer === "string") {
      const held = writers.get(writer);
      if (held && (held.subject !== subject || held.epoch !== scopeEpoch)) {
        return refusal(
          "scope_not_current",
          "a content writer holds the keys of its one current scope",
          ["scope"],
        );
      }
      if (typeof current === "number" && current !== scopeEpoch) {
        return refusal(
          "scope_epoch_not_current",
          "keys are released for writing only at the scope's current epoch",
          ["epoch"],
        );
      }
    } else {
      const bad = checkRelease(
        req.release as ContentRelease | undefined,
        recipient as string,
        scope,
        scopeEpoch,
      );
      if (bad) {
        return bad;
      }
    }
    const sk = scopeKey(subject, scopeEpoch, typeof writer === "string" && req.create === true);
    if (!(sk instanceof Uint8Array)) {
      return sk;
    }
    const { dek, mac } = deriveScopeKeys(sk, subject, scopeEpoch);
    zeroize(sk);
    const lease = ids.next();
    leases.set(lease, {
      writer: typeof writer === "string" ? writer : undefined,
      subject,
      epoch: scopeEpoch,
    });
    if (typeof writer === "string") {
      writers.set(writer, { lease, subject, epoch: scopeEpoch });
    }
    return {
      kind: "released",
      lease,
      scope: { scope: scope.scope, erasureScope: scope.erasureScope },
      epoch: scopeEpoch,
      dek,
      mac,
    };
  }

  /** The receipt as it reads now: the stored destruction facts, and the status and residuals from the ratchet, the WAL and the last backup check. */
  function receiptOf(row: Record<string, unknown>): DestructionReceipt {
    const state = String(row.state);
    const residuals: ErasureResidual[] = [];
    if (state === "applied") {
      residuals.push("ratchet-pending");
    }
    if (state === "ratcheted") {
      if (ledgerBackup.kind !== "verified") {
        residuals.push(
          ledgerBackup.kind === "violated" ? "ledger-backup-violated" : "ledger-backup-unverified",
        );
      }
      if (roots.some((r) => r.backup.exclusion.kind !== "observed")) {
        residuals.push("platform-exclusion-unobserved");
      }
    }
    if (state !== "blocked" && row.wal !== "truncated") {
      residuals.push("wal-not-truncated");
    }
    const qualified: ReceiptStatus = residuals.some((r) => r.startsWith("ledger-backup"))
      ? "escrow-pending"
      : "boundary-qualified";
    const status: ReceiptStatus =
      state === "blocked" ? "blocked" : state === "applied" ? "applied" : qualified;
    const { scope, erasureScope } = JSON.parse(String(row.subject)) as ErasureScopeRef;
    const key = typeof row.key === "string" ? { key: row.key } : {};
    const facts = {
      id: String(row.id),
      scope: { scope, erasureScope } as ErasureScopeRef,
      epoch: Number(row.scope_epoch),
      freeze: JSON.parse(String(row.freeze)) as RecordRef,
      ...key,
      ...(state === "blocked" ? {} : { kekEpoch: Number(row.kek_epoch) }),
    };
    const ratchet =
      row.ratchet_to === null
        ? {}
        : {
            ratchet: {
              from: Number(row.ratchet_from),
              to: Number(row.ratchet_to),
              liveKeys: Number(row.live_keys),
            },
          };
    const d = digest(facts);
    if (!d.ok) {
      throw new TypeError("a receipt's facts are canonical JSON");
    }
    return Object.freeze({
      kind: "receipt",
      ...facts,
      status,
      holders: Number(row.holders),
      ...ratchet,
      residuals,
      digest: d.value,
    });
  }

  /** S4 §5.3 step 3: every live row and the header move to the next KEK in one transaction, then the old KEK is deleted from custody and zero-filled. */
  function ratchet(): RatchetEvidence | Refusal {
    const [from, to, next] = [epoch, epoch + 1, newKey()];
    let liveKeys = 0;
    try {
      const bad = atomically(() => {
        if (Number(q.header.get()?.epoch) !== from) {
          return refusal("custody_state_conflict", "another process ratcheted the KEK first");
        }
        // Holding the write lock, a pending KEK of the next epoch is one an interrupted ratchet left.
        retire(custodyDir, pendingPath(to));
        writeKek(custodyDir, pendingPath(to), next);
        hooks.step?.("ratchet.pending");
        for (const row of q.live.all()) {
          const [id, cls, subject] = [
            String(row.id),
            String(row.class) as KeyClass,
            String(row.subject),
          ];
          const key = unwrapRow(row, cls, subject);
          if (!key) {
            throw new CustodyStop(
              refusal(
                "key_unwrap_failed",
                "a live row does not unwrap under the KEK, so the ratchet stops before any key is lost",
              ),
            );
          }
          q.rewrap.run(wrapKey(next, { id, class: cls, subject, epoch: to }, key), to, id);
          zeroize(key);
          liveKeys += 1;
        }
        q.setEpoch.run(to);
        q.ratcheted.run(from, to, liveKeys);
        hooks.step?.("ratchet.rewrapped");
        return undefined;
      });
      if (bad) {
        zeroize(next);
        return bad;
      }
    } catch (e) {
      zeroize(next);
      if (e instanceof CustodyStop) {
        return e.refusal;
      }
      throw e;
    }
    hooks.step?.("ratchet.committed");
    promote(to);
    hooks.step?.("ratchet.promoted");
    const old = kek;
    [kek, epoch] = [next, to];
    retire(custodyDir, kekPath(from));
    zeroize(old);
    hooks.step?.("ratchet.retired", old);
    q.wal.run(checkpoint());
    return Object.freeze({ from, to, liveKeys });
  }

  /** S4 §5.3 steps 1 and 2 (SD-123): blocked while a lease holds the scope's keys; otherwise its key row is deleted with its receipt, checkpointed, and the KEK ratcheted. Idempotent by scope epoch. */
  function destroy(req: CustodyRequest): unknown {
    const f = req.freeze as {
      readonly scope?: unknown;
      readonly erasureScope?: unknown;
      readonly epoch?: unknown;
      readonly freeze?: unknown;
    } | null;
    const scope = { scope: f?.scope, erasureScope: f?.erasureScope };
    if (
      !isScopeRef(scope) ||
      !isEpoch(f?.epoch) ||
      typeof f?.freeze !== "object" ||
      f.freeze === null
    ) {
      return refusal(
        "request_invalid",
        "a destroy names a scope freeze: its scope, erasure scope, epoch and freeze record",
        ["freeze"],
      );
    }
    const [subject, scopeEpoch] = [scopeSubject(scope), f.epoch];
    const prior = q.receipt.get(subject, scopeEpoch);
    if (prior?.state === "applied") {
      // A repeat completes the ratchet a crash interrupted.
      const r = ratchet();
      if (isRefusal(r)) {
        return r;
      }
    }
    if (prior && prior.state !== "blocked") {
      return receiptOf(q.receipt.get(subject, scopeEpoch) as Record<string, unknown>);
    }
    const holders = [...leases.values()].filter(
      (l) => l.subject === subject && l.epoch === scopeEpoch,
    ).length;
    const id = prior ? String(prior.id) : ids.next();
    atomically(() => {
      const row = holders ? undefined : q.row.get("scope-key", subject, scopeEpoch);
      if (!holders) {
        q.dropKey.run(subject, scopeEpoch);
      }
      const freeze = prior ? String(prior.freeze) : JSON.stringify(f.freeze);
      q.putReceipt.run(
        subject,
        scopeEpoch,
        id,
        freeze,
        holders ? "blocked" : "applied",
        holders,
        row ? String(row.id) : null,
        row ? Number(row.kek_epoch) : epoch,
        now(),
      );
    });
    if (!holders) {
      hooks.step?.("destroy.committed");
      q.wal.run(checkpoint());
      const r = ratchet();
      if (isRefusal(r)) {
        return r;
      }
    }
    return receiptOf(q.receipt.get(subject, scopeEpoch) as Record<string, unknown>);
  }

  function receipt(req: CustodyRequest): unknown {
    const f = req.freeze as {
      readonly scope?: unknown;
      readonly erasureScope?: unknown;
      readonly epoch?: unknown;
    } | null;
    const scope = { scope: f?.scope, erasureScope: f?.erasureScope };
    if (!isScopeRef(scope) || !isEpoch(f?.epoch)) {
      return refusal("request_invalid", "a receipt is read by its scope freeze", ["freeze"]);
    }
    const row = q.receipt.get(scopeSubject(scope), f.epoch);
    return row
      ? receiptOf(row)
      : refusal("receipt_absent", "no destruction is recorded for this scope epoch");
  }

  /** Mint and verify (S4 §5.5; REQ-SEC-435, -436): the purpose's current master derives the key here, and only the tag leaves. */
  function mac(req: CustodyRequest): unknown {
    const { purpose, subject, data } = req as {
      purpose?: unknown;
      subject?: unknown;
      data?: unknown;
    };
    if (!(MAC_PURPOSES as readonly unknown[]).includes(purpose)) {
      return refusal("mac_purpose_unknown", "a MAC purpose is grant-token or server-session", [
        "purpose",
      ]);
    }
    if (
      typeof subject !== "string" ||
      !NAME.test(subject) ||
      !(data instanceof Uint8Array) ||
      data.byteLength > MAX_MAC_BYTES
    ) {
      return refusal(
        "request_invalid",
        `a MAC names its subject as an opaque identifier over at most ${MAX_MAC_BYTES} bytes`,
      );
    }
    const row = q.master.get(purpose as MacPurpose);
    const generation = Number(row?.scope_epoch);
    if (req.op === "mac.verify" && req.generation !== generation) {
      return refusal(
        "master_rotated",
        "the token's master generation was rotated or regenerated, so it carries no authority",
        ["generation"],
      );
    }
    const master = row ? unwrapRow(row, "master", purpose as MacPurpose) : null;
    if (!master) {
      return refusal("key_unwrap_failed", "the purpose's master does not unwrap");
    }
    const tag = macTag(master, purpose as MacPurpose, subject, generation, data);
    zeroize(master);
    if (req.op === "mac.mint") {
      return { kind: "minted", purpose, subject, generation, tag };
    }
    const given = req.tag;
    return given instanceof Uint8Array &&
      given.byteLength === tag.byteLength &&
      timingSafeEqual(given, tag)
      ? { kind: "verified" }
      : refusal("mac_invalid", "the tag does not verify for this purpose, subject and data", [
          "tag",
        ]);
  }

  /** A new master generation for `purpose`; every older one is deleted, which revokes everything derived from it. */
  function rotate(purpose: unknown): unknown {
    if (!(MAC_PURPOSES as readonly unknown[]).includes(purpose)) {
      return refusal("mac_purpose_unknown", "a MAC purpose is grant-token or server-session", [
        "purpose",
      ]);
    }
    const generation = Number(q.master.get(purpose as MacPurpose)?.scope_epoch ?? -1) + 1;
    atomically(() => {
      newMaster(purpose as MacPurpose, generation);
      q.dropMasters.run(purpose as MacPurpose, generation);
    });
    checkpoint();
    return { kind: "rotated", purpose, generation };
  }

  /** A supported backup (REQ-PLAT-312): a copy of keys.db with the masters deleted under secure delete and the file rebuilt; never the KEK. */
  function backupExport(dest: unknown): unknown {
    const real =
      typeof dest === "string" && isAbsolute(dest)
        ? join(realOr(dirname(dest)), basename(dest))
        : undefined;
    if (!real || [dir, custodyDir].some((r) => within(r, real))) {
      return refusal(
        "backup_destination_invalid",
        "a backup goes to an absolute path outside the keystore and custody roots",
        ["dest"],
      );
    }
    if (existsSync(real)) {
      return refusal("backup_destination_exists", "a backup never overwrites a file", ["dest"]);
    }
    db.prepare("VACUUM INTO ?").run(real);
    const out = new DatabaseSync(real);
    try {
      out.exec(
        "PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; DELETE FROM keys WHERE class = 'master'; VACUUM;",
      );
    } finally {
      out.close();
    }
    chmodSync(real, 0o600);
    return { kind: "exported", epoch, masters: "excluded" };
  }

  /**
   * Restores keys.db's rows from a backup of this KEK epoch, inside the live database, and regenerates both
   * masters at a new generation, so no token minted before carries authority. The deletion journal stays:
   * a scope epoch with a live receipt is never brought back.
   */
  function backupRestore(src: unknown): unknown {
    if (typeof src !== "string" || !isAbsolute(src) || !existsSync(src)) {
      return refusal(
        "backup_unreadable",
        "a restore names an existing keystore backup by absolute path",
        ["file"],
      );
    }
    db.prepare("ATTACH DATABASE ? AS backup").run(src);
    try {
      let tables = new Set<string>();
      let from = Number.NaN;
      try {
        tables = new Set(
          db
            .prepare(
              "SELECT name FROM backup.sqlite_master WHERE type IN ('table', 'view', 'trigger') AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'",
            )
            .all()
            .map((t) => String(t.name)),
        );
        if (tables.has("header") && tables.has("keys") && [...tables].every((t) => TABLES.has(t))) {
          from = Number(db.prepare("SELECT epoch FROM backup.header WHERE one = 1").get()?.epoch);
        }
      } catch {
        // not a database
      }
      if (!isEpoch(from)) {
        return refusal("backup_unreadable", "the file is not a keystore backup", ["file"]);
      }
      if (from !== epoch) {
        return refusal(
          "backup_epoch_retired",
          "the backup's KEK epoch was ratcheted away, so nothing in it unwraps (no escrow)",
          ["file"],
        );
      }
      const generation =
        Math.max(...MAC_PURPOSES.map((p) => Number(q.master.get(p)?.scope_epoch ?? -1))) + 1;
      atomically(() => {
        db.exec("DELETE FROM keys");
        db.exec(
          "INSERT INTO keys SELECT * FROM backup.keys k WHERE k.class <> 'master' AND NOT EXISTS (SELECT 1 FROM receipts r WHERE k.class = 'scope-key' AND r.subject = k.subject AND r.scope_epoch = k.scope_epoch)",
        );
        if (tables.has("receipts")) {
          db.exec("INSERT OR IGNORE INTO receipts SELECT * FROM backup.receipts");
        }
        for (const p of MAC_PURPOSES) {
          newMaster(p, generation);
        }
      });
      checkpoint();
      leases.clear();
      writers.clear();
      return { kind: "restored", epoch, generation };
    } finally {
      db.exec("DETACH DATABASE backup");
    }
  }

  function backupCheck(files: unknown): unknown {
    if (
      !Array.isArray(files) ||
      files.length > 100_000 ||
      !files.every((f) => typeof f === "string" && f.length > 0)
    ) {
      return refusal("request_invalid", "a backup set lists file paths", ["files"]);
    }
    const guarded = [
      join(dir, "keys.db"),
      join(dir, "keys.db-wal"),
      join(dir, "keys.db-shm"),
      ...readdirSync(custodyDir).map((f) => join(custodyDir, f)),
    ].flatMap((p) => {
      try {
        const st = statSync(p);
        return [{ id: `${st.dev}:${st.ino}`, size: st.size, path: p }];
      } catch {
        return [];
      }
    });
    const digests = new Map<number, Set<Digest>>();
    for (const g of guarded) {
      digests.set(
        g.size,
        (digests.get(g.size) ?? new Set()).add(bytesDigest(readFileSync(g.path))),
      );
    }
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
      const copy =
        st.isFile() &&
        digests.has(st.size) &&
        (digests.get(st.size) as Set<Digest>).has(bytesDigest(readFileSync(real)));
      if (contains || same || copy) {
        included += 1;
      }
    }
    const set = digest(reals.sort());
    if (!set.ok) {
      return set.error;
    }
    return (ledgerBackup = Object.freeze(
      included
        ? { kind: "violated", backupSet: set.value, files: reals.length, included }
        : { kind: "verified", backupSet: set.value, files: reals.length },
    ));
  }

  function secret(req: CustodyRequest): unknown {
    const name = req.name;
    if (typeof name !== "string" || !NAME.test(name)) {
      return refusal("secret_name_invalid", "a secret name is an opaque identifier", ["name"]);
    }
    if (req.op === "secret.has") {
      return { kind: q.row.get("secret", name, 0) ? "present" : "absent" };
    }
    if (req.op === "secret.remove") {
      return { kind: Number(q.remove.run("secret", name).changes) > 0 ? "removed" : "absent" };
    }
    const value = req.value;
    if (
      !(value instanceof Uint8Array) ||
      value.byteLength === 0 ||
      value.byteLength > MAX_SECRET_BYTES
    ) {
      return refusal("secret_value_invalid", `a secret value is 1 to ${MAX_SECRET_BYTES} bytes`, [
        "value",
      ]);
    }
    try {
      atomically(() => {
        q.remove.run("secret", name);
        wrapNew("secret", name, 0, value);
      });
    } catch {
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
      if (held.writer !== undefined && writers.get(held.writer)?.lease === lease) {
        writers.delete(held.writer);
      }
    }
    return { kind: "returned" };
  }

  const report = (): CustodyReport =>
    Object.freeze({
      placement,
      providers: Object.freeze(
        Object.fromEntries(KEY_CLASSES.map((c) => [c, "kek-file"])),
      ) as CustodyReport["providers"],
      escrow: "no-escrow",
      epoch,
      roots,
      ledgerBackup,
    });

  return {
    handle(req) {
      if (!open) {
        return refusal("custody_unavailable", "custody is closed");
      }
      try {
        sync();
        switch (req.op) {
          case "keys":
            return keys(req);
          case "return":
            return giveBack(req.lease);
          case "secret.put":
          case "secret.has":
          case "secret.remove":
            return secret(req);
          case "custody":
            return report();
          case "backup.check":
            return backupCheck(req.files);
          case "destroy":
            return destroy(req);
          case "receipt":
            return receipt(req);
          case "ratchet":
            return ((r) => (isRefusal(r) ? r : { kind: "ratcheted", ...r }))(ratchet());
          case "mac.mint":
          case "mac.verify":
            return mac(req);
          case "master.rotate":
            return rotate(req.purpose);
          case "backup.export":
            return backupExport(req.dest);
          case "backup.restore":
            return backupRestore(req.file);
          case "settings":
            return { kind: "settings", ...settingsOf(db) };
          default:
            return refusal(
              "custody_op_unknown",
              "the custody module answers a closed set of requests",
              ["op"],
            );
        }
      } catch (e) {
        return e instanceof RefusedError
          ? e.refusal
          : refusal("custody_failed", "the custody request failed");
      }
    },
    read(name) {
      if (!open) {
        return refusal("custody_unavailable", "custody is closed");
      }
      if (typeof name !== "string" || !NAME.test(name)) {
        return refusal("secret_name_invalid", "a secret name is an opaque identifier", ["name"]);
      }
      try {
        sync();
        const row = q.row.get("secret", name, 0);
        if (!row) {
          return refusal("secret_unavailable", "no secret of this name is stored");
        }
        return (
          unwrapRow(row, "secret", name) ??
          refusal(
            "key_unwrap_failed",
            "the wrapped secret does not authenticate under this epoch's KEK and its place",
          )
        );
      } catch {
        return refusal("custody_failed", "the secret could not be read");
      }
    },
    close() {
      if (!open) {
        return;
      }
      open = false;
      zeroize(kek);
      leases.clear();
      writers.clear();
      db.close();
    },
  };
}
