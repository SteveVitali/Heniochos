// THROWAWAY R2 spike: aggregate out/raw.jsonl into out/summary.json and out/summary.md.
// Per condition: median across replicates (warm-up excluded) with [min-max] of the per-replicate values.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "out");
const rawPath = process.argv[2] ?? join(OUT, "raw.jsonl");
const lines = readFileSync(rawPath, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const env = lines.find((l) => l.section === "env");
const end = lines.find((l) => l.section === "end");
const checks = lines.filter((l) => l.section === "checks");
const bench = lines.filter((l) => l.section === "bench");
const errors = bench.filter((b) => b.error);
const byCond = new Map();
for (const b of bench) {
  if (b.warmup || b.error) continue;
  if (!byCond.has(b.cond)) byCond.set(b.cond, []);
  byCond.get(b.cond).push(b);
}
const warmups = bench.filter((b) => b.warmup).length;
const med = (xs) => {
  const s = xs.filter((x) => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return { med: m, min: s[0], max: s[s.length - 1], n: s.length };
};
const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
const M = (reps, p) => med(reps.map((r) => get(r, p)));
const fmt = (x, d = 0) => (x == null ? "n/a" : `${x.med.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d })} [${x.min.toLocaleString("en-US", { maximumFractionDigits: d })}–${x.max.toLocaleString("en-US", { maximumFractionDigits: d })}]`);

const summary = {};
for (const [id, reps] of byCond) {
  const r0 = reps[0];
  const totalEvents = (r0.write?.events ?? 0) + (r0.bulk?.events ?? 0);
  summary[id] = {
    n: reps.length,
    settings: r0.settings,
    node: r0.node ?? "v26.12.0", // concurrent writers run on the default runtime (conditions.json has no node override for them)
    conc: r0.conc ?? 1,
    events: r0.write.events,
    commits: r0.write.commits,
    commits_per_s: M(reps, "write.commits_per_s"),
    events_per_s: M(reps, "write.events_per_s"),
    commit_p50_us: M(reps, "write.commit_us.p50"),
    commit_p90_us: M(reps, "write.commit_us.p90"),
    commit_p99_us: M(reps, "write.commit_us.p99"),
    commit_max_us: M(reps, "write.commit_us.max"),
    prep_p50_us: M(reps, "write.prep_us.p50"),
    prep_p99_us: M(reps, "write.prep_us.p99"),
    per_event_us: M(reps, "write.per_event_us_mean"),
    write_ms: M(reps, "write.ms"),
    wall_ms: M(reps, "write.wall_ms"),
    row_bytes_per_event: M(reps, "write.row_bytes_per_event"),
    blob_bytes_plain: M(reps, "write.blob_bytes_plain"),
    blob_bytes_stored: M(reps, "write.blob_bytes_stored"),
    blobs_sent: M(reps, "write.blobs_sent"),
    bulk_events_per_s: M(reps, "bulk.events_per_s"),
    store_events_bytes: M(reps, "sizes.events_bytes"),
    store_blobs_bytes: M(reps, "sizes.blobs_bytes"),
    store_file_bytes: M(reps, "sizes.file_bytes"),
    store_events_bytes_per_event: med(reps.map((r) => (r.sizes?.events_bytes != null ? r.sizes.events_bytes / ((r.write?.events ?? 0) + (r.bulk?.events ?? 0)) : null))),
    store_blob_bytes_per_run: med(reps.map((r) => (r.sizes?.blobs_bytes != null ? r.sizes.blobs_bytes / (1 + (r.bulk?.runs ?? 0)) : null))),
    total_events_in_store: totalEvents,
    replay_p50_us: M(reps, "read.replay_us.p50"),
    replay_events_per_s: M(reps, "read.replay_events_per_s"),
    tail_p50_us: M(reps, "read.tail_us.p50"),
    tail_p99_us: M(reps, "read.tail_us.p99"),
    lookup_p50_us: M(reps, "read.lookup_us.p50"),
    lookup_p99_us: M(reps, "read.lookup_us.p99"),
    blob_p50_us: M(reps, "read.blob_us.p50"),
    blob_p99_us: M(reps, "read.blob_us.p99"),
    request_rebuild_p50_us: M(reps, "read.request_rebuild_us.p50"),
    chain_verify_ms: M(reps, "read.chain.ms"),
    chain_ok: reps.map((r) => r.read?.chain?.ok ?? null),
    projection_ms: M(reps, "read.projection.ms"),
    projection_events: r0.read?.projection?.events ?? null,
    blob_states: r0.read?.blob_states,
    request_states: r0.read?.request_states,
    kinds: r0.kinds,
    effects: r0.write.effects,
    steps: r0.write.steps,
  };
}

// OBS-K1-003: durable write volume per model step and per tool call (from the per-kind counters)
const STEP_KERNEL = ["ledger.step.opened", "model.call.requested", "model.call.completed", "ledger.step.closed"];
const STEP_BUDGET = ["budget.reservation.made", "budget.usage.consumed", "budget.limit.warned"];
const TOOL = ["effects.effect.intended", "authority.decision.recorded", "effects.effect.dispatched", "sandbox.exec.completed", "effects.effect.settled"];
function volume(id) {
  const s = summary[id];
  if (!s?.kinds) return null;
  const sum = (ks) => ks.reduce((a, k) => ({ n: a.n + (s.kinds[k]?.n ?? 0), bytes: a.bytes + (s.kinds[k]?.bytes ?? 0) }), { n: 0, bytes: 0 });
  const k = sum(STEP_KERNEL);
  const b = sum(STEP_BUDGET);
  const t = sum(TOOL);
  const dir = s.kinds["kernel.directive.issued"] ?? { n: 0, bytes: 0 };
  const compactions = s.kinds["context.compaction.recorded"]?.n ?? 0;
  return {
    steps: s.steps,
    effects: s.effects,
    kernel_events_per_step: +(k.n / s.steps).toFixed(3),
    kernel_bytes_per_step: Math.round(k.bytes / s.steps),
    budget_events_per_step: +(b.n / s.steps).toFixed(3),
    budget_bytes_per_step: Math.round(b.bytes / s.steps),
    tool_events_per_call: +(t.n / s.effects).toFixed(3),
    tool_bytes_per_call: Math.round(t.bytes / s.effects),
    directive_events_total: dir.n,
    directive_bytes_total: dir.bytes,
    directive_split: dir.n ? { model_step: s.steps, dispatch: s.effects, compact: compactions, finish: dir.n - s.steps - s.effects - compactions } : null,
    all_events: Object.values(s.kinds).reduce((a, x) => a + x.n, 0),
    all_row_bytes: Object.values(s.kinds).reduce((a, x) => a + x.bytes, 0),
  };
}
const vol = Object.fromEntries(Object.keys(summary).map((id) => [id, volume(id)]));

const rawSha = createHash("sha256").update(readFileSync(rawPath)).digest("hex");
writeFileSync(join(OUT, "summary.json"), JSON.stringify({ raw_sha256: rawSha, env, end, warmups_discarded: warmups, errors: errors.map((e) => ({ cond: e.cond, rep: e.rep, error: e.error })), checks, summary, volume: vol }, null, 1));

const ids = [...byCond.keys()];
const md = [];
md.push(`# R2 spike summary\n\nraw: ${rawPath} sha256 ${rawSha}\nstarted ${env?.started} finished ${end?.finished}; warm-ups discarded ${warmups}; errors ${errors.length}\n`);
md.push(`## Write path (one 200-step run per replicate; median [min–max] over N replicates)\n`);
md.push(`| condition | N | node | events | commits | commits/s | events/s | commit p50 µs | commit p99 µs | encode p50 µs | row bytes/event |\n|---|---|---|---|---|---|---|---|---|---|---|`);
for (const id of ids) {
  const s = summary[id];
  md.push(`| ${id} | ${s.n} | ${s.node} | ${s.events} | ${s.commits} | ${fmt(s.commits_per_s)} | ${fmt(s.events_per_s)} | ${fmt(s.commit_p50_us)} | ${fmt(s.commit_p99_us)} | ${fmt(s.prep_p50_us, 1)} | ${fmt(s.row_bytes_per_event, 1)} |`);
}
md.push(`\n## Storage (per replicate store: 1 timed run + bulk runs)\n`);
md.push(`| condition | events in store | event bytes on disk / event | blob bytes on disk / run | blob bytes plain / run (sent) | blobs sent / run | bulk events/s |\n|---|---|---|---|---|---|---|`);
for (const id of ids) {
  const s = summary[id];
  md.push(`| ${id} | ${s.total_events_in_store} | ${fmt(s.store_events_bytes_per_event, 1)} | ${fmt(s.store_blob_bytes_per_run)} | ${fmt(s.blob_bytes_plain)} | ${fmt(s.blobs_sent)} | ${fmt(s.bulk_events_per_s)} |`);
}
md.push(`\n## Read path\n`);
md.push(`| condition | replay p50 µs (run of ~2,400 events, decode + fold) | replay events/s | tail p50 / p99 µs | lookup p50 / p99 µs | blob read p50 / p99 µs | request rebuild p50 µs | chain verify ms | projection rebuild ms (events) |\n|---|---|---|---|---|---|---|---|---|`);
for (const id of ids) {
  const s = summary[id];
  if (s.conc > 1) continue;
  md.push(`| ${id} | ${fmt(s.replay_p50_us)} | ${fmt(s.replay_events_per_s)} | ${fmt(s.tail_p50_us)} / ${fmt(s.tail_p99_us)} | ${fmt(s.lookup_p50_us, 1)} / ${fmt(s.lookup_p99_us, 1)} | ${fmt(s.blob_p50_us, 1)} / ${fmt(s.blob_p99_us, 1)} | ${fmt(s.request_rebuild_p50_us)} | ${fmt(s.chain_verify_ms, 2)} | ${fmt(s.projection_ms, 1)} (${s.projection_events}) |`);
}
md.push(`\n## Write volume per model step and per tool call (OBS-K1-003; row bytes as stored, envelope + metadata body)\n`);
md.push(`| condition | kernel events/step | kernel bytes/step | budget events/step | budget bytes/step | tool events/call | tool bytes/call | directive events (bytes) | all events | all row bytes |\n|---|---|---|---|---|---|---|---|---|---|`);
for (const id of ids) {
  const v = vol[id];
  if (!v || summary[id].conc > 1) continue;
  md.push(`| ${id} | ${v.kernel_events_per_step} | ${v.kernel_bytes_per_step} | ${v.budget_events_per_step} | ${v.budget_bytes_per_step} | ${v.tool_events_per_call} | ${v.tool_bytes_per_call} | ${v.directive_events_total}${v.directive_split ? ` (${v.directive_bytes_total} B; ${v.directive_split.model_step} model_step + ${v.directive_split.dispatch} dispatch + ${v.directive_split.compact} compact + ${v.directive_split.finish} finish)` : ""} | ${v.all_events} | ${v.all_row_bytes} |`);
}
md.push(`\n## Mechanism checks\n`);
for (const c of checks) md.push(`- ${c.cond} (${c.node}): \`${JSON.stringify(c.results ?? c.error)}\``);
md.push(`\n## Durability settings per arm\n`);
const seen = new Set();
for (const id of ids) {
  const st = JSON.stringify(summary[id].settings);
  if (seen.has(st)) continue;
  seen.add(st);
  md.push(`- ${id}: \`${st}\``);
}
if (errors.length) md.push(`\n## Errors\n\n${errors.map((e) => `- ${e.cond} rep ${e.rep}: ${e.error}`).join("\n")}`);
writeFileSync(join(OUT, "summary.md"), md.join("\n") + "\n");
console.log(md.join("\n"));

// ---- sheet tables: one row per replicate (write path) and variance per condition (CONVENTIONS §9.2)
const per = [];
per.push(`| condition | rep | events | commits | write ms (or wall ms) | groups/s | commit p50 µs | commit p99 µs | replay p50 µs | loadavg (1 min) |\n|---|---|---|---|---|---|---|---|---|---|`);
for (const b of bench) {
  if (b.error) {
    per.push(`| ${b.cond} | ${b.rep}${b.warmup ? " (warm-up, discarded)" : ""} | error | | | | | | | |`);
    continue;
  }
  const w = b.write;
  per.push(`| ${b.cond} | ${b.rep}${b.warmup ? " (warm-up, discarded)" : ""} | ${w.events} | ${w.commits} | ${w.ms ?? w.wall_ms} | ${w.commits_per_s} | ${w.commit_us.p50} | ${w.commit_us.p99} | ${b.read?.replay_us?.p50 ?? "n/a"} | ${b.loadavg?.[0]?.toFixed(2) ?? ""} |`);
}
const stats = (xs) => {
  const n = xs.length;
  const mean = xs.reduce((a, x) => a + x, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1));
  const s = [...xs].sort((a, b) => a - b);
  const q = (p) => s[Math.floor(p * (n - 1))] + (s[Math.ceil(p * (n - 1))] - s[Math.floor(p * (n - 1))]) * (p * (n - 1) - Math.floor(p * (n - 1)));
  return { n, mean, median: q(0.5), sd, min: s[0], max: s[n - 1], iqr: [q(0.25), q(0.75)] };
};
const vt = [];
vt.push(`| condition | metric | N | mean | median | sd | min | max | IQR | not-scorable |\n|---|---|---|---|---|---|---|---|---|---|`);
for (const [id, reps] of byCond) {
  for (const [label, path] of [["commit p50 µs", "write.commit_us.p50"], ["commit p99 µs", "write.commit_us.p99"], ["groups/s", "write.commits_per_s"]]) {
    const st = stats(reps.map((r) => get(r, path)));
    const f = (x) => x.toLocaleString("en-US", { maximumFractionDigits: 1 });
    vt.push(`| ${id} | ${label} | ${st.n} | ${f(st.mean)} | ${f(st.median)} | ${f(st.sd)} | ${f(st.min)} | ${f(st.max)} | ${f(st.iqr[0])}–${f(st.iqr[1])} | 0 |`);
  }
}
writeFileSync(join(OUT, "sheet-tables.md"), `## per-replicate write path\n\n${per.join("\n")}\n\n## variance\n\n${vt.join("\n")}\n`);
