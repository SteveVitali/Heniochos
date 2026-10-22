// THROWAWAY R2 spike: Postgres 16 store through pg (node-postgres), on a throwaway 127.0.0.1 cluster.
// Append = BEGIN; UPDATE runs ... WHERE fence AND expected head (row lock + compare-and-set); INSERT blobs
// ON CONFLICT DO NOTHING; INSERT events (multi-row); COMMIT. Statements are named (prepared) per row count.
import pg from "pg";
import { Superseded, Conflict } from "./store-sqlite.mjs";

const SCHEMA = {
  norm: `CREATE TABLE events (run_key integer NOT NULL, seq integer NOT NULL, kind smallint NOT NULL, sv smallint NOT NULL,
           at bigint NOT NULL, fence integer NOT NULL, parent integer, turn integer, step integer, effect integer, corr text,
           idem smallint, disp smallint, mediation smallint NOT NULL, producer smallint NOT NULL, labels integer NOT NULL,
           grp text, body text NOT NULL, hash bytea, PRIMARY KEY (run_key, seq));
         CREATE UNIQUE INDEX events_intent ON events (run_key, corr) WHERE disp = 1;`,
  full: `CREATE TABLE events (run_key integer NOT NULL, seq integer NOT NULL, env text NOT NULL, body text NOT NULL, hash bytea, PRIMARY KEY (run_key, seq));`,
  min: `CREATE TABLE events (run_id text NOT NULL, seq integer NOT NULL, kind text NOT NULL, at bigint NOT NULL, payload text NOT NULL, hash bytea, PRIMARY KEY (run_id, seq));`,
};
const COLS = {
  norm: ["run_key", "seq", "kind", "sv", "at", "fence", "parent", "turn", "step", "effect", "corr", "idem", "disp", "mediation", "producer", "labels", "grp", "body", "hash"],
  full: ["run_key", "seq", "env", "body", "hash"],
  min: ["run_id", "seq", "kind", "at", "payload", "hash"],
};

export class PgStore {
  constructor(conn, { syncCommit = "on", layout = "norm", schema = "r2" } = {}) {
    this.conn = conn;
    this.syncCommit = syncCommit;
    this.layout = layout;
    this.schema = schema;
    this.runIds = new Map();
  }
  async open(create) {
    this.c = new pg.Client(this.conn);
    await this.c.connect();
    if (create) {
      await this.c.query(`DROP SCHEMA IF EXISTS ${this.schema} CASCADE; CREATE SCHEMA ${this.schema}`);
    }
    await this.c.query(`SET search_path = ${this.schema}; SET synchronous_commit = ${this.syncCommit}`);
    if (create) {
      await this.c.query(`CREATE TABLE runs (run_key integer PRIMARY KEY, run_id text UNIQUE NOT NULL, conversation_id text NOT NULL,
          fence integer NOT NULL, head integer NOT NULL, head_hash bytea, status text NOT NULL, consts text NOT NULL, updated_at bigint);
        CREATE TABLE blobs (digest text PRIMARY KEY, scope text NOT NULL, size integer NOT NULL, enc smallint NOT NULL, data bytea);
        CREATE TABLE keys (scope text PRIMARY KEY, dek bytea, mac bytea, destroyed_at bigint);
        CREATE TABLE proj_search (run_key integer PRIMARY KEY, status text, steps integer, effects integer, tokens bigint, cost double precision, last_seq integer);
        ${SCHEMA[this.layout]}`);
    }
    return this;
  }
  async settings() {
    const s = {};
    for (const k of ["server_version", "fsync", "synchronous_commit", "wal_sync_method", "full_page_writes", "wal_level", "shared_buffers", "commit_delay", "wal_compression", "default_toast_compression"]) s[k] = (await this.c.query(`SHOW ${k}`)).rows[0][k];
    return { engine: "postgres", ...s };
  }
  async createRun(r) {
    await this.c.query("INSERT INTO runs (run_key, run_id, conversation_id, fence, head, head_hash, status, consts, updated_at) VALUES ($1, $2, $3, $4, 0, NULL, 'created', $5, $6)", [r.runKey, r.runId, r.conversationId, r.fence, JSON.stringify(r.consts), Date.now()]);
    if (r.dek) await this.c.query("INSERT INTO keys (scope, dek, mac) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [r.conversationId, r.dek, r.mac]);
    this.runIds.set(r.runKey, r.runId);
  }
  setRunId(runKey, runId) {
    this.runIds.set(runKey, runId);
  }
  bind(runKey, row) {
    if (this.layout === "min") return [this.runIds.get(runKey), row.seq, row.kind, row.at, row.payload, row.hash ?? null];
    if (this.layout === "full") return [runKey, row.seq, row.env, row.body, row.hash ?? null];
    return COLS.norm.map((k) => (k === "run_key" ? runKey : row[k] ?? null));
  }
  async _write(runKey, fence, g, failAfterInsert) {
    const c = this.c;
    const r = await c.query({ name: "cas", text: "UPDATE runs SET head = $1, head_hash = $2, updated_at = $3 WHERE run_key = $4 AND fence = $5 AND head = $6", values: [g.newHead, g.headHash ?? null, Date.now(), runKey, fence, g.expectedHead] });
    if (r.rowCount !== 1) {
      const cur = (await c.query("SELECT fence, head FROM runs WHERE run_key = $1", [runKey])).rows[0];
      throw cur.fence !== fence ? new Superseded(`fence ${fence} < ${cur.fence}`) : new Conflict(`head ${cur.head} != ${g.expectedHead}`);
    }
    if (g.blobs.length) {
      const vals = [];
      const tuples = g.blobs.map((b, i) => {
        vals.push(b.digest, b.scope, b.size, b.enc, b.data);
        const o = i * 5;
        return `($${o + 1}, $${o + 2}, $${o + 3}, $${o + 4}, $${o + 5})`;
      });
      await c.query({ name: `blob${g.blobs.length}`, text: `INSERT INTO blobs (digest, scope, size, enc, data) VALUES ${tuples.join(",")} ON CONFLICT (digest) DO NOTHING`, values: vals });
    }
    const cols = COLS[this.layout];
    const vals = [];
    const tuples = g.rows.map((row, i) => {
      vals.push(...this.bind(runKey, row));
      const o = i * cols.length;
      return "(" + cols.map((_, j) => `$${o + j + 1}`).join(",") + ")";
    });
    await c.query({ name: `ev${this.layout}${g.rows.length}`, text: `INSERT INTO events (${cols.join(",")}) VALUES ${tuples.join(",")}`, values: vals });
    if (failAfterInsert) throw new Error("injected failure before commit");
  }
  async append(runKey, fence, g, { failAfterInsert = false } = {}) {
    await this.c.query("BEGIN");
    try {
      await this._write(runKey, fence, g, failAfterInsert);
      await this.c.query("COMMIT");
    } catch (e) {
      await this.c.query("ROLLBACK");
      throw e;
    }
  }
  async bulk(runKey, fence, groups) {
    await this.c.query("BEGIN");
    try {
      for (const g of groups) await this._write(runKey, fence, g, false);
      await this.c.query("COMMIT");
    } catch (e) {
      await this.c.query("ROLLBACK");
      throw e;
    }
  }
  async setFence(runKey, fence) {
    await this.c.query("UPDATE runs SET fence = $1 WHERE run_key = $2", [fence, runKey]);
  }
  async head(runKey) {
    const r = (await this.c.query("SELECT head, head_hash, fence FROM runs WHERE run_key = $1", [runKey])).rows[0];
    return { head: r.head, headHash: r.head_hash, fence: r.fence };
  }
  k(runKey) {
    return this.layout === "min" ? this.runIds.get(runKey) : runKey;
  }
  rk() {
    return this.layout === "min" ? "run_id" : "run_key";
  }
  async readRun(runKey) {
    return (await this.c.query({ name: "qrun", text: `SELECT * FROM events WHERE ${this.rk()} = $1 ORDER BY seq`, values: [this.k(runKey)] })).rows;
  }
  async tail(runKey, after) {
    return (await this.c.query({ name: "qtail", text: `SELECT * FROM events WHERE ${this.rk()} = $1 AND seq > $2 ORDER BY seq`, values: [this.k(runKey), after] })).rows;
  }
  async lookup(runKey, seq) {
    return (await this.c.query({ name: "qone", text: `SELECT * FROM events WHERE ${this.rk()} = $1 AND seq = $2`, values: [this.k(runKey), seq] })).rows[0];
  }
  async getBlob(d) {
    const r = (await this.c.query({ name: "qblob", text: "SELECT data, enc, scope FROM blobs WHERE digest = $1", values: [d] })).rows[0];
    return r ?? null;
  }
  async key(scope) {
    const r = (await this.c.query("SELECT dek, mac, destroyed_at FROM keys WHERE scope = $1", [scope])).rows[0];
    return r ? { dek: r.dek, mac: r.mac, destroyed: r.destroyed_at } : null;
  }
  async destroyKey(scope) {
    await this.c.query("UPDATE keys SET dek = NULL, mac = NULL, destroyed_at = $1 WHERE scope = $2", [Date.now(), scope]);
  }
  async tamper(runKey, seq) {
    const col = this.layout === "min" ? "payload" : "body";
    await this.c.query(`UPDATE events SET ${col} = ${col} || ' ' WHERE ${this.rk()} = $1 AND seq = $2`, [this.k(runKey), seq]);
  }
  async upsertSearch(rows) {
    await this.c.query("BEGIN");
    for (const r of rows) await this.c.query({ name: "ups", text: "INSERT INTO proj_search (run_key, status, steps, effects, tokens, cost, last_seq) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (run_key) DO UPDATE SET status = excluded.status, steps = excluded.steps, effects = excluded.effects, tokens = excluded.tokens, cost = excluded.cost, last_seq = excluded.last_seq WHERE excluded.last_seq >= proj_search.last_seq", values: [r.runKey, r.status, r.steps, r.effects, r.tokens, r.cost, r.lastSeq] });
    await this.c.query("COMMIT");
  }
  async sizes() {
    const q = async (t) => Number((await this.c.query(`SELECT pg_total_relation_size('${this.schema}.${t}') AS b`)).rows[0].b);
    return { events_bytes: await q("events"), blobs_bytes: await q("blobs"), runs_bytes: await q("runs") };
  }
  async close() {
    await this.c.end();
  }
}
