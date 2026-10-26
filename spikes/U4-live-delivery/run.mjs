// THROWAWAY U4 spike — orchestrator. Not product code.
// For each condition: 1 warm-up replicate (discarded, counted) + N replicates, each a fresh store,
// a consumer process started first, then the writer process(es). Raw records go to out/raw.jsonl.
// Usage: node run.mjs [--reps 5] [--warmup 1] [--groups 200] [--only a,b] [--pgport 55433] [--tag v26]
import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const REPS = Number(arg('reps', 5)); const WARM = Number(arg('warmup', 1)); const GROUPS = Number(arg('groups', 200));
const PGPORT = Number(arg('pgport', 55433)); const TAG = arg('tag', process.version);
const ONLY = arg('only', '')?.split(',').filter(Boolean);
const OUT = path.join(here, 'out'); fs.mkdirSync(path.join(OUT, 'tmp'), { recursive: true });
const RAW = path.join(OUT, `raw-${TAG}.jsonl`);
// jitter wider than the longest poll period, so the writer's phase against the poller is spread, not beating
const paced = { pacing: 'paced', intervalMs: 10, jitterMs: 50 };
const burst = { pacing: 'burst', intervalMs: 0, jitterMs: 0 };

const CONDITIONS = [
  { id: 'sqlite-inproc',        store: 'sqlite', mode: 'inproc', ...paced },
  { id: 'sqlite-poll-1ms',      store: 'sqlite', wake: 'poll', pollMs: 1, ...paced },
  { id: 'sqlite-poll-5ms',      store: 'sqlite', wake: 'poll', pollMs: 5, ...paced },
  { id: 'sqlite-poll-25ms',     store: 'sqlite', wake: 'poll', pollMs: 25, ...paced },
  { id: 'sqlite-watch+50ms',    store: 'sqlite', wake: 'watch', pollMs: 50, ...paced },
  { id: 'sqlite-poll-5ms-burst', store: 'sqlite', wake: 'poll', pollMs: 5, ...burst },
  { id: 'pg-notify',            store: 'pg', writers: 1, ...paced },
  { id: 'pg-notify-burst',      store: 'pg', writers: 1, ...burst },
  { id: 'pg-notify-4w',         store: 'pg', writers: 4, ...paced },
].filter((c) => !ONLY?.length || ONLY.includes(c.id));

function child(role, cfg) {
  const p = fork(path.join(here, 'proc.mjs'), [role, JSON.stringify(cfg)], { env: {}, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  const msgs = []; const waiters = [];
  p.on('message', (m) => { msgs.push(m); for (const w of [...waiters]) if (w.pred(m)) { waiters.splice(waiters.indexOf(w), 1); w.res(m); } });
  p.wait = (t) => new Promise((res, rej) => {
    const hit = msgs.find((m) => m.t === t || m.t === 'error'); if (hit) return hit.t === 'error' ? rej(new Error(`${role}: ${hit.message}`)) : res(hit);
    waiters.push({ pred: (m) => m.t === t || m.t === 'error', res: (m) => (m.t === 'error' ? rej(new Error(`${role}: ${m.message}`)) : res(m)) });
  });
  return p;
}

async function clockCheck() {
  const c = child('clock', {}); await c.wait('ready');
  const rows = [];
  for (let i = 0; i < 200; i++) {
    const t0 = process.hrtime.bigint();
    const pong = new Promise((res) => c.once('message', (m) => m.t === 'pong' && res(m)));
    c.send({ t: 'ping', i });
    const m = await pong; const t1 = process.hrtime.bigint();
    const tc = BigInt(m.tc);
    rows.push({ rttNs: Number(t1 - t0), offsetNs: Number(tc - (t0 + t1) / 2n), inside: tc >= t0 && tc <= t1 });
  }
  c.send({ t: 'exit' });
  return rows;
}

async function setupSqlite(dbPath) {
  for (const s of ['', '-wal', '-shm']) fs.rmSync(dbPath + s, { force: true });
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
  db.exec('CREATE TABLE runs (run_key TEXT PRIMARY KEY, head INTEGER NOT NULL, fence INTEGER NOT NULL);');
  db.exec('CREATE TABLE events (run_key TEXT NOT NULL, seq INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, at_us INTEGER NOT NULL, PRIMARY KEY (run_key, seq)) WITHOUT ROWID;');
  db.prepare('INSERT INTO runs VALUES (?, 0, 1)').run('run-1');
  db.close();
}

async function setupPg(writers) {
  const { default: pg } = await import('pg');
  const c = new pg.Client({ host: '127.0.0.1', port: PGPORT, user: 'bench', database: 'ledger' });
  await c.connect();
  await c.query('DROP TABLE IF EXISTS events; DROP TABLE IF EXISTS runs;');
  await c.query('CREATE TABLE runs (run_key text PRIMARY KEY, head bigint NOT NULL, fence bigint NOT NULL)');
  await c.query('CREATE TABLE events (run_key text NOT NULL, seq bigint NOT NULL, kind text NOT NULL, body text NOT NULL, at_us bigint NOT NULL, PRIMARY KEY (run_key, seq))');
  for (let w = 1; w <= writers; w++) await c.query('INSERT INTO runs VALUES ($1, 0, 1)', [`run-${w}`]);
  const v = (await c.query('select version() v, current_setting($1) sc, current_setting($2) fs', ['synchronous_commit', 'fsync'])).rows[0];
  await c.end();
  return v;
}

async function replicate(cond, rep, warm) {
  const seed = 1000 * rep + 7;
  const base = { groups: GROUPS, pacing: cond.pacing, intervalMs: cond.intervalMs, jitterMs: cond.jitterMs };
  let meta = {};
  if (cond.store === 'sqlite') {
    const dbPath = path.join(OUT, 'tmp', `${cond.id}-${rep}.db`);
    await setupSqlite(dbPath);
    if (cond.mode === 'inproc') {
      const w = child('sqlite-inproc', { ...base, dbPath, runKey: 'run-1', seed }); await w.wait('ready');
      w.send({ t: 'go' }); const d = await w.wait('done');
      return { writers: [d.recs], consumer: { recs: d.crecs, stats: {} }, meta };
    }
    const c = child('sqlite-consumer', { dbPath, wake: cond.wake, pollMs: cond.pollMs }); await c.wait('ready');
    const w = child('sqlite-writer', { ...base, dbPath, runKey: 'run-1', seed }); await w.wait('ready');
    w.send({ t: 'go' }); const d = await w.wait('done');
    await sleep(300); c.send({ t: 'stop' }); const cd = await c.wait('done');
    for (const s of ['', '-wal', '-shm']) fs.rmSync(dbPath + s, { force: true });
    return { writers: [d.recs], consumer: cd, meta };
  }
  meta = await setupPg(cond.writers);
  const c = child('pg-consumer', { pgPort: PGPORT }); await c.wait('ready');
  const ws = [];
  for (let k = 1; k <= cond.writers; k++) { const w = child('pg-writer', { ...base, pgPort: PGPORT, runKey: `run-${k}`, seed: seed + k }); await w.wait('ready'); ws.push(w); }
  for (const w of ws) w.send({ t: 'go' });
  const ds = []; for (const w of ws) ds.push(await w.wait('done'));
  await sleep(300); c.send({ t: 'stop' }); const cd = await c.wait('done');
  return { writers: ds.map((d) => d.recs), consumer: cd, meta };
}

// baseline: one host-to-container round trip (SELECT 1) through Docker Desktop's port forward, 20 warm-ups discarded
async function pgRtt() {
  const { default: pg } = await import('pg');
  const c = new pg.Client({ host: '127.0.0.1', port: PGPORT, user: 'bench', database: 'ledger' });
  await c.connect();
  const rows = [];
  for (let i = 0; i < 520; i++) { const t0 = process.hrtime.bigint(); await c.query('SELECT 1'); const t1 = process.hrtime.bigint(); if (i >= 20) rows.push(Number(t1 - t0) / 1000); }
  await c.end();
  return rows;
}

const env = { tag: TAG, node: process.version, sqlite: process.versions.sqlite, platform: process.platform, arch: process.arch, startedAt: new Date().toISOString() };
fs.appendFileSync(RAW, JSON.stringify({ t: 'env', ...env }) + '\n');
const clk = await clockCheck();
fs.appendFileSync(RAW, JSON.stringify({ t: 'clock', rows: clk }) + '\n');
if (CONDITIONS.some((c) => c.store === 'pg')) fs.appendFileSync(RAW, JSON.stringify({ t: 'pgrtt', us: await pgRtt() }) + '\n');
for (const cond of CONDITIONS) {
  for (let r = 0; r < WARM + REPS; r++) {
    const warm = r < WARM;
    const t0 = Date.now();
    const res = await replicate(cond, r, warm);
    fs.appendFileSync(RAW, JSON.stringify({ t: 'rep', cond: cond.id, cfg: cond, rep: r, warm, ms: Date.now() - t0, ...res }) + '\n');
    process.stdout.write(`${cond.id} rep ${r}${warm ? ' (warm-up)' : ''} ${Date.now() - t0} ms\n`);
  }
}
fs.appendFileSync(RAW, JSON.stringify({ t: 'end', at: new Date().toISOString() }) + '\n');
