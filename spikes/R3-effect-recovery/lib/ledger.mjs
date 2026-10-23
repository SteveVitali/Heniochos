// Mini run ledger for the R3 spike: one SQLite file, WAL + synchronous=FULL, dense per-run seq
// allocated by a compare-and-set on (fence, expected head) inside the commit (R2 F2), plus a run
// lease (holder pid, instance, expiry) renewed by a timer (R3 §5).
import { DatabaseSync } from 'node:sqlite';
import { hostname } from 'node:os';
import { randomUUID } from 'node:crypto';

export class AppendError extends Error {
  constructor(code, detail) { super(`${code}${detail ? ': ' + detail : ''}`); this.code = code; }
}

export function openDb(path) {
  const db = new DatabaseSync(path, { timeout: 10000 });
  db.exec('PRAGMA journal_mode=WAL');
  db.exec('PRAGMA synchronous=FULL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS runs(
      run_id TEXT PRIMARY KEY, fence INTEGER NOT NULL, head INTEGER NOT NULL,
      holder_pid INTEGER, holder_host TEXT, holder_instance TEXT, lease_expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS events(
      run_id TEXT NOT NULL, seq INTEGER NOT NULL, fence INTEGER NOT NULL, kind TEXT NOT NULL,
      effect INTEGER, attempt INTEGER, body TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(run_id, seq));
    CREATE UNIQUE INDEX IF NOT EXISTS ev_intent_once ON events(run_id, effect) WHERE kind = 'effects.effect.intended';
    CREATE UNIQUE INDEX IF NOT EXISTS ev_settle_once ON events(run_id, effect) WHERE kind = 'effects.effect.settled';
    CREATE UNIQUE INDEX IF NOT EXISTS ev_resolve_once ON events(run_id, effect) WHERE kind = 'effects.effect.resolved';
    CREATE UNIQUE INDEX IF NOT EXISTS ev_marker_once ON events(run_id, effect, attempt) WHERE kind = 'effects.effect.dispatched';
  `);
  return db;
}

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

export class Writer {
  constructor(db, runId, fence, head, leaseMs) {
    Object.assign(this, { db, runId, fence, head, leaseMs });
    this.instance = randomUUID();
    this.lost = null;
    this.timer = null;
    this.commits = 0;
  }
  // Atomic commit group under the fence (R2 REQ-RUN-203). Returns the seq of each event.
  append(group) {
    if (this.lost) throw new AppendError('superseded', 'lease lost earlier');
    const { db } = this;
    const now = Date.now();
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = db.prepare('UPDATE runs SET head = ? WHERE run_id = ? AND fence = ? AND head = ?')
        .run(this.head + group.length, this.runId, this.fence, this.head);
      if (r.changes !== 1) {
        const cur = db.prepare('SELECT fence, head FROM runs WHERE run_id = ?').get(this.runId);
        db.exec('ROLLBACK');
        if (cur.fence !== this.fence) { this.lost = 'superseded'; throw new AppendError('superseded', `fence ${this.fence} < ${cur.fence}`); }
        throw new AppendError('conflict', `head ${this.head} != ${cur.head}`);
      }
      const ins = db.prepare('INSERT INTO events(run_id, seq, fence, kind, effect, attempt, body, at) VALUES (?,?,?,?,?,?,?,?)');
      const seqs = [];
      group.forEach((e, i) => {
        const seq = this.head + 1 + i;
        ins.run(this.runId, seq, this.fence, e.kind, e.effect ?? null, e.attempt ?? null, JSON.stringify(e.body ?? {}), now);
        seqs.push(seq);
      });
      db.exec('COMMIT');
      this.head += group.length;
      this.commits++;
      return seqs;
    } catch (err) {
      if (db.isTransaction) db.exec('ROLLBACK');
      throw err;
    }
  }
  // Lease renewal: conditional on the fence; never an event (R3 §5.2).
  renew() {
    const r = this.db.prepare('UPDATE runs SET lease_expires = ? WHERE run_id = ? AND fence = ?')
      .run(Date.now() + this.leaseMs, this.runId, this.fence);
    if (r.changes !== 1) { this.lost = 'superseded'; return false; }
    return true;
  }
  startHeartbeat(onLost) {
    this.timer = setInterval(() => {
      let ok = false;
      try { ok = this.renew(); } catch { ok = false; }
      if (!ok) { clearInterval(this.timer); onLost?.(this.lost ?? 'unavailable'); }
    }, Math.max(10, Math.floor(this.leaseMs / 3)));
    this.timer.unref?.();
  }
  stopHeartbeat() { if (this.timer) clearInterval(this.timer); }
  release() {
    this.stopHeartbeat();
    this.db.prepare('UPDATE runs SET lease_expires = 0, holder_pid = NULL WHERE run_id = ? AND fence = ?').run(this.runId, this.fence);
  }
}

// Create a run with its header group (R2 §3.5: created, started) under fence 1.
export function createRun(db, runId, leaseMs) {
  db.prepare('INSERT INTO runs(run_id, fence, head, holder_pid, holder_host, holder_instance, lease_expires) VALUES (?,?,?,?,?,?,?)')
    .run(runId, 1, 0, process.pid, hostname(), 'creator', Date.now() + leaseMs);
  const w = new Writer(db, runId, 1, 0, leaseMs);
  db.prepare('UPDATE runs SET holder_instance = ? WHERE run_id = ?').run(w.instance, runId);
  w.append([{ kind: 'ledger.run.created', body: { specVersion: 'heniochos/ledger@1' } }, { kind: 'ledger.run.started', body: {} }]);
  return w;
}

// Takeover (R3 §5.3): allowed when the lease expired, the holder released it, or the holder is a
// dead process on this host; raises the fence by a compare-and-set and records ledger.run.resumed.
export function takeover(db, runId, leaseMs, { force = false } = {}) {
  const row = db.prepare('SELECT * FROM runs WHERE run_id = ?').get(runId);
  const now = Date.now();
  const sameHost = row.holder_host === hostname();
  const holderDead = row.holder_pid == null || (sameHost && !alive(row.holder_pid));
  const expired = row.lease_expires <= now;
  if (!force && !holderDead && !expired) return { held: true, holderPid: row.holder_pid, expiresInMs: row.lease_expires - now };
  const reason = force ? 'operator' : holderDead ? (row.holder_pid == null ? 'released' : 'holder_dead') : 'lease_expired';
  const instance = randomUUID();
  db.exec('BEGIN IMMEDIATE');
  const r = db.prepare('UPDATE runs SET fence = fence + 1, holder_pid = ?, holder_host = ?, holder_instance = ?, lease_expires = ? WHERE run_id = ? AND fence = ?')
    .run(process.pid, hostname(), instance, now + leaseMs, runId, row.fence);
  if (r.changes !== 1) { db.exec('ROLLBACK'); return { held: true, raced: true }; }
  db.exec('COMMIT');
  const cur = db.prepare('SELECT fence, head FROM runs WHERE run_id = ?').get(runId);
  const w = new Writer(db, runId, cur.fence, cur.head, leaseMs);
  w.instance = instance;
  w.append([{ kind: 'ledger.run.resumed', body: { fence: cur.fence, previousFence: row.fence, reason, previousHolderPid: row.holder_pid } }]);
  return { writer: w, reason, previousPid: row.holder_pid, previousFence: row.fence };
}

export function readEvents(db, runId) {
  return db.prepare('SELECT seq, fence, kind, effect, attempt, body FROM events WHERE run_id = ? ORDER BY seq').all(runId)
    .map((e) => ({ ...e, body: JSON.parse(e.body) }));
}

export function verifyDense(db, runId) {
  const rows = db.prepare('SELECT seq FROM events WHERE run_id = ? ORDER BY seq').all(runId);
  return rows.every((r, i) => r.seq === i + 1);
}
