// Simulated external world for the R3 spike. Each operation is atomic in its own SQLite
// transaction (or an atomic rename for the file edit), so a SIGKILL inside the operation leaves it
// unapplied (boundary B3) and a SIGKILL after it leaves it applied without a settle (boundary B4).
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const sha = (s) => 'sha256:' + createHash('sha256').update(s).digest('hex');
export const PRE = 'line one\nline two\n';
export const POST = 'line one\nline 2 (edited)\n';

export function openWorld(dir) {
  const db = new DatabaseSync(join(dir, 'world.db'), { timeout: 10000 });
  db.exec('PRAGMA journal_mode=WAL');
  db.exec('PRAGMA synchronous=FULL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS stats(k TEXT PRIMARY KEY, n INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL, applies INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS keyed(key TEXT PRIMARY KEY, result TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS resources(token TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sent(token TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, token TEXT NOT NULL, op TEXT NOT NULL, status TEXT NOT NULL, result TEXT);
    INSERT OR IGNORE INTO stats(k, n) VALUES ('reads', 0), ('keyed_effects', 0), ('sensor', 100);
  `);
  const file = join(dir, 'notes.txt');
  if (!existsSync(file)) writeFileSync(file, PRE);
  return { db, dir, file };
}

function tx(db, crash, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    crash('B3'); // killed inside the external operation: the transaction never commits
    db.exec('COMMIT');
    return r;
  } catch (e) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw e;
  }
}

// One external operation per class variant. `key` is the effect's idempotency key (R3 §4.4).
export function perform(w, variant, key, args, crash) {
  const { db } = w;
  switch (variant) {
    case 'P': { crash('B3'); return { value: sha(JSON.stringify(args)) }; }
    case 'O': return tx(db, crash, () => {
      db.prepare("UPDATE stats SET n = n + 1 WHERE k = 'reads'").run();
      db.prepare("UPDATE stats SET n = n + 1 WHERE k = 'sensor'").run();
      return { value: db.prepare("SELECT n FROM stats WHERE k = 'sensor'").get().n };
    });
    case 'In': return tx(db, crash, () => {
      db.prepare('INSERT INTO kv(k, v, applies) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET v = excluded.v, applies = applies + 1').run('config', args.value);
      return { value: 'put' };
    });
    case 'Ik': return tx(db, crash, () => {
      const prior = db.prepare('SELECT result FROM keyed WHERE key = ?').get(key);
      if (prior) return { value: JSON.parse(prior.result), deduplicated: true };
      db.prepare("UPDATE stats SET n = n + 1 WHERE k = 'keyed_effects'").run();
      const result = { charge: 'ch_' + key.slice(7, 15) };
      db.prepare('INSERT INTO keyed(key, result) VALUES (?, ?)').run(key, JSON.stringify(result));
      return { value: result };
    });
    case 'Ip': {
      const cur = sha(readFileSync(w.file, 'utf8'));
      if (cur === args.post) return { value: 'ok', alreadyApplied: true };
      if (cur !== args.pre) return { error: 'precondition_failed' };
      const tmp = w.file + '.tmp';
      writeFileSync(tmp, POST);
      crash('B3'); // temp written, not renamed: not applied
      renameSync(tmp, w.file);
      return { value: 'ok' };
    }
    case 'C': case 'Cp': return tx(db, crash, () => {
      db.prepare('INSERT INTO resources(token, at) VALUES (?, ?)').run(key, Date.now());
      return { value: { resource: key.slice(7, 15) } };
    });
    case 'X': case 'Xp': return tx(db, crash, () => {
      db.prepare('INSERT INTO sent(token, at) VALUES (?, ?)').run(key, Date.now());
      return { value: { message: key.slice(7, 15) } };
    });
  }
  throw new Error('variant ' + variant);
}

// Declared probes (observe class) and compensations (idempotent, absence-safe), keyed by the
// original effect's idempotency key (R3 §4.6, §4.7).
export function probe(w, variant, key) {
  const table = variant.startsWith('C') ? 'resources' : 'sent';
  const n = w.db.prepare(`SELECT count(*) AS n FROM ${table} WHERE token = ?`).get(key).n;
  return { applied: n > 0, count: n };
}
export function compensate(w, variant, key, crash) {
  return tx(w.db, crash, () => {
    const r = w.db.prepare('DELETE FROM resources WHERE token = ?').run(key);
    return { value: { removed: Number(r.changes) } };
  });
}

// Task-backed remote operation (B3h): create returns a durable handle; the "server" finishes later.
export function createTask(w, variant, key) {
  const r = w.db.prepare("INSERT INTO tasks(token, op, status) VALUES (?, ?, 'working')").run(key, variant);
  return { taskId: Number(r.lastInsertRowid) };
}
export function serverCompleteTasks(w) {
  for (const t of w.db.prepare("SELECT * FROM tasks WHERE status = 'working'").all()) {
    const res = perform(w, t.op, t.token, { value: 'v1' }, () => {});
    w.db.prepare("UPDATE tasks SET status = 'completed', result = ? WHERE id = ?").run(JSON.stringify(res.value), t.id);
  }
}
export function pollTask(w, taskId) {
  const t = w.db.prepare('SELECT status, result FROM tasks WHERE id = ?').get(taskId);
  if (!t) return { status: 'unknown_task' };
  return { status: t.status, result: t.result ? JSON.parse(t.result) : undefined };
}

export function snapshot(w) {
  const g = (k) => w.db.prepare('SELECT n FROM stats WHERE k = ?').get(k).n;
  const kv = w.db.prepare("SELECT v, applies FROM kv WHERE k = 'config'").get();
  return {
    reads: g('reads'),
    keyed: g('keyed_effects'),
    kv: kv ? { v: kv.v, applies: kv.applies } : null,
    file: sha(readFileSync(w.file, 'utf8')) === sha(POST) ? 'post' : sha(readFileSync(w.file, 'utf8')) === sha(PRE) ? 'pre' : 'other',
    resource: w.db.prepare('SELECT count(*) AS n FROM resources').get().n,
    sent: w.db.prepare('SELECT count(*) AS n FROM sent').get().n,
  };
}

// Checks a world_expectation code from crash-matrix.csv against a snapshot.
export function checkWorld(code, s) {
  switch (code) {
    case 'none': return true;
    case 'reads>=1': return s.reads >= 1;
    case 'reads=0': return s.reads === 0;
    case 'kv_ok': return s.kv?.v === 'v1';
    case 'kv_absent': return s.kv === null;
    case 'keyed=1': return s.keyed === 1;
    case 'keyed=0': return s.keyed === 0;
    case 'file=post': return s.file === 'post';
    case 'file=pre': return s.file === 'pre';
    case 'resource=1': return s.resource === 1;
    case 'resource=0': return s.resource === 0;
    case 'sent=1': return s.sent === 1;
    case 'sent=0': return s.sent === 0;
    case 'sent<=1': return s.sent <= 1;
  }
  throw new Error('world code ' + code);
}
