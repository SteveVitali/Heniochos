// THROWAWAY spike leg for unit T1: the same projection exported unchanged to a generic OTLP backend (Jaeger v2,
// in-memory storage). Checks parent chains, span links, span events, re-export behaviour and whether a delete exists.
// Usage: node spikes/T1-otel-export/run-jaeger.mjs [--reps 5]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Keystore, ContentStore } from './lib/content-store.mjs';
import { makeConversation } from './lib/ledger-fixture.mjs';
import { project, traceIdOf } from './lib/project.mjs';
import { makeResource, toReadableSpans, exportSpans } from './lib/export.mjs';

const here = dirname(fileURLToPath(import.meta.url)); const OUT = join(here, 'out'); mkdirSync(OUT, { recursive: true });
const i = process.argv.indexOf('--reps'); const REPS = i > 0 ? Number(process.argv[i + 1]) : 5;
const OTLP = 'http://127.0.0.1:4318/v1/traces'; const Q = 'http://127.0.0.1:16686';
let seed = 777; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const now = () => performance.now(); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function trace(tid) { const r = await fetch(`${Q}/api/traces/${tid}`); if (r.status !== 200) return []; const j = await r.json(); return j.data?.[0]?.spans ?? []; }
async function waitVisible(tid, n, timeoutMs = 20000) { const t0 = now(); while (now() - t0 < timeoutMs) { if ((await trace(tid)).length >= n) return now() - t0; await sleep(20); } return null; }
const res = { startedAt: new Date().toISOString(), reps: [] };
for (let r = 0; r <= REPS; r++) {
  const ks = new Keystore(); const st = new ContentStore(ks);
  const conv = makeConversation({ startMs: Date.now() - 120000, rng, store: st, secretToken: 'HENIOCHOS_FAKE_SECRET_1' });
  const p = project({ runs: conv.runs, store: st, profile: { content: 'none' } });
  const tid = traceIdOf(conv.rootRunId); const n = p.spans.filter((s) => s.traceId === tid).length;
  const t0 = now(); const e = await exportSpans(OTLP, toReadableSpans(p.spans, makeResource()));
  const vis = await waitVisible(tid, n); const total = now() - t0;
  const got = await trace(tid); const byId = new Map(got.map((s) => [s.spanID, s]));
  const sent = new Map(p.spans.map((s) => [s.spanId, s]));
  let parentOk = 0, events = 0;
  for (const s of got) { const ref = (s.references ?? []).find((x) => x.refType === 'CHILD_OF'); if ((ref?.spanID) === sent.get(s.spanID)?.parentSpanId) parentOk++; events += (s.logs ?? []).length; }
  const scorer = p.spans.find((s) => s.meta.type === 'measurement'); await waitVisible(scorer.traceId, 1);
  const sg = await trace(scorer.traceId); const followsFrom = (sg[0]?.references ?? []).filter((x) => x.refType === 'FOLLOWS_FROM' && x.traceID === tid).length;
  res.reps.push({ rep: r, warmup: r === 0, spans: n, received: got.length, exportMs: e.ms, code: e.code, visibleMs: vis, totalMs: total, parentOk, eventsReceived: events, scorerLinkAsFollowsFrom: followsFrom,
    tags: Object.keys(Object.fromEntries((got[0]?.tags ?? []).map((t) => [t.key, 1]))).length });
  if (r === 1) {
    // re-export the same ids: does the backend dedupe, duplicate or update?
    await exportSpans(OTLP, toReadableSpans(p.spans.map((s) => ({ ...s, attributes: { ...s.attributes, 'heniochos.export.profile': 'reexport-2' } })), makeResource()));
    await sleep(1000); const again = await trace(tid);
    res.reexport = { before: got.length, after: again.length, distinctSpanIds: new Set(again.map((s) => s.spanID)).size };
    // is there a delete endpoint for a trace?
    const d = await fetch(`${Q}/api/traces/${tid}`, { method: 'DELETE' }); res.deleteProbe = { status: d.status, body: (await d.text()).slice(0, 120) };
  }
}
const m = res.reps.filter((x) => !x.warmup).map((x) => x.visibleMs).sort((a, b) => a - b);
res.summary = { n: m.length, medianVisibleMs: m[Math.floor(m.length / 2)], minVisibleMs: m[0], maxVisibleMs: m[m.length - 1] };
res.finishedAt = new Date().toISOString();
writeFileSync(join(OUT, 'jaeger-results.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
