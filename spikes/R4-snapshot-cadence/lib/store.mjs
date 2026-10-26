// THROWAWAY R4 spike: a minimal node:sqlite ledger store with R2's normalized event row (R2 §3.5
// physical schema: run key, seq, kind id, schema version, at, fence, turn, step, effect, correlation
// id, metadata body, chain hash) plus a projection table for P-replay snapshots.
import { DatabaseSync } from "node:sqlite";

export function openStore(path, { readOnly = false, synchronous = "OFF" } = {}) {
  const db = new DatabaseSync(path, readOnly ? { readOnly: true } : {});
  if (!readOnly) {
    db.exec("PRAGMA journal_mode=WAL");
    db.exec(`PRAGMA synchronous=${synchronous}`);
    db.exec(`
      CREATE TABLE IF NOT EXISTS kinds(id INTEGER PRIMARY KEY, kind TEXT UNIQUE NOT NULL);
      CREATE TABLE IF NOT EXISTS runs(run_key INTEGER PRIMARY KEY, run_id TEXT NOT NULL, head INTEGER NOT NULL, head_hash TEXT NOT NULL, fence INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS events(run_key INTEGER NOT NULL, seq INTEGER NOT NULL, kind INTEGER NOT NULL, sv INTEGER NOT NULL,
        at INTEGER NOT NULL, fence INTEGER NOT NULL, turn INTEGER, step INTEGER, effect INTEGER, corr TEXT, body TEXT NOT NULL,
        hash TEXT NOT NULL, PRIMARY KEY(run_key, seq)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS snapshots(run_key INTEGER NOT NULL, shape TEXT NOT NULL, cadence INTEGER NOT NULL, seq INTEGER NOT NULL,
        format TEXT NOT NULL, fold_impl TEXT NOT NULL, anchor_hash TEXT NOT NULL, digest TEXT NOT NULL, bytes INTEGER NOT NULL,
        state TEXT NOT NULL, PRIMARY KEY(run_key, shape, cadence, seq)) WITHOUT ROWID;
    `);
  }
  return db;
}
