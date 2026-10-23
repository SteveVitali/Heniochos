// Crash-matrix leg: executes every boundary x variant cell of crash-matrix.csv N times and checks
// the recovered ledger and world against the expected row.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { openDb, readEvents, verifyDense } from './ledger.mjs';
import { openWorld, snapshot, checkWorld, serverCompleteTasks } from './world.mjs';
import { fold, stateOf } from './effects.mjs';

const DRIVER = new URL('./driver.mjs', import.meta.url).pathname;
const ENV_ALLOW = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'R3_MUTANT'];

export function parseCsv(text) {
  const rows = [];
  for (const line of text.trim().split('\n')) {
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { cells.push(cur); cur = ''; } else cur += ch;
    }
    cells.push(cur); rows.push(cells);
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

export function child(cfg, crash = '') {
  const env = Object.fromEntries(ENV_ALLOW.filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
  env.R3_CFG = JSON.stringify(cfg); env.R3_CRASH = crash;
  const t0 = process.hrtime.bigint();
  const r = spawnSync(process.execPath, [DRIVER], { env, encoding: 'utf8', timeout: 60000 });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  let msg = null; try { msg = JSON.parse(r.stdout.trim().split('\n').at(-1)); } catch { /* crashed */ }
  return { status: r.status, signal: r.signal, ms, msg, stderr: r.stderr?.slice(0, 2000) };
}

const ARGS = { P: { x: 1 }, O: {}, In: { value: 'v1' }, Ik: { amount: 100 }, Ip: {}, C: { name: 'r' }, Cp: { name: 'r' }, X: { to: 'a' }, Xp: { to: 'a' } };

// The process sequence for one cell: [cfgPatch, crashSpec] per step; 'server' completes remote tasks.
function plan(b, v) {
  const run = (patch = {}, crash = '') => ({ mode: 'run', patch, crash });
  const rec = (crash = '') => ({ mode: 'recover', patch: {}, crash });
  const helperFirst = 2; // first helper ordinal (probe or compensation)
  switch (b) {
    case 'B0': return [run({}, 'B0@1:0'), rec()];
    case 'B1a': return [run({ ask: true }, 'B1a@1:0'), rec(), { mode: 'check_pending' }, { mode: 'approve', patch: {}, crash: '' }];
    case 'B1b': return [run({ fold: false }, 'B1b@1:1'), rec()];
    case 'B2': return [run({}, 'B2@1:1'), rec()];
    case 'B3': return [run({}, 'B3@1:1'), rec()];
    case 'B3h': return [run({ task: true }, 'B3h@1:1'), { mode: 'server' }, rec()];
    case 'B4': return [run({}, 'B4@1:1'), { mode: 'check_invisible' }, rec()];
    case 'B5': return [run({}, 'B5@1:1'), rec()];
    case 'B6': return ['C', 'Cp', 'Xp'].includes(v) ? [run({}, 'B4@1:1'), rec(`B4@${helperFirst}:1`), rec()] : [run({}, 'B4@1:1'), rec('B4@1:2'), rec()];
    case 'B7': return ['C', 'Cp', 'Xp'].includes(v)
      ? [run({}, 'B4@1:1'), rec(`B4@${helperFirst}:1`), rec(`B4@${helperFirst}:2`), rec(`B4@${helperFirst}:3`), rec()]
      : [run({}, 'B4@1:1'), rec('B4@1:2'), rec('B4@1:3'), rec()];
    case 'B8': return [run({ liveUnknown: true }, 'B8@1:1'), rec()];
  }
  throw new Error(b);
}

export function runCell(row, rep) {
  const { boundary: b, variant: v } = row;
  const dir = mkdtempSync(join(tmpdir(), `r3-${b}-${v}-`));
  const runId = randomUUID();
  const base = { dir, runId, leaseMs: 30000, proposal: { variant: v, args: ARGS[v] } };
  const steps = [];
  const checks = {};
  for (const s of plan(b, v)) {
    if (s.mode === 'server') { const w = openWorld(dir); serverCompleteTasks(w); w.db.close(); steps.push({ mode: 'server' }); continue; }
    if (s.mode === 'check_invisible') { checks.invisibleBeforeRecovery = !existsSync(join(dir, 'visible.jsonl')); continue; }
    if (s.mode === 'check_pending') {
      const db = openDb(join(dir, 'ledger.db')); const st = fold(readEvents(db, runId)); db.close();
      checks.pendingAfterRecovery = stateOf(st.fx.get(1)) === 'pending_approval';
      const w = openWorld(dir); checks.untouchedWhilePending = checkWorld(row.world_expectation, snapshot(w)); w.db.close();
      continue;
    }
    const cfg = { ...base, mode: s.mode, ...(s.mode === 'run' ? { proposal: { ...base.proposal, task: !!s.patch.task } } : {}), ...s.patch };
    steps.push({ mode: s.mode, crash: s.crash, ...child(cfg, s.crash) });
  }
  const db = openDb(join(dir, 'ledger.db'));
  const events = readEvents(db, runId);
  const st = fold(events);
  const f = st.fx.get(1);
  const state = stateOf(f);
  const attempts = f ? f.markers.length : 0;
  const w = openWorld(dir); const world = snapshot(w); w.db.close();
  const visible = existsSync(join(dir, 'visible.jsonl')) ? readFileSync(join(dir, 'visible.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  // Fence hygiene: after each takeover, every event carries the new fence.
  let fenceOk = true, curFence = 1;
  for (const e of events) { if (e.kind === 'ledger.run.resumed') curFence = e.body.fence; else if (e.fence !== curFence) fenceOk = false; }
  const dense = verifyDense(db, runId);
  db.close();
  const crashedAsPlanned = steps.filter((s) => s.crash).every((s) => s.signal === 'SIGKILL');
  const expectFinal = b === 'B1a' ? 'settled:ok' : row.final_state;
  const finalOk = expectFinal === 'settled:<target terminal state>' ? state === 'settled:ok' : state === expectFinal;
  const expectAttempts = b === 'B1a' ? '1' : row.attempts;
  const attemptsOk = expectAttempts === '-' || String(attempts) === expectAttempts;
  const worldOk = b === 'B1a' ? checkWorld(({ P: 'none', O: 'reads>=1', In: 'kv_ok', Ik: 'keyed=1', Ip: 'file=post', C: 'resource=1', Cp: 'resource=1', X: 'sent=1', Xp: 'sent=1' })[v], world) : checkWorld(row.world_expectation, world);
  const visibleOk = visible.length === 1 && visible[0].effect === 1 && visible[0].state === state;
  const pass = finalOk && attemptsOk && worldOk && visibleOk && fenceOk && dense && crashedAsPlanned && (checks.invisibleBeforeRecovery ?? true) && (checks.pendingAfterRecovery ?? true) && (checks.untouchedWhilePending ?? true);
  rmSync(dir, { recursive: true, force: true });
  return { boundary: b, variant: v, rep, pass, state, expected: expectFinal, attempts, expectAttempts, world, worldOk, visible: visible.length, visibleOk, fenceOk, dense, crashedAsPlanned, checks, events: events.length, takeovers: st.resumed.length, steps: steps.map((s) => ({ mode: s.mode, crash: s.crash, signal: s.signal ?? null, status: s.status ?? null, ms: s.ms ? Math.round(s.ms) : undefined, actions: s.msg?.actions, takeover: s.msg?.takeover, stderr: s.status === 2 ? s.stderr : undefined })) };
}
