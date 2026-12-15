/**
 * The SQLite store (`@heniochos/ledger/sqlite`; ADR-116; REQ-PLAT-102, REQ-RUN-205, REQ-RUN-209,
 * REQ-PLAT-501, REQ-RUN-246, REQ-PLAT-302, REQ-PLAT-303, REQ-RUN-245; R2 §3.5, §5.2; L5 §4.1): the C0
 * local tier behind the store adapter, on the `node:sqlite` built-in alone. One database file holds one
 * `StoreScope`; the keystore is never in it.
 * - **Open.** WAL, `synchronous=FULL` and `fullfsync=ON` (which only macOS honours), foreign keys on,
 *   each read back. `durability: 'process'` opens with `synchronous=NORMAL`, and only where the
 *   deployment grants it. The read-back settings and `sqlite_version()` are recorded on every run's
 *   row, and `describe()` reads them again, so `durableCommit` is a fresh read-back at each admission.
 * - **Rows.** Normalized and lossless: per-event fields on `events`, run constants on `runs`, producers
 *   in `producers`, and a writer context (`contexts`) only where an event's conversation or correlation
 *   keys are not its run's. Durability and retention are the kind registry's and are never stored.
 *   Every table is qualified by tenant and StoreId under composite foreign keys.
 * - **Writers.** Each transaction is `BEGIN IMMEDIATE`, so several processes on one file are
 *   serialized by SQLite. A wait past the bounded busy timeout returns `unavailable` `store_busy`,
 *   never a hang. The checks and the fault points are the memory store's, in its order.
 * - **Leases and the two fences (T25).** A run's lease is on its `runs` row, its expiry on this store's
 *   clock, beside the writer fence on its `streams` row. The maintenance fence is on the `stores` row,
 *   which holds no writer fence or lease. `localHost()` reads, on macOS, the start time of the process
 *   holding another holder's pid (`host-probe.ts`; ADR-405).
 * - **Migrations (REQ-ARCH-814, -920).** The schema is a list of numbered, forward-only steps, each
 *   declaring its minimum writer and reader versions; this code writes the highest step it knows. A new
 *   file gets step 1. Later steps run only through the ledger's `migrate`, in the commit that records
 *   them, and a step that raises a minimum only under the held maintenance fence. Every write checks
 *   the store's minimum writer version, and an open checks its minimum reader version.
 * - **Restore (T71; SD-071; REQ-ARCH-928, REQ-PLAT-306).** `restoreSqliteStore` copies a backup into a
 *   fresh file under a new StoreId, keeping every recovered record's bytes, so each recovered stream
 *   still names its origin store. A store holding another store's streams is in recovery hold: its
 *   descriptor says so and it refuses every write `recovery_hold`, until the operator's recorded
 *   release (T84). The hold admits one lane: its own system stream's hold and release records, or a
 *   restore's custody facts alone on its other own control streams (T94m.3). Its own control streams
 *   are keyed under its StoreId, so none shares a recovered stream's key (D-T71-7).
 */
import { existsSync, renameSync, rmSync } from "node:fs";
import { hostname } from "node:os";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import {
  type AmbientDeps,
  type Digest,
  type EventEnvelope,
  type Head,
  HeniochosError,
  type ImmutableRef,
  type Instant,
  type JsonValue,
  type RunRef,
  RefusedError,
  type StoreScope,
  type StreamRef,
  ambient,
  canonicalize,
  digest,
  refusal,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import type { JournalLimits, StoreCapabilities, StoreDescriptor } from "@heniochos/contracts/run";
import { holderProbe, ownStart, startReader } from "./host-probe.js";
import type { LeaseHost } from "./lease.js";
export {
  type ByteScanReport,
  SCAN_FINDING_LIMIT,
  STORE_FILE_KINDS,
  type ScanFinding,
  type StoreFile,
  type StoreFileKind,
  scanStoreFiles,
  storeFiles,
} from "./scan.js";
import type { ProjectionStore, StoredRow } from "./projection.js";
import { systemStream } from "./system.js";
import {
  type CommitOutcome,
  type CommitRequest,
  type LeaseRecord,
  type MaintenanceState,
  type StoreAdapter,
  type StoreMigration,
  type StreamState,
  emptyHead,
  movesMaintenance,
  sameLease,
  streamKey,
} from "./store.js";

const PART = "ledger";
/** The governance records a held store admits on its own system stream: a restore's hold and its release (T84). */
const HOLD_KIND = "data.policy.changed";
const HOLD_CHANGES: readonly string[] = ["recovery_hold", "recovery_release"];
/** The custody fact a held store admits off its system stream: a restore's, which governance's hold names (T94m.3). */
const RESTORE_KIND = "keystore.restore.applied";
/** The physical schema's version, in `PRAGMA user_version` (forward-only migrations, R2 §7.5). */
export const SQLITE_SCHEMA_VERSION = 1;
/** The default busy timeout: how long a writer waits for another process's write lock before `store_busy`. */
export const DEFAULT_BUSY_TIMEOUT_MS = 5000;
/** The SQLite store's per-group limits, equal to the memory store's so both stores take the same groups. */
export const SQLITE_JOURNAL_LIMITS: JournalLimits = {
  maxEventsPerGroup: 64,
  maxMetadataBytesPerGroup: 262_144,
  maxEncryptedContentBytesPerGroup: 16_777_216,
  maxRecordBytes: 65_536,
} as JournalLimits;

export interface SqliteStoreConfig {
  readonly scope: StoreScope;
  /** The database file, on a local filesystem (never a network share, R2 §5.2). */
  readonly path: string;
  /** `durable` (default): WAL, FULL, fullfsync. `process`: WAL, NORMAL, which survives a process crash but not an OS crash. */
  readonly durability?: "durable" | "process";
  /** What the deployment grants: `processDurability` must be true for `durability: 'process'`. */
  readonly deployment?: { readonly processDurability?: boolean };
  readonly busyTimeoutMs?: number;
  readonly limits?: Partial<JournalLimits>;
}
export interface SqliteStoreDeps extends AmbientDeps {
  /** A fault injected before the store writes blob or record `point` of a transaction; a throw rolls it back. */
  readonly fault?: (point: number) => void;
  /** The schema steps this code knows, 1 to n in order (default `SQLITE_MIGRATIONS`); it writes as version n. */
  readonly migrations?: readonly StoreMigration[];
}
/** The settings the connection reads back, as recorded on every run. */
export interface SqliteSettings {
  readonly sqliteVersion: string;
  readonly journalMode: string;
  readonly synchronous: "OFF" | "NORMAL" | "FULL" | "EXTRA";
  readonly fullfsync: boolean;
  readonly foreignKeys: boolean;
  readonly busyTimeoutMs: number;
  readonly durability: "durable" | "process";
}
/** A run's row: its constants and the settings its store had when the run's first group committed. */
export interface SqliteRunMetadata {
  readonly run: string;
  readonly conversation: string;
  readonly principal?: string;
  readonly participantClass?: string;
  readonly correlate?: EventEnvelope["correlate"];
  readonly settings: Omit<SqliteSettings, "foreignKeys" | "busyTimeoutMs">;
}
export interface SqliteStore extends StoreAdapter {
  /** The StoreIds of the stores whose streams a restore carried here (empty unless restored). */
  readonly restoredFrom: readonly string[];
  /** The connection's settings, read back now. */
  settings(): SqliteSettings;
  /** A run's row in this store, or undefined. */
  runMetadata(run: RunRef): SqliteRunMetadata | undefined;
  close(): void;
}

/** This process's start as its lease holders record it, taken at the first `localHost()` call. */
let keptStart: Instant | undefined;

/**
 * This host as the local tier's lease holders see it (R3 §5.3's dead-holder fast path; ADR-405): this
 * process, by host name, pid and start time, and a probe of another holder's process. The start is
 * Node's time origin (the clock less the uptime only where that is not finite), taken at the first
 * call and kept for the process, with no child process. The probe finds a holder dead when no
 * process has its pid and, on macOS, when the process now at its pid started more than 5 s after the
 * holder's recorded start, read by one bounded `/bin/ps`. A start it cannot read, and any live pid
 * on another platform, is reported running with no start, so that run waits for its lease to expire.
 */
export function localHost(): LeaseHost {
  keptStart ??= ownStart({
    timeOrigin: performance.timeOrigin,
    now: () => Date.now(),
    uptime: () => process.uptime(),
  });
  const processStart = keptStart;
  return {
    process: {
      host:
        hostname()
          .replace(/[^A-Za-z0-9._-]/gu, "-")
          .slice(0, 253) || "localhost",
      pid: process.pid,
      processStart,
    },
    probe: holderProbe({
      self: { pid: process.pid, processStart },
      signal: (pid) => {
        process.kill(pid, 0);
      },
      readStart: startReader(process.platform),
    }),
  };
}

/**
 * The durability a read-back gives on `platform` (REQ-PLAT-303): its mode, and whether it is a durable
 * profile, which needs WAL, FULL or EXTRA, foreign keys, and on macOS `fullfsync`.
 */
export function durabilityOf(
  s: SqliteSettings,
  platform: string,
): { readonly mode: StoreCapabilities["durability"]["mode"]; readonly durableCommit: boolean } {
  const full = s.synchronous === "FULL" || s.synchronous === "EXTRA";
  const darwin = platform === "darwin";
  return {
    mode: !full
      ? "sqlite-wal-normal"
      : darwin && s.fullfsync
        ? "sqlite-wal-full-fullfsync"
        : "sqlite-wal-full",
    durableCommit: s.journalMode === "wal" && full && s.foreignKeys && (!darwin || s.fullfsync),
  };
}

const ID = { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" };
const LIMIT = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["scope", "path"],
  properties: {
    scope: {
      type: "object",
      additionalProperties: false,
      required: ["deployment", "tenant", "store", "storeEpoch"],
      properties: {
        deployment: ID,
        tenant: ID,
        store: ID,
        storeEpoch: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
      },
    },
    path: { type: "string", minLength: 1, maxLength: 4096 },
    durability: { enum: ["durable", "process"] },
    deployment: {
      type: "object",
      additionalProperties: false,
      properties: { processDurability: { type: "boolean" } },
    },
    busyTimeoutMs: { type: "integer", minimum: 1, maximum: 60_000 },
    limits: {
      type: "object",
      additionalProperties: false,
      properties: {
        maxEventsPerGroup: LIMIT,
        maxMetadataBytesPerGroup: LIMIT,
        maxEncryptedContentBytesPerGroup: LIMIT,
        maxRecordBytes: LIMIT,
      },
    },
  },
} as const;

// Every table is qualified by (tenant, store), and every reference is a composite foreign key under them (REQ-PLAT-501).
const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (tenant TEXT NOT NULL, store TEXT NOT NULL, deployment TEXT NOT NULL, epoch INTEGER NOT NULL, created_at TEXT NOT NULL,
  min_writer INTEGER NOT NULL DEFAULT 1, min_reader INTEGER NOT NULL DEFAULT 1, maintenance_generation INTEGER NOT NULL DEFAULT 0, maintenance_fenced INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant, store)) STRICT;
CREATE TABLE IF NOT EXISTS producers (tenant TEXT NOT NULL, store TEXT NOT NULL, id INTEGER NOT NULL, part TEXT NOT NULL, instance TEXT, version TEXT, participant TEXT,
  PRIMARY KEY (tenant, store, id), FOREIGN KEY (tenant, store) REFERENCES stores (tenant, store)) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS producers_identity ON producers (tenant, store, part, ifnull(instance, ''), ifnull(version, ''), ifnull(participant, ''));
CREATE TABLE IF NOT EXISTS contexts (tenant TEXT NOT NULL, store TEXT NOT NULL, id INTEGER NOT NULL, conversation TEXT NOT NULL, correlate TEXT,
  PRIMARY KEY (tenant, store, id), FOREIGN KEY (tenant, store) REFERENCES stores (tenant, store)) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS contexts_identity ON contexts (tenant, store, conversation, ifnull(correlate, ''));
CREATE TABLE IF NOT EXISTS streams (tenant TEXT NOT NULL, store TEXT NOT NULL, id INTEGER NOT NULL, ref TEXT NOT NULL, stream TEXT NOT NULL,
  fence INTEGER NOT NULL, head INTEGER NOT NULL, head_hash TEXT NOT NULL, terminal INTEGER, terminal_hash TEXT,
  PRIMARY KEY (tenant, store, id), UNIQUE (tenant, store, ref), FOREIGN KEY (tenant, store) REFERENCES stores (tenant, store)) STRICT;
CREATE TABLE IF NOT EXISTS runs (tenant TEXT NOT NULL, store TEXT NOT NULL, run TEXT NOT NULL, stream INTEGER NOT NULL,
  conversation TEXT NOT NULL, principal TEXT, participant_class TEXT, correlate TEXT,
  sqlite_version TEXT NOT NULL, journal_mode TEXT NOT NULL, synchronous TEXT NOT NULL, fullfsync INTEGER NOT NULL, durability TEXT NOT NULL,
  lease_host TEXT, lease_pid INTEGER, lease_process_start TEXT, lease_instance TEXT, lease_expires_at INTEGER, lease_released INTEGER,
  PRIMARY KEY (tenant, store, run), UNIQUE (tenant, store, stream), FOREIGN KEY (tenant, store, stream) REFERENCES streams (tenant, store, id)) STRICT;
CREATE TABLE IF NOT EXISTS events (tenant TEXT NOT NULL, store TEXT NOT NULL, stream INTEGER NOT NULL, seq INTEGER NOT NULL,
  kind TEXT NOT NULL, schema_id TEXT NOT NULL, schema_digest TEXT NOT NULL, commit_id TEXT NOT NULL, at TEXT NOT NULL, producer INTEGER NOT NULL, context INTEGER,
  turn INTEGER, step INTEGER, effect INTEGER, child_run TEXT, causes TEXT NOT NULL, evidence TEXT NOT NULL, attrs TEXT NOT NULL, body TEXT NOT NULL, hash TEXT NOT NULL,
  PRIMARY KEY (tenant, store, stream, seq), FOREIGN KEY (tenant, store, stream) REFERENCES streams (tenant, store, id),
  FOREIGN KEY (tenant, store, producer) REFERENCES producers (tenant, store, id), FOREIGN KEY (tenant, store, context) REFERENCES contexts (tenant, store, id)) STRICT;
CREATE TABLE IF NOT EXISTS intents (tenant TEXT NOT NULL, store TEXT NOT NULL, stream INTEGER NOT NULL, key TEXT NOT NULL, seq INTEGER NOT NULL,
  PRIMARY KEY (tenant, store, stream, key), FOREIGN KEY (tenant, store, stream, seq) REFERENCES events (tenant, store, stream, seq)) STRICT;
CREATE TABLE IF NOT EXISTS blobs (tenant TEXT NOT NULL, store TEXT NOT NULL, digest TEXT NOT NULL, bytes BLOB NOT NULL,
  PRIMARY KEY (tenant, store, digest), FOREIGN KEY (tenant, store) REFERENCES stores (tenant, store)) STRICT;
`;
/** The built-in schema steps: step 1 creates every table. */
export const SQLITE_MIGRATIONS: readonly StoreMigration[] = Object.freeze([
  { version: 1, minWriter: 1, minReader: 1, change: SCHEMA },
]);
const SYNCHRONOUS = ["OFF", "NORMAL", "FULL", "EXTRA"] as const;
type Row = Record<string, SQLInputValue>;
const refuse = (code: string, why: string, path: readonly (string | number)[] = []): RefusedError =>
  new RefusedError(PART, refusal(code, why, path));
const json = (v: unknown): string | null => (v === undefined ? null : JSON.stringify(v));
const deepFreeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
    for (const x of Object.values(Object.freeze(v))) {
      deepFreeze(x);
    }
  }
  return v;
};
const busy = (e: unknown): boolean =>
  ((e as { errcode?: number } | null)?.errcode ?? 0) % 256 === 5;
const ref = (id: string, value: unknown): ImmutableRef =>
  ({
    schema: { id, digest: unwrap(digest(id), PART) },
    digest: unwrap(digest(value), PART),
  }) as ImmutableRef;

/** Opens (creating when absent) the SQLite store of `config.scope` at `config.path`. */
export function openSqliteStore(
  config: SqliteStoreConfig,
  deps: SqliteStoreDeps = {},
): SqliteStore {
  const c = validateConfig<SqliteStoreConfig>(PART, CONFIG_SCHEMA, config);
  const durability = c.durability ?? "durable";
  if (durability === "process" && c.deployment?.processDurability !== true) {
    throw refuse(
      "process_durability_not_configured",
      "durability 'process' (synchronous=NORMAL) is allowed only where the deployment grants it",
      ["config", "durability"],
    );
  }
  const busyTimeoutMs = c.busyTimeoutMs ?? DEFAULT_BUSY_TIMEOUT_MS;
  const steps = deps.migrations ?? SQLITE_MIGRATIONS;
  if (
    !steps.length ||
    steps.some(
      (m, i) =>
        m.version !== i + 1 ||
        !(
          m.minWriter >= 1 &&
          m.minWriter <= m.version &&
          m.minReader >= 1 &&
          m.minReader <= m.version
        ),
    )
  ) {
    throw refuse(
      "migrations_invalid",
      "the schema steps are numbered from 1, each with minimums it meets itself",
      ["deps", "migrations"],
    );
  }
  const writer = (steps.at(-1) as StoreMigration).version;
  const { tenant, store: storeId, deployment, storeEpoch } = c.scope;
  const scope = c.scope;
  let db: DatabaseSync;
  try {
    db = new DatabaseSync(c.path, { timeout: busyTimeoutMs, enableForeignKeyConstraints: true });
  } catch {
    throw refuse("store_open_failed", "the database file could not be opened", ["config", "path"]);
  }
  const pragma = (name: string): unknown =>
    Object.values(db.prepare(`PRAGMA ${name}`).get() ?? {})[0];
  const settings = (): SqliteSettings => ({
    sqliteVersion: String(db.prepare("SELECT sqlite_version() AS v").get()?.v),
    journalMode: String(pragma("journal_mode")),
    synchronous: SYNCHRONOUS[Number(pragma("synchronous"))] ?? "OFF",
    fullfsync: pragma("fullfsync") === 1,
    foreignKeys: pragma("foreign_keys") === 1,
    busyTimeoutMs: Number(pragma("busy_timeout")),
    durability,
  });
  let createdAt: string;
  try {
    db.exec(
      `PRAGMA journal_mode=WAL; PRAGMA synchronous=${durability === "process" ? "NORMAL" : "FULL"}; PRAGMA fullfsync=ON; PRAGMA foreign_keys=ON;`,
    );
    const opened = settings();
    // A store opens only with settings a durability mode describes; anything else would claim a mode it lacks.
    if (opened.journalMode !== "wal" || opened.synchronous === "OFF" || !opened.foreignKeys) {
      throw refuse(
        "store_settings_unmet",
        "the database did not open with WAL, a synchronous level and foreign keys",
        ["config", "path"],
      );
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      const version = Number(pragma("user_version"));
      if (version === 0) {
        db.exec((steps[0] as StoreMigration).change);
        db.exec("PRAGMA user_version=1");
      }
      // A newer schema opens only while this code meets its minimum reader version.
      if (version > writer) {
        let minReader: unknown;
        try {
          minReader = db.prepare("SELECT max(min_reader) AS v FROM stores").get()?.v;
        } catch {
          minReader = undefined;
        }
        if (!(typeof minReader === "number" && writer >= minReader)) {
          throw refuse(
            "store_schema_newer",
            "the database was written by a newer store schema whose minimum reader this code is below",
            ["config", "path"],
          );
        }
      }
      db.prepare(
        "INSERT OR IGNORE INTO stores (tenant, store, deployment, epoch, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(
        tenant,
        storeId,
        deployment,
        storeEpoch,
        new Date(ambient(deps).clock.now()).toISOString(),
      );
      const rows = db.prepare("SELECT * FROM stores").all() as Row[];
      // One file is one StoreScope: a file of another tenant, store, epoch or deployment is never opened as this one.
      if (
        rows.length !== 1 ||
        rows[0]?.tenant !== tenant ||
        rows[0]?.store !== storeId ||
        rows[0]?.epoch !== storeEpoch ||
        rows[0]?.deployment !== deployment
      ) {
        throw refuse("store_scope_mismatch", "the database holds another store scope", [
          "config",
          "scope",
        ]);
      }
      // The stores table declares `created_at` TEXT.
      createdAt = String(rows[0]?.created_at as string | undefined);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    db.close();
    throw e instanceof RefusedError
      ? e
      : refuse(busy(e) ? "store_busy" : "store_open_failed", "the database could not be prepared", [
          "config",
          "path",
        ]);
  }

  const q = (sql: string) => db.prepare(sql);
  const { clock } = ambient(deps);
  const S = {
    stream:
      q(`SELECT s.*, r.lease_host, r.lease_pid, r.lease_process_start, r.lease_instance, r.lease_expires_at, r.lease_released FROM streams s
      LEFT JOIN runs r ON r.tenant = s.tenant AND r.store = s.store AND r.stream = s.id WHERE s.tenant = ? AND s.store = ? AND s.ref = ?`),
    leases:
      q(`SELECT s.stream, r.lease_host, r.lease_pid, r.lease_process_start, r.lease_instance, r.lease_expires_at, r.lease_released FROM runs r
      JOIN streams s ON s.tenant = r.tenant AND s.store = r.store AND s.id = r.stream WHERE r.tenant = ? AND r.store = ? AND s.terminal IS NULL AND r.lease_instance IS NOT NULL`),
    setLease: q(
      "UPDATE runs SET lease_host = ?, lease_pid = ?, lease_process_start = ?, lease_instance = ?, lease_expires_at = ?, lease_released = ? WHERE tenant = ? AND store = ? AND stream = ?",
    ),
    gate: q(
      "SELECT min_writer, min_reader, maintenance_generation, maintenance_fenced FROM stores WHERE tenant = ? AND store = ?",
    ),
    setMaintenance: q(
      "UPDATE stores SET maintenance_generation = ?, maintenance_fenced = ? WHERE tenant = ? AND store = ?",
    ),
    setMinimums: q(
      "UPDATE stores SET min_writer = max(min_writer, ?), min_reader = max(min_reader, ?) WHERE tenant = ? AND store = ?",
    ),
    newStream: q(
      "INSERT INTO streams VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM streams WHERE tenant = ? AND store = ?), ?, ?, ?, 0, ?, NULL, NULL) RETURNING id",
    ),
    fence: q("UPDATE streams SET fence = ? WHERE tenant = ? AND store = ? AND id = ?"),
    head: q(
      "UPDATE streams SET head = ?, head_hash = ?, terminal = ?, terminal_hash = ? WHERE tenant = ? AND store = ? AND id = ?",
    ),
    intent: q("SELECT seq FROM intents WHERE tenant = ? AND store = ? AND stream = ? AND key = ?"),
    addIntent: q("INSERT INTO intents VALUES (?, ?, ?, ?, ?)"),
    blob: q("SELECT bytes FROM blobs WHERE tenant = ? AND store = ? AND digest = ?"),
    dropBlob: q("DELETE FROM blobs WHERE tenant = ? AND store = ? AND digest = ?"),
    streams: q("SELECT stream FROM streams WHERE tenant = ? AND store = ? ORDER BY id"),
    addBlob: q("INSERT OR IGNORE INTO blobs VALUES (?, ?, ?, ?)"),
    kindBodies: q(
      "SELECT body FROM events WHERE tenant = ? AND store = ? AND stream = ? AND kind = ? ORDER BY seq",
    ),
    producer: q(
      "SELECT id FROM producers WHERE tenant = ? AND store = ? AND part = ? AND instance IS ? AND version IS ? AND participant IS ?",
    ),
    addProducer: q(
      "INSERT INTO producers VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM producers WHERE tenant = ? AND store = ?), ?, ?, ?, ?) RETURNING id",
    ),
    context: q(
      "SELECT id FROM contexts WHERE tenant = ? AND store = ? AND conversation = ? AND correlate IS ?",
    ),
    addContext: q(
      "INSERT INTO contexts VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM contexts WHERE tenant = ? AND store = ?), ?, ?) RETURNING id",
    ),
    run: q("SELECT * FROM runs WHERE tenant = ? AND store = ? AND run = ?"),
    runOf: q(
      "SELECT conversation, correlate FROM runs WHERE tenant = ? AND store = ? AND stream = ?",
    ),
    addRun: q(
      "INSERT INTO runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL)",
    ),
    addEvent: q(
      "INSERT INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    hashAt: q("SELECT hash FROM events WHERE tenant = ? AND store = ? AND stream = ? AND seq = ?"),
    events:
      q(`SELECT e.*, p.part, p.instance, p.version, p.participant, c.conversation AS c_conversation, c.correlate AS c_correlate
      FROM events e JOIN producers p ON p.tenant = e.tenant AND p.store = e.store AND p.id = e.producer
      LEFT JOIN contexts c ON c.tenant = e.tenant AND c.store = e.store AND c.id = e.context
      WHERE e.tenant = ? AND e.store = ? AND e.stream = ? AND e.seq > ? AND e.seq <= ? ORDER BY e.seq`),
  };
  const Q = [tenant, storeId] as const;
  const allStreams = () =>
    (S.streams.all(...Q) as Row[]).map((r) => JSON.parse(r.stream as string) as StreamRef);
  // A restored store holds streams written under the store it was restored from: it starts in recovery hold.
  const restoredFrom = [
    ...new Set(
      allStreams().flatMap((r) => (r.ref.scope.store === storeId ? [] : [r.ref.scope.store])),
    ),
  ];
  // A restored store's own control streams are keyed under its StoreId, so none shares a recovered
  // stream's scope-free key; a run or recovery stream is keyed by a run id, which never repeats (T84).
  const keyOf = (s: StreamRef): string =>
    restoredFrom.length > 0 && s.kind === "control" && s.ref.scope.store === storeId
      ? `store/${storeId}/${streamKey(s)}`
      : streamKey(s);
  const streamRow = (s: StreamRef): Row | undefined =>
    S.stream.get(...Q, keyOf(s)) as Row | undefined;
  const ownSystem = keyOf(systemStream(c.scope));
  const changeOf = (payload: unknown): string =>
    (payload as { readonly change?: { readonly kind?: unknown } } | null)?.change?.kind as string;
  /**
   * The recovery hold's own lane: a group on this store's system stream of the hold's records only
   * (T84), or a group of a restore's custody facts only, on its own control streams other than the
   * system stream, with no erasure, blob, lease or close (T94m.3).
   */
  const holdLane = ({ writes, blobs, erase }: CommitRequest): boolean =>
    writes.length > 0 &&
    (writes.every(
      (w) =>
        keyOf(w.stream) === ownSystem &&
        w.records.every((r) => r.kind === HOLD_KIND && HOLD_CHANGES.includes(changeOf(r.payload))),
    ) ||
      (blobs.length === 0 &&
        !erase?.length &&
        writes.every(
          (w) =>
            w.stream.kind === "control" &&
            w.stream.ref.scope.store === storeId &&
            keyOf(w.stream) !== ownSystem &&
            !w.lease &&
            !w.closes &&
            w.records.length > 0 &&
            w.records.every((r) => r.kind === RESTORE_KIND),
        )));
  // The hold lasts until the operator's recorded release, read from the records, never a stored flag.
  const releasedOnDisk = (): boolean => {
    const row = S.stream.get(...Q, ownSystem) as Row | undefined;
    return (
      row !== undefined &&
      (S.kindBodies.all(...Q, row.id as number, HOLD_KIND) as Row[]).some(
        (r) => changeOf(JSON.parse(r.body as string)) === "recovery_release",
      )
    );
  };
  let released = restoredFrom.length > 0 && releasedOnDisk();
  const held = (): boolean => restoredFrom.length > 0 && !released;
  const leaseOf = (row: Row | undefined): LeaseRecord | undefined =>
    row?.lease_instance == null
      ? undefined
      : {
          holder: {
            host: row.lease_host,
            pid: row.lease_pid,
            processStart: row.lease_process_start,
            instance: row.lease_instance,
          } as LeaseRecord["holder"],
          expiresAt: row.lease_expires_at as number,
          released: row.lease_released === 1,
        };
  const stateOf = (s: StreamRef, row = streamRow(s)): StreamState => {
    const lease = leaseOf(row);
    return {
      head:
        row && (row.head as number) > 0
          ? ({ kind: "committed", seq: row.head, hash: row.head_hash } as Head)
          : emptyHead(s),
      fence: (row?.fence as number | undefined) ?? 1,
      ...(row?.terminal != null
        ? { terminal: { seq: row.terminal as number, hash: row.terminal_hash as Digest } }
        : {}),
      ...(lease ? { lease } : {}),
    };
  };
  const writeLease = (stream: number, l: LeaseRecord) =>
    S.setLease.run(
      l.holder.host,
      l.holder.pid,
      l.holder.processStart,
      l.holder.instance,
      l.expiresAt,
      l.released ? 1 : 0,
      ...Q,
      stream,
    );
  const gate = () => {
    const g = S.gate.get(...Q) as Row;
    return {
      minWriter: g.min_writer as number,
      minReader: g.min_reader as number,
      maintenance: {
        generation: g.maintenance_generation as number,
        fenced: g.maintenance_fenced === 1,
      } as MaintenanceState,
    };
  };
  /** Why this store code may not write now, if it may not: below the store's minimum writer version, or fenced out by maintenance. */
  const writeBlock = (m?: MaintenanceState, lane = false): string | undefined => {
    if (held() && !lane) {
      return "recovery_hold";
    }
    const g = gate();
    if (writer < g.minWriter) {
      return "writer_below_minimum";
    }
    if (!m) {
      return g.maintenance.fenced ? "store_maintenance" : undefined;
    }
    const next = movesMaintenance(g.maintenance, m);
    return typeof next === "string" ? next : undefined;
  };
  const ensureStream = (s: StreamRef, row = streamRow(s)): number =>
    row
      ? (row.id as number)
      : (S.newStream.get(...Q, ...Q, keyOf(s), JSON.stringify(s), 1, emptyHead(s).hash)
          ?.id as number);
  const intern = (
    find: { get(...a: SQLInputValue[]): unknown },
    add: { get(...a: SQLInputValue[]): unknown },
    values: SQLInputValue[],
  ): number =>
    ((find.get(...Q, ...values) as Row | undefined)?.id as number | undefined) ??
    ((add.get(...Q, ...Q, ...values) as Row).id as number);
  const rollback = (outcome: CommitOutcome): CommitOutcome => (db.exec("ROLLBACK"), outcome);

  const schemaRef = (n: number) => ({
    id: `heniochos/ledger/sqlite-store@${n}`,
    digest: unwrap(digest(`heniochos/ledger/sqlite-store@${n}`), PART),
  });
  const descriptor = (): StoreDescriptor => {
    const now = settings();
    const g = gate();
    const { mode, durableCommit } = durabilityOf(now, process.platform);
    return {
      store: storeId,
      epoch: storeEpoch,
      createdAt,
      recoveryHold: held(),
      profile: ref("heniochos/ledger/sqlite-store@1", { schema: SQLITE_SCHEMA_VERSION }),
      capabilities: {
        atomicFencedAppend: true,
        multiStreamAtomicCommit: true,
        conditionalControlAppend: true,
        durableOperationDedupe: true,
        uniqueEffectSlot: true,
        atomicCursorPosting: true,
        durableCommit,
        durability: { mode, evidence: ref("heniochos/ledger/sqlite-settings@1", now) },
        limits: { ...SQLITE_JOURNAL_LIMITS, ...c.limits },
        migration: {
          mode: "maintenance-fence-drain",
          minWriter: schemaRef(g.minWriter),
          minReader: schemaRef(g.minReader),
        },
        content: { inline: true },
      },
    } as StoreDescriptor;
  };

  async function* read(
    stream: StreamRef,
    range: { readonly after?: number; readonly until?: number } = {},
  ): AsyncGenerator<EventEnvelope> {
    const row = streamRow(stream);
    if (!row) {
      return;
    }
    const id = row.id as number;
    // Each record carries the stream as it was first written; `previous` is derived from the prior row (R2 §3.5).
    const stored = JSON.parse(row.stream as string) as StreamRef;
    const after = range.after ?? 0;
    const run = S.runOf.get(...Q, id) as Row | undefined;
    let previous = (
      after === 0
        ? emptyHead(stored).hash
        : (S.hashAt.get(...Q, id, after) as Row | undefined)?.hash
    ) as Digest;
    for (const e of S.events.all(
      ...Q,
      id,
      after,
      range.until ?? Number.MAX_SAFE_INTEGER,
    ) as Row[]) {
      const conversation = (e.c_conversation ?? run?.conversation) as string;
      const correlate = (e.context == null ? run?.correlate : e.c_correlate) as string | null;
      const producer = {
        part: e.part,
        ...(e.instance != null ? { instance: e.instance } : {}),
        ...(e.version != null ? { version: e.version } : {}),
        ...(e.participant != null ? { participant: e.participant } : {}),
      };
      const scope = {
        conversation,
        ...Object.fromEntries(
          (["turn", "step", "effect"] as const).filter((k) => e[k] != null).map((k) => [k, e[k]]),
        ),
        ...(e.child_run != null ? { childRun: e.child_run } : {}),
      };
      const envelope = {
        schema: { id: e.schema_id, digest: e.schema_digest },
        kind: e.kind,
        stream: stored,
        seq: e.seq,
        commit: e.commit_id,
        at: e.at,
        producer,
        scope,
        ...(correlate != null ? { correlate: JSON.parse(correlate) as unknown } : {}),
        causes: JSON.parse(e.causes as string) as unknown,
        evidence: JSON.parse(e.evidence as string) as unknown,
        attrs: JSON.parse(e.attrs as string) as unknown,
        payload: JSON.parse(e.body as string) as unknown,
        previous,
        hash: e.hash,
      };
      previous = e.hash as Digest;
      yield deepFreeze(structuredClone(envelope)) as unknown as EventEnvelope;
    }
  }

  const store: SqliteStore = {
    scope,
    restoredFrom,
    describe: descriptor,
    streams: async () => allStreams(),
    settings,
    state: async (stream) => stateOf(stream),
    read,
    async intent(stream, key) {
      const row = streamRow(stream);
      const seq = row
        ? ((S.intent.get(...Q, row.id as number, key) as Row | undefined)?.seq as
            number | undefined)
        : undefined;
      if (seq === undefined) {
        return undefined;
      }
      for await (const e of read(stream, { after: seq - 1, until: seq })) {
        return e;
      }
      return undefined;
    },
    async blob(d) {
      const bytes = (S.blob.get(...Q, d) as Row | undefined)?.bytes;
      return bytes instanceof Uint8Array ? bytes : undefined;
    },
    async commit(request) {
      try {
        db.exec("BEGIN IMMEDIATE");
      } catch (e) {
        return { kind: "unavailable", cause: busy(e) ? "store_busy" : "store_error" };
      }
      try {
        const lane = !request.maintenance && !request.migration && holdLane(request);
        const blocked = writeBlock(request.maintenance, lane);
        if (blocked) {
          return rollback({ kind: "refused", code: blocked });
        }
        const step = request.migration;
        if (step) {
          const g = gate();
          const known = steps[step.version - 1];
          if (
            known?.change !== step.change ||
            known.minWriter !== step.minWriter ||
            known.minReader !== step.minReader ||
            step.version !== Number(pragma("user_version")) + 1
          ) {
            return rollback({ kind: "refused", code: "migration_out_of_order" });
          }
          // A step that raises a minimum excludes an admitted older writer, so it runs only under the held maintenance fence.
          if (
            (step.minWriter > g.minWriter || step.minReader > g.minReader) &&
            !(request.maintenance?.fenced && g.maintenance.fenced)
          ) {
            return rollback({ kind: "refused", code: "maintenance_fence_required" });
          }
        }
        // Check every write against the committed state before anything is written, in the memory store's order.
        const rows = request.writes.map((w) => streamRow(w.stream));
        for (const [index, w] of request.writes.entries()) {
          const { head, fence, terminal, lease } = stateOf(w.stream, rows[index]);
          if (fence > w.fence) {
            return rollback({ kind: "superseded", index, current: fence });
          }
          if (terminal) {
            return rollback({ kind: "closed", index, terminal: terminal.seq });
          }
          if (head.seq !== w.expected.seq || head.hash !== w.expected.hash) {
            return rollback({ kind: "conflict", index, actual: head });
          }
          if (
            w.lease &&
            (fence !== w.lease.from || (!w.lease.force && !sameLease(lease, w.lease.expected)))
          ) {
            return rollback({ kind: "lease_changed", index });
          }
          const id = rows[index]?.id as number | undefined;
          for (const i of w.intents) {
            if (id !== undefined && S.intent.get(...Q, id, i.key)) {
              return rollback({ kind: "intent_duplicate", index, record: i.index });
            }
          }
        }
        let point = 0;
        for (const b of request.blobs) {
          deps.fault?.(point++);
          S.addBlob.run(...Q, b.digest, b.bytes);
        }
        for (const d of request.erase ?? []) {
          S.dropBlob.run(...Q, d);
        }
        const heads: Head[] = [];
        for (const [index, w] of request.writes.entries()) {
          const id = ensureStream(w.stream, rows[index]);
          const first = w.records[0];
          if (w.stream.kind === "run" && w.expected.seq === 0 && first) {
            const p = (first.kind === "ledger.run.created" ? first.payload : {}) as {
              principal?: string;
              participantClass?: string;
            };
            const now = settings();
            S.addRun.run(
              ...Q,
              w.stream.ref.run,
              id,
              first.scope.conversation,
              p.principal ?? null,
              p.participantClass ?? null,
              json(first.correlate),
              now.sqliteVersion,
              now.journalMode,
              now.synchronous,
              now.fullfsync ? 1 : 0,
              now.durability,
            );
          }
          const run = S.runOf.get(...Q, id) as Row | undefined;
          for (const r of w.records) {
            deps.fault?.(point++);
            const own =
              run?.conversation === r.scope.conversation && run.correlate === json(r.correlate);
            const context = own
              ? null
              : intern(S.context, S.addContext, [r.scope.conversation, json(r.correlate)]);
            const producer = intern(S.producer, S.addProducer, [
              r.producer.part,
              r.producer.instance ?? null,
              r.producer.version ?? null,
              r.producer.participant ?? null,
            ]);
            const s = r.scope;
            S.addEvent.run(
              ...Q,
              id,
              r.seq,
              r.kind,
              r.schema.id,
              r.schema.digest,
              r.commit,
              r.at,
              producer,
              context,
              s.turn ?? null,
              s.step ?? null,
              s.effect ?? null,
              s.childRun ?? null,
              JSON.stringify(r.causes),
              JSON.stringify(r.evidence),
              JSON.stringify(r.attrs),
              JSON.stringify(r.payload),
              r.hash,
            );
          }
          for (const i of w.intents) {
            S.addIntent.run(...Q, id, i.key, (w.records[i.index] as EventEnvelope).seq);
          }
          if (w.lease) {
            S.fence.run(w.fence, ...Q, id);
            writeLease(id, {
              holder: w.lease.holder,
              expiresAt: clock.now() + w.lease.leaseMs,
              released: false,
            });
          }
          const last = w.records.at(-1);
          const head = last
            ? ({ kind: "committed", seq: last.seq, hash: last.hash } as Head)
            : w.expected;
          S.head.run(
            head.seq,
            head.hash,
            w.closes && last ? last.seq : null,
            w.closes && last ? last.hash : null,
            ...Q,
            id,
          );
          heads.push(head);
        }
        if (request.maintenance) {
          S.setMaintenance.run(
            request.maintenance.generation,
            request.maintenance.fenced ? 1 : 0,
            ...Q,
          );
        }
        if (step) {
          db.exec(step.change);
          db.exec(`PRAGMA user_version=${step.version}`);
          S.setMinimums.run(step.minWriter, step.minReader, ...Q);
        }
        db.exec("COMMIT");
        // Only the hold's own release record on the system stream releases it, as on disk.
        released ||=
          lane &&
          request.writes.some(
            (w) =>
              keyOf(w.stream) === ownSystem &&
              w.records.some(
                (r) => r.kind === HOLD_KIND && changeOf(r.payload) === "recovery_release",
              ),
          );
        return { kind: "committed", heads };
      } catch (e) {
        if (db.isTransaction) {
          db.exec("ROLLBACK");
        }
        return { kind: "unavailable", cause: busy(e) ? "store_busy" : "write_failed" };
      }
    },
    async raiseFence(stream, expected) {
      try {
        db.exec("BEGIN IMMEDIATE");
        const row = streamRow(stream);
        const fence = (row?.fence as number | undefined) ?? 1;
        if (fence !== expected) {
          return (db.exec("ROLLBACK"), { kind: "conflict", current: fence });
        }
        S.fence.run(expected + 1, ...Q, ensureStream(stream, row));
        db.exec("COMMIT");
        return { kind: "raised", fence: expected + 1 };
      } catch (e) {
        if (db.isTransaction) {
          db.exec("ROLLBACK");
        }
        throw new HeniochosError(
          busy(e) ? "ledger/store_busy" : "ledger/store_error",
          "the fence was not raised: the store is unavailable",
          { retryable: busy(e), cause: e },
        );
      }
    },
    now: () => clock.now(),
    async keep(stream, request) {
      try {
        db.exec("BEGIN IMMEDIATE");
      } catch (e) {
        return { kind: "refused", code: busy(e) ? "store_busy" : "store_error" };
      }
      try {
        const blocked = writeBlock();
        if (blocked) {
          return (db.exec("ROLLBACK"), { kind: "refused", code: blocked });
        }
        const row = streamRow(stream);
        const { fence, lease } = stateOf(stream, row);
        const release = "release" in request;
        if (
          !row ||
          !lease ||
          fence !== request.fence ||
          lease.holder.instance !== request.instance ||
          (lease.released && !release)
        ) {
          return (db.exec("ROLLBACK"), { kind: "superseded", current: fence });
        }
        const kept = {
          ...lease,
          ...(release ? { released: true } : { expiresAt: clock.now() + request.leaseMs }),
        };
        writeLease(row.id as number, kept);
        db.exec("COMMIT");
        return { kind: "kept", lease: kept };
      } catch (e) {
        if (db.isTransaction) {
          db.exec("ROLLBACK");
        }
        return { kind: "refused", code: busy(e) ? "store_busy" : "store_error" };
      }
    },
    leases: async () =>
      (S.leases.all(...Q) as Row[]).map((r) => ({
        stream: JSON.parse(r.stream as string) as StreamRef,
        lease: leaseOf(r) as LeaseRecord,
      })),
    maintenance: async () => gate().maintenance,
    versions() {
      const g = gate();
      const schema = Number(pragma("user_version"));
      return {
        current: { schema, minWriter: g.minWriter, minReader: g.minReader, writer },
        pending: steps.filter((m) => m.version > schema),
      };
    },
    runMetadata(run) {
      if (
        run.scope.tenant !== tenant ||
        run.scope.store !== storeId ||
        run.scope.storeEpoch !== storeEpoch ||
        run.scope.deployment !== deployment
      ) {
        return undefined;
      }
      const r = S.run.get(...Q, run.run) as Row | undefined;
      if (!r) {
        return undefined;
      }
      return deepFreeze({
        run: r.run as string,
        conversation: r.conversation as string,
        ...(r.principal != null ? { principal: r.principal as string } : {}),
        ...(r.participant_class != null ? { participantClass: r.participant_class as string } : {}),
        ...(r.correlate != null
          ? { correlate: JSON.parse(r.correlate as string) as EventEnvelope["correlate"] }
          : {}),
        settings: {
          sqliteVersion: r.sqlite_version as string,
          journalMode: r.journal_mode as string,
          synchronous: r.synchronous as SqliteSettings["synchronous"],
          fullfsync: r.fullfsync === 1,
          durability: r.durability as SqliteSettings["durability"],
        },
      });
    },
    close: () => db.close(),
  };
  return store;
}

/** The tables every row is qualified in by (tenant, store), rebound together by a restore. */
const QUALIFIED_TABLES = [
  "stores",
  "producers",
  "contexts",
  "streams",
  "runs",
  "events",
  "intents",
  "blobs",
] as const;
/**
 * Restores the store backed up at `config.backup` into a fresh file at `config.path` under
 * `config.scope`, whose StoreId must be new (REQ-ARCH-928, REQ-PLAT-306; L5 §4.3). Every recovered
 * record keeps its bytes, positions and head hashes, so each recovered stream still names its origin
 * store and the opened store starts in recovery hold. The copy is made in a temporary file and only
 * renamed into place once rebound, so a failure at any step leaves no store at `config.path`.
 * `deps.fault` is called before each step (1: rebind, 2: rename) for the crash tests.
 */
export function restoreSqliteStore(
  config: { readonly backup: string; readonly path: string; readonly scope: StoreScope },
  deps: { readonly fault?: (step: number) => void } = {},
): void {
  const { tenant, deployment, store: storeId, storeEpoch } = config.scope;
  if (existsSync(config.path)) {
    throw refuse("restore_target_exists", "a restore writes a fresh store, never over one", [
      "config",
      "path",
    ]);
  }
  const tmp = `${config.path}.restoring`;
  rmSync(tmp, { force: true });
  try {
    const source = new DatabaseSync(config.backup, { readOnly: true });
    let from: Row | undefined;
    try {
      const rows = source.prepare("SELECT * FROM stores").all() as Row[];
      from = rows.length === 1 ? rows[0] : undefined;
      if (from?.tenant !== tenant || from.deployment !== deployment || from.store === storeId) {
        throw refuse(
          "restore_scope_invalid",
          "a restore keeps the backup's deployment and tenant and mints a new StoreId",
          ["config", "scope"],
        );
      }
      source.prepare("VACUUM INTO ?").run(tmp);
    } finally {
      source.close();
    }
    deps.fault?.(1);
    const db = new DatabaseSync(tmp, { enableForeignKeyConstraints: true });
    try {
      // The copy is rebound in rollback-journal mode, so the rename moves one file; the store reopens it in WAL.
      db.exec("PRAGMA journal_mode=DELETE; BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON;");
      for (const t of QUALIFIED_TABLES) {
        db.prepare(`UPDATE ${t} SET store = ? WHERE tenant = ? AND store = ?`).run(
          storeId,
          tenant,
          from.store as string,
        );
      }
      db.prepare("UPDATE stores SET epoch = ? WHERE tenant = ? AND store = ?").run(
        storeEpoch,
        tenant,
        storeId,
      );
      db.exec("COMMIT");
    } finally {
      db.close();
    }
    deps.fault?.(2);
    renameSync(tmp, config.path);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e instanceof RefusedError
      ? e
      : refuse("restore_failed", "the backup could not be restored", ["config", "backup"]);
  }
}

const PROJECTION_SCHEMA = `
CREATE TABLE IF NOT EXISTS projections (projection TEXT PRIMARY KEY, schema_version INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS projection_cursors (projection TEXT NOT NULL, run TEXT NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY (projection, run)) STRICT;
CREATE TABLE IF NOT EXISTS projection_rows (projection TEXT NOT NULL, run TEXT NOT NULL, key TEXT NOT NULL, seq INTEGER NOT NULL, row TEXT NOT NULL, PRIMARY KEY (projection, run, key)) STRICT;
CREATE TABLE IF NOT EXISTS projection_stores (projection TEXT PRIMARY KEY, store TEXT NOT NULL) STRICT;
`;
/**
 * The durable projection store (SD-069; ADR-156): a projector's rows and per-run cursors in their own
 * SQLite file beside the ledger's, opened with the ledger's durable settings (WAL, FULL, fullfsync).
 * A projection is rebuilt, never migrated, so this file has no schema steps and never touches the
 * store's numbered migration list. Each `apply` is one `BEGIN IMMEDIATE` transaction.
 */
export function openSqliteProjectionStore(config: {
  readonly path: string;
  readonly busyTimeoutMs?: number;
}): ProjectionStore & { close(): void } {
  let db: DatabaseSync;
  let open = true;
  try {
    db = new DatabaseSync(config.path, {
      timeout: config.busyTimeoutMs ?? DEFAULT_BUSY_TIMEOUT_MS,
    });
    db.exec(
      `PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA fullfsync=ON; ${PROJECTION_SCHEMA}`,
    );
  } catch {
    throw refuse("store_open_failed", "the projection database could not be opened", [
      "config",
      "path",
    ]);
  }
  const tx = <T>(f: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const out = f();
      db.exec("COMMIT");
      return out;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  const cursor = (p: string, run: string): number =>
    Number(
      db.prepare("SELECT seq FROM projection_cursors WHERE projection = ? AND run = ?").get(p, run)
        ?.seq ?? 0,
    );
  const setVersion = (p: string, v: number) =>
    db
      .prepare(
        "INSERT INTO projections (projection, schema_version) VALUES (?, ?) ON CONFLICT (projection) DO UPDATE SET schema_version = excluded.schema_version",
      )
      .run(p, v);
  return {
    schema: async (p) =>
      db.prepare("SELECT schema_version AS v FROM projections WHERE projection = ?").get(p)?.v as
        number | undefined,
    cursor: async (p, run) => cursor(p, run),
    bound: async (p) =>
      db.prepare("SELECT store FROM projection_stores WHERE projection = ?").get(p)?.store as
        string | undefined,
    async bind(p, store) {
      db.prepare(
        "INSERT INTO projection_stores (projection, store) VALUES (?, ?) ON CONFLICT (projection) DO UPDATE SET store = excluded.store",
      ).run(p, store);
    },
    async rows(p, run) {
      const all = (
        run === undefined
          ? db
              .prepare(
                "SELECT run, key, seq, row FROM projection_rows WHERE projection = ? ORDER BY run, key",
              )
              .all(p)
          : db
              .prepare(
                "SELECT run, key, seq, row FROM projection_rows WHERE projection = ? AND run = ? ORDER BY key",
              )
              .all(p, run)
      ) as { run: string; key: string; seq: number; row: string }[];
      return all.map((r): StoredRow => ({
        run: String(r.run),
        key: String(r.key),
        seq: Number(r.seq),
        row: JSON.parse(String(r.row)) as JsonValue,
      }));
    },
    async apply(p, version, run, seq, rows) {
      const texts = rows.map((r) => [r.key, unwrap(canonicalize(r.row), PART)] as const);
      return tx(() => {
        if (seq <= cursor(p, run)) {
          return false;
        }
        for (const [key, text] of texts) {
          db.prepare(
            "INSERT INTO projection_rows (projection, run, key, seq, row) VALUES (?, ?, ?, ?, ?) ON CONFLICT (projection, run, key) DO UPDATE SET seq = excluded.seq, row = excluded.row",
          ).run(p, run, key, seq, text);
        }
        db.prepare(
          "INSERT INTO projection_cursors (projection, run, seq) VALUES (?, ?, ?) ON CONFLICT (projection, run) DO UPDATE SET seq = excluded.seq",
        ).run(p, run, seq);
        setVersion(p, version);
        return true;
      });
    },
    async clear(p, version) {
      tx(() => {
        db.prepare("DELETE FROM projection_rows WHERE projection = ?").run(p);
        db.prepare("DELETE FROM projection_cursors WHERE projection = ?").run(p);
        setVersion(p, version);
      });
    },
    close: () => void (open && ((open = false), db.close())),
  };
}
