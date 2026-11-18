// THROWAWAY R2 spike: embedded SQLite store through node:sqlite (DatabaseSync).
// Append = BEGIN IMMEDIATE; compare-and-set the run row on (fence, expected head); insert blobs; insert
// events; COMMIT. A superseded writer changes nothing.
import { DatabaseSync } from "node:sqlite";
import { statSync, existsSync } from "node:fs";

export class Superseded extends Error {}
export class Conflict extends Error {}

const SCHEMA = {
  norm: `CREATE TABLE events (run_key INTEGER NOT NULL, seq INTEGER NOT NULL, kind INTEGER NOT NULL, sv INTEGER NOT NULL,
           at INTEGER NOT NULL, fence INTEGER NOT NULL, parent INTEGER, turn INTEGER, step INTEGER, effect INTEGER,
           corr TEXT, idem INTEGER, disp INTEGER, mediation INTEGER NOT NULL, producer INTEGER NOT NULL,
           labels INTEGER NOT NULL, grp TEXT, body TEXT NOT NULL, hash BLOB, UNIQUE (run_key, seq));
         CREATE UNIQUE INDEX events_intent ON events (run_key, corr) WHERE disp = 1;`,
  full: `CREATE TABLE events (run_key INTEGER NOT NULL, seq INTEGER NOT NULL, env TEXT NOT NULL, body TEXT NOT NULL,
           hash BLOB, UNIQUE (run_key, seq));`,
  min: `CREATE TABLE events (run_id TEXT NOT NULL, seq INTEGER NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL,
          payload TEXT NOT NULL, hash BLOB, UNIQUE (run_id, seq));`,
};
const COLS = {
  norm: ["run_key", "seq", "kind", "sv", "at", "fence", "parent", "turn", "step", "effect", "corr", "idem", "disp", "mediation", "producer", "labels", "grp", "body", "hash"],
  full: ["run_key", "seq", "env", "body", "hash"],
  min: ["run_id", "seq", "kind", "at", "payload", "hash"],
};

export class SqliteStore {
  constructor(path, { sync = "FULL", layout = "norm" } = {}) {
    this.path = path;
    this.sync = sync;
    this.layout = layout;
  }
  open(create) {
    this.db = new DatabaseSync(this.path);
    const db = this.db;
    db.exec("PRAGMA journal_mode = WAL");
    db.exec(`PRAGMA synchronous = ${this.sync}`);
    db.exec("PRAGMA busy_timeout = 20000");
    if (create) {
      db.exec(`CREATE TABLE runs (run_key INTEGER PRIMARY KEY, run_id TEXT UNIQUE NOT NULL, conversation_id TEXT NOT NULL,
                 fence INTEGER NOT NULL, head INTEGER NOT NULL, head_hash BLOB, status TEXT NOT NULL, consts TEXT NOT NULL, updated_at INTEGER);
               CREATE TABLE blobs (digest TEXT PRIMARY KEY, scope TEXT NOT NULL, size INTEGER NOT NULL, enc INTEGER NOT NULL, data BLOB);
               CREATE TABLE keys (scope TEXT PRIMARY KEY, dek BLOB, mac BLOB, destroyed_at INTEGER);
               CREATE TABLE proj_search (run_key INTEGER PRIMARY KEY, status TEXT, steps INTEGER, effects INTEGER, tokens INTEGER, cost REAL, last_seq INTEGER);
               ${SCHEMA[this.layout]}`);
    }
    const cols = COLS[this.layout];
    this.insEv = db.prepare(`INSERT INTO events (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
    this.insBlob = db.prepare("INSERT OR IGNORE INTO blobs (digest, scope, size, enc, data) VALUES (?, ?, ?, ?, ?)");
    this.cas = db.prepare("UPDATE runs SET head = ?, head_hash = ?, updated_at = ? WHERE run_key = ? AND fence = ? AND head = ?");
    this.getRun = db.prepare("SELECT * FROM runs WHERE run_key = ?");
    const rk = this.layout === "min" ? "run_id" : "run_key";
    this.qRun = db.prepare(`SELECT * FROM events WHERE ${rk} = ? ORDER BY seq`);
    this.qTail = db.prepare(`SELECT * FROM events WHERE ${rk} = ? AND seq > ? ORDER BY seq`);
    this.qOne = db.prepare(`SELECT * FROM events WHERE ${rk} = ? AND seq = ?`);
    this.qBlob = db.prepare("SELECT data, enc, scope FROM blobs WHERE digest = ?");
    this.qKey = db.prepare("SELECT dek, mac, destroyed_at FROM keys WHERE scope = ?");
    this.runIds = new Map();
    return this;
  }
  settings() {
    const g = (p) => Object.values(this.db.prepare(`PRAGMA ${p}`).get())[0];
    return { engine: "sqlite", sqlite_version: this.db.prepare("select sqlite_version() v").get().v, journal_mode: g("journal_mode"), synchronous: g("synchronous"), page_size: g("page_size"), wal_autocheckpoint: g("wal_autocheckpoint"), busy_timeout: g("busy_timeout") };
  }
  createRun(r) {
    this.db.prepare("INSERT INTO runs (run_key, run_id, conversation_id, fence, head, head_hash, status, consts, updated_at) VALUES (?, ?, ?, ?, 0, NULL, 'created', ?, ?)").run(r.runKey, r.runId, r.conversationId, r.fence, JSON.stringify(r.consts), Date.now());
    if (r.dek) this.db.prepare("INSERT OR IGNORE INTO keys (scope, dek, mac) VALUES (?, ?, ?)").run(r.conversationId, r.dek, r.mac);
    this.runIds.set(r.runKey, r.runId);
  }
  setRunId(runKey, runId) {
    this.runIds.set(runKey, runId);
  }
  bind(runKey, row) {
    const c = COLS[this.layout];
    if (this.layout === "min") return [this.runIds.get(runKey), row.seq, row.kind, row.at, row.payload, row.hash ?? null];
    if (this.layout === "full") return [runKey, row.seq, row.env, row.body, row.hash ?? null];
    return c.map((k) => (k === "run_key" ? runKey : row[k] ?? null));
  }
  _write(runKey, fence, g, failAfterInsert) {
    const r = this.cas.run(g.newHead, g.headHash ?? null, Date.now(), runKey, fence, g.expectedHead);
    if (r.changes !== 1) {
      const cur = this.getRun.get(runKey);
      throw cur.fence !== fence ? new Superseded(`fence ${fence} < ${cur.fence}`) : new Conflict(`head ${cur.head} != ${g.expectedHead}`);
    }
    for (const b of g.blobs) this.insBlob.run(b.digest, b.scope, b.size, b.enc, b.data);
    for (const row of g.rows) this.insEv.run(...this.bind(runKey, row));
    if (failAfterInsert) throw new Error("injected failure before commit");
  }
  append(runKey, fence, g, { failAfterInsert = false } = {}) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this._write(runKey, fence, g, failAfterInsert);
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  bulk(runKey, fence, groups) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      for (const g of groups) this._write(runKey, fence, g, false);
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  setFence(runKey, fence) {
    this.db.prepare("UPDATE runs SET fence = ? WHERE run_key = ?").run(fence, runKey);
  }
  head(runKey) {
    const r = this.getRun.get(runKey);
    return { head: r.head, headHash: r.head_hash ? Buffer.from(r.head_hash) : null, fence: r.fence };
  }
  key0(runKey) {
    return this.layout === "min" ? this.runIds.get(runKey) : runKey;
  }
  readRun(runKey) {
    return this.qRun.all(this.key0(runKey));
  }
  tail(runKey, after) {
    return this.qTail.all(this.key0(runKey), after);
  }
  lookup(runKey, seq) {
    return this.qOne.get(this.key0(runKey), seq);
  }
  getBlob(d) {
    const r = this.qBlob.get(d);
    return r ? { data: r.data ? Buffer.from(r.data) : null, enc: r.enc, scope: r.scope } : null;
  }
  key(scope) {
    const r = this.qKey.get(scope);
    return r ? { dek: r.dek ? Buffer.from(r.dek) : null, mac: r.mac ? Buffer.from(r.mac) : null, destroyed: r.destroyed_at } : null;
  }
  destroyKey(scope) {
    this.db.prepare("UPDATE keys SET dek = NULL, mac = NULL, destroyed_at = ? WHERE scope = ?").run(Date.now(), scope);
  }
  tamper(runKey, seq) {
    const col = this.layout === "min" ? "payload" : "body";
    this.db.prepare(`UPDATE events SET ${col} = ${col} || ' ' WHERE ${this.layout === "min" ? "run_id" : "run_key"} = ? AND seq = ?`).run(this.key0(runKey), seq);
  }
  upsertSearch(rows) {
    const st = this.db.prepare("INSERT INTO proj_search (run_key, status, steps, effects, tokens, cost, last_seq) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (run_key) DO UPDATE SET status = excluded.status, steps = excluded.steps, effects = excluded.effects, tokens = excluded.tokens, cost = excluded.cost, last_seq = excluded.last_seq WHERE excluded.last_seq >= proj_search.last_seq");
    this.db.exec("BEGIN");
    for (const r of rows) st.run(r.runKey, r.status, r.steps, r.effects, r.tokens, r.cost, r.lastSeq);
    this.db.exec("COMMIT");
  }
  sizes() {
    this.db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    const one = (q) => Object.values(this.db.prepare(q).get())[0];
    let dbstat = null;
    try {
      dbstat = Object.fromEntries(this.db.prepare("SELECT name, SUM(pgsize) AS b FROM dbstat GROUP BY name").all().map((r) => [r.name, r.b]));
    } catch {
      dbstat = null;
    }
    const events = dbstat ? Object.entries(dbstat).filter(([n]) => n === "events" || n.startsWith("sqlite_autoindex_events") || n === "events_intent").reduce((a, [, b]) => a + b, 0) : null;
    const blobs = dbstat ? Object.entries(dbstat).filter(([n]) => n === "blobs" || n.startsWith("sqlite_autoindex_blobs")).reduce((a, [, b]) => a + b, 0) : null;
    return { file_bytes: statSync(this.path).size, wal_bytes: existsSync(this.path + "-wal") ? statSync(this.path + "-wal").size : 0, events_bytes: events, blobs_bytes: blobs, page_count: one("PRAGMA page_count") };
  }
  close() {
    this.db.close();
  }
}
