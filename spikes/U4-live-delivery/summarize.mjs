// THROWAWAY U4 spike — out/raw-<tag>.jsonl -> out/summary-<tag>.json + out/summary-<tag>.md. Not product code.
// Latency = consumer's delivery instant of a commit group's last event minus the writer's COMMIT-acknowledged
// instant (both process.hrtime.bigint(), host-wide monotonic). Percentiles are nearest-rank.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tag = process.argv[2] ?? process.version;
const lines = fs.readFileSync(path.join(here, 'out', `raw-${tag}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const pct = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))]; };
const us = (a, b) => Number(BigInt(a) - BigInt(b)) / 1000;
const f = (x) => (Number.isFinite(x) ? (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1)) : 'n/a');

const env = lines.find((l) => l.t === 'env');
const clock = lines.find((l) => l.t === 'clock');
const clk = clock ? { n: clock.rows.length, inside: clock.rows.filter((r) => r.inside).length,
  maxAbsOffsetUs: Math.max(...clock.rows.map((r) => Math.abs(r.offsetNs))) / 1000, p50RttUs: pct(clock.rows.map((r) => r.rttNs), 50) / 1000 } : null;

const byCond = new Map();
for (const l of lines.filter((x) => x.t === 'rep')) {
  const deliv = new Map(); // `${run}:${seq}` -> rec
  const order = new Map(); // run -> [seq...]
  for (const r of l.consumer.recs) { deliv.set(`${r.run}:${r.seq}`, r); (order.get(r.run) ?? order.set(r.run, []).get(r.run)).push(r.seq); }
  const lat = []; const latSent = []; const wake = []; const read = []; const notify = []; let missing = 0;
  const notes = new Map((l.consumer.notes ?? []).map((n) => [`${n.run}:${n.last}`, n]));
  let expected = 0;
  for (const recs of l.writers) for (const w of recs) {
    expected += 3;
    const d = deliv.get(`${w.run}:${w.last}`);
    if (!d) { missing++; continue; }
    lat.push(us(d.tDel, w.tAck)); latSent.push(us(d.tDel, w.tBefore)); wake.push(us(d.tDetect, w.tAck)); read.push(us(d.tDel, d.tDetect));
    const n = notes.get(`${w.run}:${w.last}`); if (n) notify.push(us(n.tN, w.tAck));
  }
  let dup = 0; let outOfOrder = 0; let delivered = 0;
  for (const [, seqs] of order) { delivered += seqs.length; for (let i = 1; i < seqs.length; i++) { if (seqs[i] === seqs[i - 1]) dup++; else if (seqs[i] < seqs[i - 1]) outOfOrder++; } }
  const s = l.consumer.stats ?? {};
  const cpuPct = s.wallUs ? (100 * (s.cpuUserUs + s.cpuSysUs)) / s.wallUs : NaN;
  const row = { rep: l.rep, warm: l.warm, groups: lat.length + missing, missingGroups: missing, eventsExpected: expected, eventsDelivered: delivered, dup, outOfOrder,
    negative: lat.filter((x) => x < 0).length,
    lat: { p50: pct(lat, 50), p90: pct(lat, 90), p99: pct(lat, 99), max: pct(lat, 100), min: pct(lat, 0) },
    latFromCommitSent: { p50: pct(latSent, 50), p99: pct(latSent, 99) },
    wake: { p50: pct(wake, 50), p99: pct(wake, 99) }, read: { p50: pct(read, 50), p99: pct(read, 99) },
    notify: notify.length ? { p50: pct(notify, 50), p99: pct(notify, 99), n: notify.length } : null,
    consumerCpuPctOfCore: cpuPct, stats: s, samples: lat };
  (byCond.get(l.cond) ?? byCond.set(l.cond, { cfg: l.cfg, reps: [] }).get(l.cond)).reps.push(row);
}

const out = { env, clock: clk, conditions: {} };
const md = [];
md.push(`# U4 live-delivery spike summary — ${tag}`, '', `Node ${env?.node}, SQLite ${env?.sqlite}, ${env?.platform}/${env?.arch}; started ${env?.startedAt}`, '');
if (clk) md.push(`Clock check: ${clk.inside}/${clk.n} child stamps inside the parent's send/receive bracket; max |offset| ${f(clk.maxAbsOffsetUs)} µs; RTT p50 ${f(clk.p50RttUs)} µs`, '');
const rtt = lines.find((l) => l.t === 'pgrtt');
if (rtt) { out.pgRtt = { n: rtt.us.length, p50: pct(rtt.us, 50), p99: pct(rtt.us, 99), max: pct(rtt.us, 100) };
  md.push(`Postgres round-trip baseline (SELECT 1, host to container): n ${rtt.us.length}, p50 ${f(out.pgRtt.p50)} µs, p99 ${f(out.pgRtt.p99)} µs, max ${f(out.pgRtt.max)} µs`, ''); }
md.push('| condition | measured reps | warm-ups | groups/rep | p50 µs (pooled) | p99 µs (pooled) | max µs | per-rep p50 range | per-rep p99 range | wake p50 / p99 µs | read p50 / p99 µs | notify p50 / p99 µs | missing / dup / out-of-order | negatives | consumer CPU % of a core (median) |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [id, c] of byCond) {
  const m = c.reps.filter((r) => !r.warm); const w = c.reps.filter((r) => r.warm);
  const pooled = m.flatMap((r) => r.samples);
  const wakeP = m.map((r) => r.wake); const readP = m.map((r) => r.read);
  const agg = { measuredReps: m.length, warmups: w.length, groupsPerRep: m[0]?.groups,
    pooled: { n: pooled.length, p50: pct(pooled, 50), p90: pct(pooled, 90), p99: pct(pooled, 99), max: pct(pooled, 100) },
    perRepP50: [Math.min(...m.map((r) => r.lat.p50)), Math.max(...m.map((r) => r.lat.p50))],
    perRepP99: [Math.min(...m.map((r) => r.lat.p99)), Math.max(...m.map((r) => r.lat.p99))],
    missing: m.reduce((a, r) => a + r.missingGroups, 0), dup: m.reduce((a, r) => a + r.dup, 0), outOfOrder: m.reduce((a, r) => a + r.outOfOrder, 0),
    eventsExpected: m.reduce((a, r) => a + r.eventsExpected, 0), eventsDelivered: m.reduce((a, r) => a + r.eventsDelivered, 0),
    negatives: m.reduce((a, r) => a + r.negative, 0),
    cpuMedian: pct(m.map((r) => r.consumerCpuPctOfCore).filter(Number.isFinite), 50),
    meanPollPeriodMs: m[0]?.stats?.checks ? pct(m.map((r) => r.stats.wallUs / r.stats.checks / 1000), 50) : null,
    wakeSources: m[0]?.stats?.wakes ? m.reduce((a, r) => ({ poll: a.poll + r.stats.wakes.poll, watch: a.watch + r.stats.wakes.watch }), { poll: 0, watch: 0 }) : null,
    notificationsPerGroup: m[0]?.stats?.notifications != null ? m.reduce((a, r) => a + r.stats.notifications, 0) / m.reduce((a, r) => a + r.groups, 0) : null,
    readsPerGroup: m[0]?.stats?.reads != null ? m.reduce((a, r) => a + r.stats.reads, 0) / m.reduce((a, r) => a + r.groups, 0) : null,
    wakeMedianOfP50: pct(wakeP.map((x) => x.p50), 50), wakeMedianOfP99: pct(wakeP.map((x) => x.p99), 50),
    readMedianOfP50: pct(readP.map((x) => x.p50), 50), readMedianOfP99: pct(readP.map((x) => x.p99), 50),
    notifyMedianOfP50: m[0]?.notify ? pct(m.map((r) => r.notify.p50), 50) : null, notifyMedianOfP99: m[0]?.notify ? pct(m.map((r) => r.notify.p99), 50) : null,
    reps: c.reps.map(({ samples, ...r }) => r) };
  out.conditions[id] = { cfg: c.cfg, ...agg };
  md.push(`| ${id} | ${agg.measuredReps} | ${agg.warmups} | ${agg.groupsPerRep} | ${f(agg.pooled.p50)} | ${f(agg.pooled.p99)} | ${f(agg.pooled.max)} | ${f(agg.perRepP50[0])}–${f(agg.perRepP50[1])} | ${f(agg.perRepP99[0])}–${f(agg.perRepP99[1])} | ${f(agg.wakeMedianOfP50)} / ${f(agg.wakeMedianOfP99)} | ${f(agg.readMedianOfP50)} / ${f(agg.readMedianOfP99)} | ${agg.notifyMedianOfP50 == null ? '—' : `${f(agg.notifyMedianOfP50)} / ${f(agg.notifyMedianOfP99)}`} | ${agg.missing} / ${agg.dup} / ${agg.outOfOrder} | ${agg.negatives} | ${f(agg.cpuMedian)} |`);
}
md.push('', '| condition | mean poll period ms (median over reps) | wake sources (poll / watch) | notifications per group | cursor reads per group |', '|---|---|---|---|---|');
for (const [id, a] of Object.entries(out.conditions)) md.push(`| ${id} | ${a.meanPollPeriodMs == null ? '—' : a.meanPollPeriodMs.toFixed(2)} | ${a.wakeSources ? `${a.wakeSources.poll} / ${a.wakeSources.watch}` : '—'} | ${a.notificationsPerGroup == null ? '—' : a.notificationsPerGroup.toFixed(3)} | ${a.readsPerGroup == null ? '—' : a.readsPerGroup.toFixed(3)} |`);
md.push('', '## Per replicate (latency µs: p50 / p99 / max)', '', '| condition | rep | warm-up | p50 | p99 | max | events delivered / expected |', '|---|---|---|---|---|---|---|');
for (const [id, c] of byCond) for (const r of c.reps) md.push(`| ${id} | ${r.rep} | ${r.warm ? 'yes (discarded)' : 'no'} | ${f(r.lat.p50)} | ${f(r.lat.p99)} | ${f(r.lat.max)} | ${r.eventsDelivered} / ${r.eventsExpected} |`);
fs.writeFileSync(path.join(here, 'out', `summary-${tag}.json`), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(here, 'out', `summary-${tag}.md`), md.join('\n') + '\n');
console.log(md.slice(0, 6 + byCond.size).join('\n'));
