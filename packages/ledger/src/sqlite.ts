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
 */
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { type AmbientDeps, type Digest, type EventEnvelope, type Head, HeniochosError, type ImmutableRef, type RunRef, RefusedError, type StoreScope, type StreamRef, ambient, digest, refusal, unwrap, validateConfig } from "@heniochos/contracts";
import type { JournalLimits, StoreCapabilities, StoreDescriptor } from "@heniochos/contracts/run";
import { type CommitOutcome, type StoreAdapter, type StreamState, emptyHead, streamKey } from "./store.js";

const PART = "ledger";
/** The physical schema's version, in `PRAGMA user_version`; a newer file is refused (forward-only migrations, R2 §7.5). */
export const SQLITE_SCHEMA_VERSION = 1;
/** The default busy timeout: how long a writer waits for another process's write lock before `store_busy`. */
export const DEFAULT_BUSY_TIMEOUT_MS = 5000;
/** The SQLite store's per-group limits, equal to the memory store's so both stores take the same groups. */
export const SQLITE_JOURNAL_LIMITS: JournalLimits = { maxEventsPerGroup: 64, maxMetadataBytesPerGroup: 262_144, maxEncryptedContentBytesPerGroup: 16_777_216, maxRecordBytes: 65_536 } as JournalLimits;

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
  /** The connection's settings, read back now. */
  settings(): SqliteSettings;
  /** A run's row in this store, or undefined. */
  runMetadata(run: RunRef): SqliteRunMetadata | undefined;
  close(): void;
}

/**
 * The durability a read-back gives on `platform` (REQ-PLAT-303): its mode, and whether it is a durable
 * profile, which needs WAL, FULL or EXTRA, foreign keys, and on macOS `fullfsync`.
 */
export function durabilityOf(s: SqliteSettings, platform: string): { readonly mode: StoreCapabilities["durability"]["mode"]; readonly durableCommit: boolean } {
  const full = s.synchronous === "FULL" || s.synchronous === "EXTRA";
  const darwin = platform === "darwin";
  return { mode: !full ? "sqlite-wal-normal" : darwin && s.fullfsync ? "sqlite-wal-full-fullfsync" : "sqlite-wal-full", durableCommit: s.journalMode === "wal" && full && s.foreignKeys && (!darwin || s.fullfsync) };
}

const ID = { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" };
const LIMIT = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["scope", "path"],
  properties: {
    scope: { type: "object", additionalProperties: false, required: ["deployment", "tenant", "store", "storeEpoch"], properties: { deployment: ID, tenant: ID, store: ID, storeEpoch: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER } } },
    path: { type: "string", minLength: 1, maxLength: 4096 },
    durability: { enum: ["durable", "process"] },
    deployment: { type: "object", additionalProperties: false, properties: { processDurability: { type: "boolean" } } },
    busyTimeoutMs: { type: "integer", minimum: 1, maximum: 60_000 },
    limits: { type: "object", additionalProperties: false, properties: { maxEventsPerGroup: LIMIT, maxMetadataBytesPerGroup: LIMIT, maxEncryptedContentBytesPerGroup: LIMIT, maxRecordBytes: LIMIT } },
  },
} as const;

// Every table is qualified by (tenant, store), and every reference is a composite foreign key under them (REQ-PLAT-501).
const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (tenant TEXT NOT NULL, store TEXT NOT NULL, deployment TEXT NOT NULL, epoch INTEGER NOT NULL, created_at TEXT NOT NULL,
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
const SYNCHRONOUS = ["OFF", "NORMAL", "FULL", "EXTRA"] as const;
type Row = Record<string, SQLInputValue>;
const refuse = (code: string, why: string, path: readonly (string | number)[] = []): RefusedError => new RefusedError(PART, refusal(code, why, path));
const json = (v: unknown): string | null => (v === undefined ? null : JSON.stringify(v));
const deepFreeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null && !Object.isFrozen(v)) for (const x of Object.values(Object.freeze(v))) deepFreeze(x);
  return v;
};
const busy = (e: unknown): boolean => ((e as { errcode?: number } | null)?.errcode ?? 0) % 256 === 5;
const ref = (id: string, value: unknown): ImmutableRef => ({ schema: { id, digest: unwrap(digest(id), PART) }, digest: unwrap(digest(value), PART) }) as ImmutableRef;

/** Opens (creating when absent) the SQLite store of `config.scope` at `config.path`. */
export function openSqliteStore(config: SqliteStoreConfig, deps: SqliteStoreDeps = {}): SqliteStore {
  const c = validateConfig<SqliteStoreConfig>(PART, CONFIG_SCHEMA, config);
  const durability = c.durability ?? "durable";
  if (durability === "process" && c.deployment?.processDurability !== true) throw refuse("process_durability_not_configured", "durability 'process' (synchronous=NORMAL) is allowed only where the deployment grants it", ["config", "durability"]);
  const busyTimeoutMs = c.busyTimeoutMs ?? DEFAULT_BUSY_TIMEOUT_MS;
  const { tenant, store: storeId, deployment, storeEpoch } = c.scope;
  const scope = c.scope;
  let db: DatabaseSync;
  try {
    db = new DatabaseSync(c.path, { timeout: busyTimeoutMs, enableForeignKeyConstraints: true });
  } catch {
    throw refuse("store_open_failed", "the database file could not be opened", ["config", "path"]);
  }
  const pragma = (name: string): unknown => Object.values(db.prepare(`PRAGMA ${name}`).get() ?? {})[0];
  const settings = (): SqliteSettings => ({
    sqliteVersion: String(db.prepare("SELECT sqlite_version() AS v").get()?.["v"]),
    journalMode: String(pragma("journal_mode")),
    synchronous: SYNCHRONOUS[Number(pragma("synchronous"))] ?? "OFF",
    fullfsync: pragma("fullfsync") === 1,
    foreignKeys: pragma("foreign_keys") === 1,
    busyTimeoutMs: Number(pragma("busy_timeout")),
    durability,
  });
  let createdAt: string;
  try {
    db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=${durability === "process" ? "NORMAL" : "FULL"}; PRAGMA fullfsync=ON; PRAGMA foreign_keys=ON;`);
    const opened = settings();
    // A store opens only with settings a durability mode describes; anything else would claim a mode it lacks.
    if (opened.journalMode !== "wal" || opened.synchronous === "OFF" || !opened.foreignKeys) throw refuse("store_settings_unmet", "the database did not open with WAL, a synchronous level and foreign keys", ["config", "path"]);
    db.exec("BEGIN IMMEDIATE");
    try {
      const version = Number(pragma("user_version"));
      if (version > SQLITE_SCHEMA_VERSION) throw refuse("store_schema_newer", "the database was written by a newer store schema", ["config", "path"]);
      db.exec(SCHEMA);
      db.exec(`PRAGMA user_version=${SQLITE_SCHEMA_VERSION}`);
      db.prepare("INSERT OR IGNORE INTO stores VALUES (?, ?, ?, ?, ?)").run(tenant, storeId, deployment, storeEpoch, new Date(ambient(deps).clock.now()).toISOString());
      const rows = db.prepare("SELECT * FROM stores").all() as Row[];
      // One file is one StoreScope: a file of another tenant, store, epoch or deployment is never opened as this one.
      if (rows.length !== 1 || rows[0]?.["tenant"] !== tenant || rows[0]?.["store"] !== storeId || rows[0]?.["epoch"] !== storeEpoch || rows[0]?.["deployment"] !== deployment) {
        throw refuse("store_scope_mismatch", "the database holds another store scope", ["config", "scope"]);
      }
      createdAt = String(rows[0]?.["created_at"]);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    db.close();
    throw e instanceof RefusedError ? e : refuse(busy(e) ? "store_busy" : "store_open_failed", "the database could not be prepared", ["config", "path"]);
  }

  const q = (sql: string) => db.prepare(sql);
  const S = {
    stream: q("SELECT * FROM streams WHERE tenant = ? AND store = ? AND ref = ?"),
    newStream: q("INSERT INTO streams VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM streams WHERE tenant = ? AND store = ?), ?, ?, ?, 0, ?, NULL, NULL) RETURNING id"),
    fence: q("UPDATE streams SET fence = ? WHERE tenant = ? AND store = ? AND id = ?"),
    head: q("UPDATE streams SET head = ?, head_hash = ?, terminal = ?, terminal_hash = ? WHERE tenant = ? AND store = ? AND id = ?"),
    intent: q("SELECT seq FROM intents WHERE tenant = ? AND store = ? AND stream = ? AND key = ?"),
    addIntent: q("INSERT INTO intents VALUES (?, ?, ?, ?, ?)"),
    blob: q("SELECT bytes FROM blobs WHERE tenant = ? AND store = ? AND digest = ?"),
    addBlob: q("INSERT OR IGNORE INTO blobs VALUES (?, ?, ?, ?)"),
    producer: q("SELECT id FROM producers WHERE tenant = ? AND store = ? AND part = ? AND instance IS ? AND version IS ? AND participant IS ?"),
    addProducer: q("INSERT INTO producers VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM producers WHERE tenant = ? AND store = ?), ?, ?, ?, ?) RETURNING id"),
    context: q("SELECT id FROM contexts WHERE tenant = ? AND store = ? AND conversation = ? AND correlate IS ?"),
    addContext: q("INSERT INTO contexts VALUES (?, ?, (SELECT ifnull(max(id), 0) + 1 FROM contexts WHERE tenant = ? AND store = ?), ?, ?) RETURNING id"),
    run: q("SELECT * FROM runs WHERE tenant = ? AND store = ? AND run = ?"),
    runOf: q("SELECT conversation, correlate FROM runs WHERE tenant = ? AND store = ? AND stream = ?"),
    addRun: q("INSERT INTO runs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    addEvent: q("INSERT INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
    hashAt: q("SELECT hash FROM events WHERE tenant = ? AND store = ? AND stream = ? AND seq = ?"),
    events: q(`SELECT e.*, p.part, p.instance, p.version, p.participant, c.conversation AS c_conversation, c.correlate AS c_correlate
      FROM events e JOIN producers p ON p.tenant = e.tenant AND p.store = e.store AND p.id = e.producer
      LEFT JOIN contexts c ON c.tenant = e.tenant AND c.store = e.store AND c.id = e.context
      WHERE e.tenant = ? AND e.store = ? AND e.stream = ? AND e.seq > ? AND e.seq <= ? ORDER BY e.seq`),
  };
  const Q = [tenant, storeId] as const;
  const streamRow = (s: StreamRef): Row | undefined => S.stream.get(...Q, streamKey(s)) as Row | undefined;
  const stateOf = (s: StreamRef, row = streamRow(s)): StreamState => ({
    head: row && (row["head"] as number) > 0 ? ({ kind: "committed", seq: row["head"], hash: row["head_hash"] } as Head) : emptyHead(s),
    fence: (row?.["fence"] as number | undefined) ?? 1,
    ...(row?.["terminal"] != null ? { terminal: { seq: row["terminal"] as number, hash: row["terminal_hash"] as Digest } } : {}),
  });
  const ensureStream = (s: StreamRef, row = streamRow(s)): number => (row ? (row["id"] as number) : (S.newStream.get(...Q, ...Q, streamKey(s), JSON.stringify(s), 1, emptyHead(s).hash)?.["id"] as number));
  const intern = (find: { get(...a: SQLInputValue[]): unknown }, add: { get(...a: SQLInputValue[]): unknown }, values: SQLInputValue[]): number =>
    ((find.get(...Q, ...values) as Row | undefined)?.["id"] as number | undefined) ?? ((add.get(...Q, ...Q, ...values) as Row)["id"] as number);
  const rollback = (outcome: CommitOutcome): CommitOutcome => (db.exec("ROLLBACK"), outcome);

  const descriptor = (): StoreDescriptor => {
    const now = settings();
    const { mode, durableCommit } = durabilityOf(now, process.platform);
    return {
      store: storeId,
      epoch: storeEpoch,
      createdAt,
      recoveryHold: false,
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
        migration: { mode: "maintenance-fence-drain", minWriter: { id: "heniochos/ledger@1", digest: unwrap(digest("heniochos/ledger@1"), PART) }, minReader: { id: "heniochos/ledger@1", digest: unwrap(digest("heniochos/ledger@1"), PART) } },
        content: { inline: true },
      },
    } as StoreDescriptor;
  };

  async function* read(stream: StreamRef, range: { readonly after?: number; readonly until?: number } = {}): AsyncGenerator<EventEnvelope> {
    const row = streamRow(stream);
    if (!row) return;
    const id = row["id"] as number;
    // Each record carries the stream as it was first written; `previous` is derived from the prior row (R2 §3.5).
    const stored = JSON.parse(row["stream"] as string) as StreamRef;
    const after = range.after ?? 0;
    const run = S.runOf.get(...Q, id) as Row | undefined;
    let previous = (after === 0 ? emptyHead(stored).hash : (S.hashAt.get(...Q, id, after) as Row | undefined)?.["hash"]) as Digest;
    for (const e of S.events.all(...Q, id, after, range.until ?? Number.MAX_SAFE_INTEGER) as Row[]) {
      const conversation = (e["c_conversation"] ?? run?.["conversation"]) as string;
      const correlate = (e["context"] == null ? run?.["correlate"] : e["c_correlate"]) as string | null;
      const producer = { part: e["part"], ...(e["instance"] != null ? { instance: e["instance"] } : {}), ...(e["version"] != null ? { version: e["version"] } : {}), ...(e["participant"] != null ? { participant: e["participant"] } : {}) };
      const scope = { conversation, ...Object.fromEntries((["turn", "step", "effect"] as const).filter((k) => e[k] != null).map((k) => [k, e[k]])), ...(e["child_run"] != null ? { childRun: e["child_run"] } : {}) };
      const envelope = {
        schema: { id: e["schema_id"], digest: e["schema_digest"] },
        kind: e["kind"],
        stream: stored,
        seq: e["seq"],
        commit: e["commit_id"],
        at: e["at"],
        producer,
        scope,
        ...(correlate != null ? { correlate: JSON.parse(correlate) } : {}),
        causes: JSON.parse(e["causes"] as string),
        evidence: JSON.parse(e["evidence"] as string),
        attrs: JSON.parse(e["attrs"] as string),
        payload: JSON.parse(e["body"] as string),
        previous,
        hash: e["hash"],
      };
      previous = e["hash"] as Digest;
      yield deepFreeze(structuredClone(envelope)) as unknown as EventEnvelope;
    }
  }

  const store: SqliteStore = {
    scope,
    describe: descriptor,
    settings,
    state: async (stream) => stateOf(stream),
    read,
    async intent(stream, key) {
      const row = streamRow(stream);
      const seq = row ? ((S.intent.get(...Q, row["id"] as number, key) as Row | undefined)?.["seq"] as number | undefined) : undefined;
      if (seq === undefined) return undefined;
      for await (const e of read(stream, { after: seq - 1, until: seq })) return e;
      return undefined;
    },
    async blob(d) {
      const bytes = (S.blob.get(...Q, d) as Row | undefined)?.["bytes"];
      return bytes instanceof Uint8Array ? bytes : undefined;
    },
    async commit(request) {
      try {
        db.exec("BEGIN IMMEDIATE");
      } catch (e) {
        return { kind: "unavailable", cause: busy(e) ? "store_busy" : "store_error" };
      }
      try {
        // Check every write against the committed state before anything is written, in the memory store's order.
        const rows = request.writes.map((w) => streamRow(w.stream));
        for (const [index, w] of request.writes.entries()) {
          const { head, fence, terminal } = stateOf(w.stream, rows[index]);
          if (fence > w.fence) return rollback({ kind: "superseded", index, current: fence });
          if (terminal) return rollback({ kind: "closed", index, terminal: terminal.seq });
          if (head.seq !== w.expected.seq || head.hash !== w.expected.hash) return rollback({ kind: "conflict", index, actual: head });
          const id = rows[index]?.["id"] as number | undefined;
          for (const i of w.intents) if (id !== undefined && S.intent.get(...Q, id, i.key)) return rollback({ kind: "intent_duplicate", index, record: i.index });
        }
        let point = 0;
        for (const b of request.blobs) deps.fault?.(point++), S.addBlob.run(...Q, b.digest, b.bytes);
        const heads: Head[] = [];
        for (const [index, w] of request.writes.entries()) {
          const id = ensureStream(w.stream, rows[index]);
          const first = w.records[0];
          if (w.stream.kind === "run" && w.expected.seq === 0 && first) {
            const p = (first.kind === "ledger.run.created" ? first.payload : {}) as { principal?: string; participantClass?: string };
            const now = settings();
            S.addRun.run(...Q, w.stream.ref.run, id, first.scope.conversation, p.principal ?? null, p.participantClass ?? null, json(first.correlate), now.sqliteVersion, now.journalMode, now.synchronous, now.fullfsync ? 1 : 0, now.durability);
          }
          const run = S.runOf.get(...Q, id) as Row | undefined;
          for (const r of w.records) {
            deps.fault?.(point++);
            const own = run !== undefined && run["conversation"] === r.scope.conversation && run["correlate"] === json(r.correlate);
            const context = own ? null : intern(S.context, S.addContext, [r.scope.conversation, json(r.correlate)]);
            const producer = intern(S.producer, S.addProducer, [r.producer.part, r.producer.instance ?? null, r.producer.version ?? null, r.producer.participant ?? null]);
            const s = r.scope;
            S.addEvent.run(...Q, id, r.seq, r.kind, r.schema.id, r.schema.digest, r.commit, r.at, producer, context, s.turn ?? null, s.step ?? null, s.effect ?? null, s.childRun ?? null, JSON.stringify(r.causes), JSON.stringify(r.evidence), JSON.stringify(r.attrs), JSON.stringify(r.payload), r.hash);
          }
          for (const i of w.intents) S.addIntent.run(...Q, id, i.key, (w.records[i.index] as EventEnvelope).seq);
          const last = w.records.at(-1);
          const head = last ? ({ kind: "committed", seq: last.seq, hash: last.hash } as Head) : w.expected;
          S.head.run(head.seq, head.hash, w.closes && last ? last.seq : null, w.closes && last ? last.hash : null, ...Q, id);
          heads.push(head);
        }
        db.exec("COMMIT");
        return { kind: "committed", heads };
      } catch (e) {
        if (db.isTransaction) db.exec("ROLLBACK");
        return { kind: "unavailable", cause: busy(e) ? "store_busy" : "write_failed" };
      }
    },
    async raiseFence(stream, expected) {
      try {
        db.exec("BEGIN IMMEDIATE");
        const row = streamRow(stream);
        const fence = (row?.["fence"] as number | undefined) ?? 1;
        if (fence !== expected) return (db.exec("ROLLBACK"), { kind: "conflict", current: fence });
        S.fence.run(expected + 1, ...Q, ensureStream(stream, row));
        db.exec("COMMIT");
        return { kind: "raised", fence: expected + 1 };
      } catch (e) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw new HeniochosError(busy(e) ? "ledger/store_busy" : "ledger/store_error", "the fence was not raised: the store is unavailable", { retryable: busy(e), cause: e });
      }
    },
    runMetadata(run) {
      if (run.scope.tenant !== tenant || run.scope.store !== storeId || run.scope.storeEpoch !== storeEpoch || run.scope.deployment !== deployment) return undefined;
      const r = S.run.get(...Q, run.run) as Row | undefined;
      if (!r) return undefined;
      return deepFreeze({
        run: r["run"] as string,
        conversation: r["conversation"] as string,
        ...(r["principal"] != null ? { principal: r["principal"] as string } : {}),
        ...(r["participant_class"] != null ? { participantClass: r["participant_class"] as string } : {}),
        ...(r["correlate"] != null ? { correlate: JSON.parse(r["correlate"] as string) } : {}),
        settings: { sqliteVersion: r["sqlite_version"] as string, journalMode: r["journal_mode"] as string, synchronous: r["synchronous"] as SqliteSettings["synchronous"], fullfsync: r["fullfsync"] === 1, durability: r["durability"] as SqliteSettings["durability"] },
      });
    },
    close: () => db.close(),
  };
  return store;
}
