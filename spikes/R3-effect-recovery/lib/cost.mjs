// Cost leg (R3 §3.10): what the separate dispatch-marker commit costs per effect on the SQLite tier
// (WAL, synchronous=FULL), against folding the marker into the decide group.
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { openDb, createRun } from './ledger.mjs';
import { openWorld } from './world.mjs';
import { Gate } from './effects.mjs';

const here = new URL('..', import.meta.url).pathname;
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

export function arm(folded, effects = 200) {
  const dir = mkdtempSync(join(here, 'out', 'cost-')); // on the repo disk (ext4), not a tmpfs
  const runId = randomUUID();
  const db = openDb(join(dir, 'ledger.db'));
  const w = createRun(db, runId, 30000);
  const gate = new Gate({ writer: w, world: openWorld(dir), runId, runDir: dir, crash: () => {}, fold: folded });
  const pre = [], total = [];
  for (let n = 1; n <= effects; n++) {
    const t0 = process.hrtime.bigint();
    // Variant In: foldable; with fold=false the marker is its own commit (the rule for compensable and irreversible).
    const { folded: f } = gate.begin(n, 'In', { args: { value: 'v1' } });
    if (!f) w.append([{ kind: 'effects.effect.dispatched', effect: n, attempt: 1, body: {} }]);
    const t1 = process.hrtime.bigint();
    gate.writer.append([{ kind: 'effects.effect.settled', effect: n, attempt: 1, body: { outcome: 'ok' } }]);
    const t2 = process.hrtime.bigint();
    pre.push(Number(t1 - t0) / 1000); total.push(Number(t2 - t0) / 1000);
  }
  db.close(); rmSync(dir, { recursive: true, force: true });
  return { folded, effects, preDispatchUs: { p50: pct(pre, 0.5), p99: pct(pre, 0.99), mean: pre.reduce((a, b) => a + b, 0) / pre.length }, perEffectUs: { p50: pct(total, 0.5), p99: pct(total, 0.99) } };
}
