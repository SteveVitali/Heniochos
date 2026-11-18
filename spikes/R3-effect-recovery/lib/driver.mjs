// Child-process entry for the R3 spike. Modes: run | recover | approve | block.
// Config arrives as JSON in R3_CFG; crash points in R3_CRASH ("B4@1:1,B4@2:1").
import { join } from 'node:path';
import { openDb, createRun, takeover, AppendError } from './ledger.mjs';
import { openWorld } from './world.mjs';
import { Gate } from './effects.mjs';

const cfg = JSON.parse(process.env.R3_CFG);
const crashes = new Set((process.env.R3_CRASH ?? '').split(',').filter(Boolean));
const crash = (b, n, a) => { if (crashes.has(`${b}@${n}:${a}`)) process.kill(process.pid, 'SIGKILL'); };
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const busyWait = (ms) => { const end = Date.now() + ms; while (Date.now() < end) { /* block the event loop: no heartbeat can run */ } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const db = openDb(join(cfg.dir, 'ledger.db'));
const world = openWorld(cfg.dir);
const runId = cfg.runId;

// The deterministic "strategy": the recorded proposal yields effect 1 with the same arguments.
function decideAndRun(gate, proposal, { verdict = 'permit', liveUnknown = false } = {}) {
  const { folded } = gate.begin(1, proposal.variant, { args: proposal.args, verdict, task: proposal.task });
  crash('B1a', 1, 0);
  if (verdict === 'ask') return 'pending';
  if (!folded) crash('B1b', 1, 1);
  const r = gate.attempt(1, 1, { prefolded: folded, liveUnknown });
  return r.pending ? 'task_pending' : r.unknown ? 'live_unknown' : 'settled';
}

async function main() {
  if (cfg.mode === 'run' || cfg.mode === 'block') {
    const w = createRun(db, runId, cfg.leaseMs ?? 30000);
    w.startHeartbeat(() => { /* lease lost: R3 §5.4 hard stop happens at the next append */ });
    const gate = new Gate({ writer: w, world, runId, runDir: cfg.dir, crash, fold: cfg.fold !== false });
    w.append([{ kind: 'ledger.step.opened', body: { step: 1 } }, { kind: 'model.call.completed', body: { proposal: cfg.proposal } }, { kind: 'ledger.step.closed', body: {} }]);
    crash('B0', 1, 0);
    if (cfg.mode === 'block') {
      // Fence leg: decide, then stall (blocked event loop) before or inside the dispatch.
      const { folded } = gate.begin(1, cfg.proposal.variant, { args: cfg.proposal.args });
      out({ mode: 'block', phase: 'decided', pid: process.pid });
      if (cfg.stallAt === 'before_marker') busyWait(cfg.stallMs);
      try {
        if (cfg.stallAt === 'in_call') {
          w.append([{ kind: 'effects.effect.dispatched', effect: 1, attempt: 1, body: {} }]);
          out({ mode: 'block', phase: 'marker', pid: process.pid });
          busyWait(cfg.stallMs); // the external call is slow; the heartbeat cannot run
          const { perform } = await import('./world.mjs');
          const res = perform(world, cfg.proposal.variant, (await import('./effects.mjs')).effectKey(runId, 1), cfg.proposal.args, () => {});
          out({ mode: 'block', phase: 'applied', pid: process.pid });
          w.append([{ kind: 'effects.effect.settled', effect: 1, attempt: 1, body: { outcome: 'ok', result: res.value } }]);
        } else {
          gate.attempt(1, 1, { prefolded: folded });
        }
        out({ mode: 'block', phase: 'settled' });
      } catch (e) {
        if (e instanceof AppendError) { out({ mode: 'block', phase: 'refused', code: e.code }); process.exit(3); }
        throw e;
      }
      w.release(); return;
    }
    const r = decideAndRun(gate, cfg.proposal, { verdict: cfg.ask ? 'ask' : 'permit', liveUnknown: cfg.liveUnknown });
    if (r === 'settled') gate.makeVisible();
    w.stopHeartbeat();
    out({ mode: 'run', result: r });
    return;
  }

  // recover | approve: take the run over (waiting while a live holder's lease is valid).
  const started = Date.now();
  let t;
  for (;;) {
    t = takeover(db, runId, cfg.leaseMs ?? 30000);
    if (!t.held) break;
    if (Date.now() - started > (cfg.waitMs ?? 0)) { out({ mode: cfg.mode, held: true, holderPid: t.holderPid, expiresInMs: t.expiresInMs }); return; }
    await sleep(20);
  }
  const takeoverMs = Date.now() - started;
  const w = t.writer;
  w.startHeartbeat(() => {});
  // Compute fencing (R3 §5.5): stop the superseded holder's executions before recovering.
  let fencedCompute = false;
  if (cfg.fenceCompute !== false && (t.reason === 'lease_expired' || t.reason === 'operator') && t.previousPid && t.previousPid !== process.pid) {
    try { process.kill(t.previousPid, 'SIGKILL'); fencedCompute = true; } catch { /* already gone */ }
  }
  const gate = new Gate({ writer: w, world, runId, runDir: cfg.dir, crash, fold: cfg.fold !== false });
  let actions = [];
  try {
    if (cfg.mode === 'approve') {
      w.append([{ kind: 'authority.approval.resolved', effect: 1, body: { verdict: 'permit', argsDigest: gate.state().fx.get(1).intent.argsDigest } }]);
      gate.attempt(1, 1);
      actions.push([1, 'approved_dispatch']);
    } else {
      actions = gate.recoverAll();
      const st = gate.state();
      if (st.proposal && ![...st.fx.values()].some((f) => f.intent.role === 'call')) actions.push([1, 'redecided:' + decideAndRun(gate, st.proposal)]); // B0
    }
    gate.makeVisible();
  } catch (e) {
    if (e instanceof AppendError) { out({ mode: cfg.mode, refused: e.code }); process.exit(3); }
    throw e;
  }
  w.release();
  out({ mode: cfg.mode, takeover: t.reason, takeoverMs, fencedCompute, actions });
}

main().catch((e) => { process.stderr.write(String(e?.stack ?? e) + '\n'); process.exit(2); });
