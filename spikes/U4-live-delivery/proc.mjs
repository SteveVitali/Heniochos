// THROWAWAY U4 spike — one child process per role. Not product code.
// Roles: clock | sqlite-writer | sqlite-consumer | sqlite-inproc | pg-writer | pg-consumer
// Every timestamp is process.hrtime.bigint() (a host-wide monotonic clock; checked by the 'clock' role),
// sent back to the orchestrator as a decimal string. No environment is read; config arrives as argv JSON.
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';

const role = process.argv[2];
const cfg = JSON.parse(process.argv[3] ?? '{}');
const hr = () => process.hrtime.bigint();
const send = (m) => new Promise((res) => process.send(m, res));

// deterministic pseudo-random (mulberry32) so pacing jitter is reproducible per replicate
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const body = (i, k) => JSON.stringify({ kind: k, i, note: 'x'.repeat(240) });   // ~300 B metadata body per event
const KINDS = ['ledger.step.opened', 'budget.reservation.made', 'model.call.requested'];

async function pace(rand) {
  if (cfg.pacing === 'burst') return;
  await sleep(cfg.intervalMs + rand() * cfg.jitterMs);
}

// ---------------------------------------------------------------- clock check
async function clock() {
  process.on('message', (m) => { if (m.t === 'ping') process.send({ t: 'pong', i: m.i, tc: hr().toString() }); if (m.t === 'exit') process.exit(0); });
  await send({ t: 'ready' });
}

// ---------------------------------------------------------------- SQLite
async function openSqlite() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(cfg.dbPath);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;');
  if (process.platform === 'darwin') db.exec('PRAGMA fullfsync=ON;');
  return db;
}

function sqliteAppender(db, runKey) {
  const upd = db.prepare('UPDATE runs SET head = ? WHERE run_key = ? AND fence = ? AND head = ?');
  const ins = db.prepare('INSERT INTO events (run_key, seq, kind, body, at_us) VALUES (?, ?, ?, ?, ?)');
  let head = 0;
  return () => {
    db.exec('BEGIN IMMEDIATE');
    const r = upd.run(head + 3, runKey, 1, head);
    if (r.changes !== 1) { db.exec('ROLLBACK'); throw new Error('cas failed'); }
    for (let j = 1; j <= 3; j++) ins.run(runKey, head + j, KINDS[j - 1], body(head + j, KINDS[j - 1]), Date.now() * 1000);
    const tBefore = hr();
    db.exec('COMMIT');
    const tAck = hr();
    head += 3;
    return { run: runKey, last: head, tBefore: tBefore.toString(), tAck: tAck.toString() };
  };
}

async function sqliteWriter() {
  const db = await openSqlite();
  const append = sqliteAppender(db, cfg.runKey);
  const rand = rng(cfg.seed);
  await send({ t: 'ready' });
  await new Promise((res) => process.once('message', (m) => m.t === 'go' && res()));
  const recs = [];
  for (let g = 0; g < cfg.groups; g++) { recs.push(append()); await pace(rand); }
  db.close();
  await send({ t: 'done', role, recs });
  process.exit(0);
}

async function sqliteConsumer() {
  const db = await openSqlite();
  const dv = db.prepare('PRAGMA data_version');
  const heads = db.prepare('SELECT run_key, head FROM runs');
  const sel = db.prepare('SELECT seq FROM events WHERE run_key = ? AND seq > ? ORDER BY seq');
  const cursor = new Map();
  let last = dv.get().data_version;
  const recs = []; let checks = 0; let changes = 0; const wakes = { poll: 0, watch: 0 };
  let stop = false; let busy = false;
  const cpu0 = process.cpuUsage(); const w0 = hr();
  function check(source) {
    if (busy) return; busy = true; checks++;
    const tCheck = hr();
    const v = dv.get().data_version;
    if (v !== last) {
      last = v; changes++; wakes[source]++;
      const tDetect = hr();
      for (const { run_key: run, head } of heads.all()) {
        const c = cursor.get(run) ?? 0;
        if (head <= c) continue;
        const rows = sel.all(run, c);
        const tDel = hr();
        for (const r of rows) recs.push({ run, seq: r.seq, tCheck: tCheck.toString(), tDetect: tDetect.toString(), tDel: tDel.toString(), src: source });
        if (rows.length) cursor.set(run, rows[rows.length - 1].seq);
      }
    }
    busy = false;
  }
  let watcher;
  if (cfg.wake === 'watch') {
    for (let i = 0; i < 200 && !fs.existsSync(cfg.dbPath + '-wal'); i++) await sleep(10);
    watcher = fs.watch(cfg.dbPath + '-wal', { persistent: true }, () => setImmediate(() => check('watch')));
  }
  const loop = async () => { while (!stop) { await sleep(cfg.pollMs); check('poll'); } };
  process.on('message', (m) => { if (m.t === 'stop') stop = true; });
  await send({ t: 'ready' });
  await loop();
  watcher?.close();
  const cpu = process.cpuUsage(cpu0); const wall = Number(hr() - w0) / 1e3;
  db.close();
  await send({ t: 'done', role, recs, stats: { checks, changes, wakes, cpuUserUs: cpu.user, cpuSysUs: cpu.system, wallUs: wall } });
  process.exit(0);
}

// writer and subscriber in one process: delivery runs from the commit callback (C0 in-process path)
async function sqliteInproc() {
  const db = await openSqlite();
  const append = sqliteAppender(db, cfg.runKey);
  const sel = db.prepare('SELECT seq FROM events WHERE run_key = ? AND seq > ? ORDER BY seq');
  const rand = rng(cfg.seed);
  await send({ t: 'ready' });
  await new Promise((res) => process.once('message', (m) => m.t === 'go' && res()));
  const wrecs = []; const crecs = []; let cur = 0;
  for (let g = 0; g < cfg.groups; g++) {
    const w = append(); wrecs.push(w);
    // subscriber callback after commit returns: read after cursor
    const tDetect = hr();
    const rows = sel.all(cfg.runKey, cur);
    const tDel = hr();
    for (const r of rows) crecs.push({ run: cfg.runKey, seq: r.seq, tCheck: tDetect.toString(), tDetect: tDetect.toString(), tDel: tDel.toString(), src: 'callback' });
    cur = rows[rows.length - 1].seq;
    await pace(rand);
  }
  db.close();
  await send({ t: 'done', role, recs: wrecs, crecs });
  process.exit(0);
}

// ---------------------------------------------------------------- Postgres
async function pgClient() {
  const { default: pg } = await import('pg');
  const c = new pg.Client({ host: '127.0.0.1', port: cfg.pgPort, user: 'bench', database: 'ledger' });
  await c.connect();
  return c;
}

async function pgWriter() {
  const c = await pgClient();
  const rand = rng(cfg.seed);
  let head = 0;
  await send({ t: 'ready' });
  await new Promise((res) => process.once('message', (m) => m.t === 'go' && res()));
  const recs = [];
  for (let g = 0; g < cfg.groups; g++) {
    await c.query('BEGIN');
    const r = await c.query('UPDATE runs SET head = $1 WHERE run_key = $2 AND fence = $3 AND head = $4', [head + 3, cfg.runKey, 1, head]);
    if (r.rowCount !== 1) { await c.query('ROLLBACK'); throw new Error('cas failed'); }
    await c.query('INSERT INTO events (run_key, seq, kind, body, at_us) VALUES ($1,$2,$3,$4,$5),($1,$6,$7,$8,$5),($1,$9,$10,$11,$5)',
      [cfg.runKey, head + 1, KINDS[0], body(head + 1, KINDS[0]), Date.now() * 1000, head + 2, KINDS[1], body(head + 2, KINDS[1]), head + 3, KINDS[2], body(head + 3, KINDS[2])]);
    await c.query('SELECT pg_notify($1, $2)', ['ledger_u4', `${cfg.runKey}:${head + 3}`]);   // key only; delivered only on commit
    const tBefore = hr();
    await c.query('COMMIT');
    const tAck = hr();
    head += 3;
    recs.push({ run: cfg.runKey, last: head, tBefore: tBefore.toString(), tAck: tAck.toString() });
    await pace(rand);
  }
  await c.end();
  await send({ t: 'done', role, recs });
  process.exit(0);
}

async function pgConsumer() {
  const L = await pgClient();            // LISTEN connection (wake-up only)
  const R = await pgClient();            // cursor-read connection
  await L.query('LISTEN ledger_u4');
  const cursor = new Map(); const dirty = new Set();
  const recs = []; const notes = []; let reads = 0; let draining = false; let stop = false;
  const cpu0 = process.cpuUsage(); const w0 = hr();
  async function drain() {
    if (draining) return; draining = true;
    while (dirty.size) {
      const runs = [...dirty]; dirty.clear();
      for (const run of runs) {
        const c = cursor.get(run) ?? 0;
        const tDetect = hr();
        const res = await R.query('SELECT seq FROM events WHERE run_key = $1 AND seq > $2 ORDER BY seq', [run, c]);
        reads++;
        const tDel = hr();
        for (const row of res.rows) recs.push({ run, seq: Number(row.seq), tCheck: tDetect.toString(), tDetect: tDetect.toString(), tDel: tDel.toString(), src: 'notify' });
        if (res.rows.length) cursor.set(run, Number(res.rows[res.rows.length - 1].seq));
      }
    }
    draining = false;
  }
  L.on('notification', (m) => {
    const tN = hr();
    const [run, last] = m.payload.split(':');
    notes.push({ run, last: Number(last), tN: tN.toString() });
    dirty.add(run); drain();
  });
  process.on('message', (m) => { if (m.t === 'stop') stop = true; });
  await send({ t: 'ready' });
  while (!stop) await sleep(20);
  while (draining) await sleep(5);
  const cpu = process.cpuUsage(cpu0); const wall = Number(hr() - w0) / 1e3;
  await L.end(); await R.end();
  await send({ t: 'done', role, recs, notes, stats: { reads, notifications: notes.length, cpuUserUs: cpu.user, cpuSysUs: cpu.system, wallUs: wall } });
  process.exit(0);
}

const roles = { clock, 'sqlite-writer': sqliteWriter, 'sqlite-consumer': sqliteConsumer, 'sqlite-inproc': sqliteInproc, 'pg-writer': pgWriter, 'pg-consumer': pgConsumer };
roles[role]().catch(async (e) => { await send({ t: 'error', role, message: String(e?.message ?? e) }); process.exit(1); });
