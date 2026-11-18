// Fence, lease and compute-fencing leg (R3 §5): F1 stale writer refused at the dispatch marker;
// F2 writer superseded mid-call, with and without compute fencing; F3 dead-holder fast takeover
// against a live holder; F4 concurrent-resume storm.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { openDb, readEvents, verifyDense } from './ledger.mjs';
import { openWorld, snapshot } from './world.mjs';
import { fold, stateOf } from './effects.mjs';
import { child } from './matrix.mjs';

const DRIVER = new URL('./driver.mjs', import.meta.url).pathname;
const ARGS = { Ik: { amount: 100 }, X: { to: 'a' }, Cp: { name: 'r' } };

function spawnDriver(cfg, crash = '') {
  const env = { PATH: process.env.PATH, R3_CFG: JSON.stringify(cfg), R3_CRASH: crash };
  const p = spawn(process.execPath, [DRIVER], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  const lines = []; let buf = '';
  const waiters = [];
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); lines.push(m); waiters.forEach((w) => w(m)); } catch { /* ignore */ } } });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  const t0 = Date.now();
  const done = new Promise((res) => p.on('exit', (code, signal) => res({ code, signal, ms: Date.now() - t0, lines, err: err.slice(0, 1500) })));
  const waitFor = (pred) => new Promise((res) => { const hit = lines.find(pred); if (hit) return res(hit); waiters.push((m) => { if (pred(m)) res(m); }); });
  return { p, done, waitFor, pid: p.pid };
}

function inspect(dir, runId) {
  const db = openDb(join(dir, 'ledger.db'));
  const ev = readEvents(db, runId);
  const st = fold(ev);
  let fenceOk = true, cur = 1;
  for (const e of ev) { if (e.kind === 'ledger.run.resumed') cur = e.body.fence; else if (e.fence !== cur) fenceOk = false; }
  const out = { state: stateOf(st.fx.get(1)), markers: st.fx.get(1)?.markers.map((m) => ({ attempt: m.attempt, fence: m.fence })) ?? [], settles: ev.filter((e) => e.kind === 'effects.effect.settled' && e.effect === 1).length, takeovers: st.resumed.length, reasons: ev.filter((e) => e.kind === 'ledger.run.resumed').map((e) => e.body.reason), dense: verifyDense(db, runId), fenceOk };
  db.close();
  const w = openWorld(dir); out.world = snapshot(w); w.db.close();
  return out;
}

const fresh = (tag) => ({ dir: mkdtempSync(join(tmpdir(), `r3-${tag}-`)), runId: randomUUID() });

export async function f1(variant) {
  const { dir, runId } = fresh('f1');
  const a = spawnDriver({ dir, runId, mode: 'block', stallAt: 'before_marker', stallMs: 1500, leaseMs: 600, proposal: { variant, args: ARGS[variant] }, fold: false });
  await a.waitFor((m) => m.phase === 'decided');
  const b = spawnDriver({ dir, runId, mode: 'recover', leaseMs: 600, waitMs: 5000, fenceCompute: false, fold: false });
  const [ra, rb] = await Promise.all([a.done, b.done]);
  const res = { test: 'F1', variant, aExit: ra.code, aPhase: ra.lines.at(-1), bTakeover: rb.lines.at(-1)?.takeover, bTakeoverMs: rb.lines.at(-1)?.takeoverMs, ...inspect(dir, runId) };
  res.pass = ra.code === 3 && ra.lines.at(-1)?.code === 'superseded' && res.markers.every((m) => m.fence === 2) && res.settles === 1 && res.dense && res.fenceOk && (variant === 'Ik' ? res.world.keyed === 1 : variant === 'X' ? res.world.sent === 1 : res.world.resource === 1);
  rmSync(dir, { recursive: true, force: true });
  return res;
}

export async function f2(variant, fenceCompute) {
  const { dir, runId } = fresh('f2');
  const a = spawnDriver({ dir, runId, mode: 'block', stallAt: 'in_call', stallMs: 2000, leaseMs: 600, proposal: { variant, args: ARGS[variant] }, fold: false });
  await a.waitFor((m) => m.phase === 'marker');
  const b = spawnDriver({ dir, runId, mode: 'recover', leaseMs: 600, waitMs: 5000, fenceCompute, fold: false });
  const [ra, rb] = await Promise.all([a.done, b.done]);
  const res = { test: fenceCompute ? 'F2-fenced' : 'F2-unfenced', variant, aExit: ra.code, aSignal: ra.signal, aLast: ra.lines.at(-1), bAction: rb.lines.at(-1)?.actions, fencedCompute: rb.lines.at(-1)?.fencedCompute, ...inspect(dir, runId) };
  const applied = variant === 'Ik' ? res.world.keyed : variant === 'X' ? res.world.sent : res.world.resource;
  res.applications = applied;
  res.atMostOnce = applied <= 1;
  res.pass = res.settles === 1 && res.dense && res.fenceOk && (fenceCompute ? res.atMostOnce && ra.signal === 'SIGKILL' : true);
  rmSync(dir, { recursive: true, force: true });
  return res;
}

export async function f3(liveHolder) {
  const { dir, runId } = fresh('f3');
  if (!liveHolder) {
    const a = child({ dir, runId, mode: 'run', leaseMs: 30000, proposal: { variant: 'X', args: ARGS.X } }, 'B4@1:1');
    const t0 = Date.now();
    const b = child({ dir, runId, mode: 'recover', leaseMs: 30000, waitMs: 0 });
    const res = { test: 'F3-dead-holder', aSignal: a.signal, bTakeover: b.msg?.takeover, bTakeoverMs: b.msg?.takeoverMs, bWallMs: Date.now() - t0, ...inspect(dir, runId) };
    res.pass = a.signal === 'SIGKILL' && b.msg?.takeover === 'holder_dead' && b.msg.takeoverMs < 1000 && res.state === 'settled:unknown';
    rmSync(dir, { recursive: true, force: true });
    return res;
  }
  const a = spawnDriver({ dir, runId, mode: 'block', stallAt: 'before_marker', stallMs: 3000, leaseMs: 30000, proposal: { variant: 'X', args: ARGS.X }, fold: false });
  await a.waitFor((m) => m.phase === 'decided');
  const b = child({ dir, runId, mode: 'recover', leaseMs: 30000, waitMs: 1000 });
  a.p.kill('SIGKILL');
  await a.done;
  const res = { test: 'F3-live-holder', bHeld: b.msg?.held ?? false, bExpiresInMs: b.msg?.expiresInMs, ...inspect(dir, runId) };
  res.pass = res.bHeld === true && res.takeovers === 0 && res.world.sent === 0;
  rmSync(dir, { recursive: true, force: true });
  return res;
}

export async function f4(variant, k = 4) {
  const { dir, runId } = fresh('f4');
  const a = child({ dir, runId, mode: 'run', leaseMs: 30000, proposal: { variant, args: ARGS[variant] }, fold: false }, 'B4@1:1');
  const rs = await Promise.all(Array.from({ length: k }, () => spawnDriver({ dir, runId, mode: 'recover', leaseMs: 30000, waitMs: 8000, fold: false }).done));
  const res = { test: 'F4-storm', variant, recoverers: k, aSignal: a.signal, outcomes: rs.map((r) => r.lines.at(-1)?.takeover ?? (r.lines.at(-1)?.held ? 'held' : r.lines.at(-1)?.refused ?? 'exit:' + r.code)), actions: rs.map((r) => JSON.stringify(r.lines.at(-1)?.actions ?? null)), ...inspect(dir, runId) };
  const applied = variant === 'Ik' ? res.world.keyed : variant === 'X' ? res.world.sent : res.world.resource;
  res.applications = applied;
  res.pass = res.settles === 1 && res.dense && res.fenceOk && applied === 1 && (variant !== 'X' || res.state === 'settled:unknown');
  rmSync(dir, { recursive: true, force: true });
  return res;
}
