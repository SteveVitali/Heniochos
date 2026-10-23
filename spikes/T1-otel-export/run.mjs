// THROWAWAY spike entry point for unit T1 (see README.md). Local only, no credentials, no paid calls.
// Usage: node spikes/T1-otel-export/run.mjs [--reps 7] [--base http://127.0.0.1:6006]
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProtobufTraceSerializer } from '@opentelemetry/otlp-transformer';
import { Keystore, ContentStore } from './lib/content-store.mjs';
import { makeConversation } from './lib/ledger-fixture.mjs';
import { project, requirementCheck, traceIdOf } from './lib/project.mjs';
import { makeResource, toReadableSpans, toLogRecords, exportSpans, exportLogs } from './lib/export.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REPS = Number(arg('--reps', 7)); const BASE = arg('--base', 'http://127.0.0.1:6006');
const OUT = join(here, 'out'); mkdirSync(OUT, { recursive: true });
const SECRET = 'HENIOCHOS_FAKE_SECRET_424242'; // a fake marker matched by the spike's redactor rule; not a credential format
const REDACT = [/HENIOCHOS_FAKE_SECRET_[0-9]+/g];
let seed = 20261023; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => performance.now();
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const stats = (xs) => ({ n: xs.length, mean: xs.reduce((a, b) => a + b, 0) / xs.length, median: pct(xs, 0.5), min: Math.min(...xs), max: Math.max(...xs),
  sd: Math.sqrt(xs.reduce((a, b) => a + (b - xs.reduce((c, d) => c + d, 0) / xs.length) ** 2, 0) / Math.max(1, xs.length - 1)) });
const get = async (path) => { const r = await fetch(BASE + path); return { status: r.status, body: r.status === 200 ? await r.json() : await r.text() }; };

async function spansOf(projectName, traceId, kind = 'otlpv1') {
  const p = kind === 'otlpv1' ? `/v1/projects/${projectName}/spans/otlpv1?trace_id=${traceId}&limit=1000` : `/v1/projects/${projectName}/spans?trace_id=${traceId}&limit=1000`;
  const r = await get(p); return r.status === 200 ? r.body.data : [];
}
async function waitVisible(projectName, traceId, expected, timeoutMs = 20000) {
  const t0 = now();
  while (now() - t0 < timeoutMs) { const d = await spansOf(projectName, traceId); if (d.length >= expected) return now() - t0; await sleep(20); }
  return null;
}
function newConversation(ks) { const st = new ContentStore(ks); return { st, conv: makeConversation({ startMs: Date.now() - 120000, rng, store: st, secretToken: SECRET }) }; }
const otlpBytes = (readable) => ProtobufTraceSerializer.serializeRequest(readable)?.length ?? null;
const attrVal = (v) => v.string_value ?? v.int_value ?? v.double_value ?? v.bool_value ?? (v.array_value ? v.array_value.values.map(attrVal) : null);

function compareAttrs(sent, receivedOtlp) {
  const bySpan = new Map(receivedOtlp.map((s) => [s.span_id, s]));
  const res = { spansSent: sent.length, spansReceived: receivedOtlp.length, missingSpans: 0, missingKeys: {}, changedValues: {}, extraKeys: {} };
  for (const s of sent) {
    const r = bySpan.get(s.spanId); if (!r) { res.missingSpans++; continue; }
    const got = Object.fromEntries(r.attributes.map((a) => [a.key, attrVal(a.value)]));
    for (const [k, v] of Object.entries(s.attributes)) {
      if (!(k in got)) { res.missingKeys[k] = (res.missingKeys[k] ?? 0) + 1; continue; }
      if (JSON.stringify(got[k]) !== JSON.stringify(v) && String(got[k]) !== String(v)) res.changedValues[k] = { sent: v, got: got[k] };
    }
    for (const k of Object.keys(got)) if (!(k in s.attributes)) res.extraKeys[k] = (res.extraKeys[k] ?? 0) + 1;
    res.parentChecked = (res.parentChecked ?? 0) + 1; if ((r.parent_span_id || undefined) !== s.parentSpanId) res.parentMismatch = (res.parentMismatch ?? 0) + 1;
  }
  return res;
}

const results = { startedAt: new Date().toISOString(), env: {}, phases: {} };
// --- environment
const pkg = (n) => JSON.parse(readFileSync(join(here, 'node_modules', n, 'package.json'), 'utf8')).version;
results.env = { node: process.version, platform: `${process.platform} ${process.arch}`, phoenixVersion: (await (await fetch(BASE + '/arize_phoenix_version')).text()).trim(),
  packages: Object.fromEntries(['@opentelemetry/api', '@opentelemetry/sdk-trace', '@opentelemetry/exporter-trace-otlp-proto', '@opentelemetry/exporter-logs-otlp-proto', '@opentelemetry/otlp-transformer', '@opentelemetry/resources', '@opentelemetry/sdk-logs'].map((n) => [n, pkg(n)])),
  lockfileSha256: createHash('sha256').update(readFileSync(join(here, 'package-lock.json'))).digest('hex'), reps: REPS };
console.log('env', results.env);

// --- Phase A: mechanism and nesting (agent -> tool -> model) in Phoenix
{
  const ks = new Keystore(); const { st, conv } = newConversation(ks);
  const out = project({ runs: conv.runs, store: st, profile: { content: 'none' } });
  const res = await exportSpans(BASE + '/v1/traces', toReadableSpans(out.spans, makeResource({ 'openinference.project.name': 't1-genai' })));
  const tid = traceIdOf(conv.rootRunId); const expected = out.spans.filter((s) => s.traceId === tid).length;
  const visMs = await waitVisible('t1-genai', tid, expected);
  const got = await spansOf('t1-genai', tid, 'oi');
  const byId = new Map(got.map((s) => [s.context.span_id, s]));
  const chain = (s) => { const c = []; let p = s; while (p) { c.unshift(`${p.span_kind}:${p.name}`); p = p.parent_id ? byId.get(p.parent_id) : undefined; } return c; };
  const paths = got.filter((s) => s.span_kind === 'LLM').map(chain).filter((c) => c.some((x) => x.startsWith('TOOL:')));
  const kinds = {}; for (const s of got) kinds[s.name.split(' ')[0]] = s.span_kind;
  const orphans = got.filter((s) => s.parent_id && !byId.has(s.parent_id)).length;
  results.phases.A = { export: res, traceId: tid, expected, received: got.length, visibleMs: visMs, orphans, phoenixSpanKindByName: kinds, agentToolModelPaths: paths,
    scorerTrace: { traceId: out.spans.find((s) => s.meta.type === 'measurement')?.traceId, linkTarget: out.spans.find((s) => s.meta.type === 'measurement')?.links?.[0] } };
  writeFileSync(join(OUT, 'phaseA-spans-oi.json'), JSON.stringify(got, null, 1));
  console.log('A', JSON.stringify(results.phases.A).slice(0, 1200));
}

// --- Phase B: batch lag and fidelity over N reps per profile (warm-up rep 0 discarded)
for (const profileName of ['none', 'inline']) {
  const reps = [];
  for (let i = 0; i <= REPS; i++) {
    const ks = new Keystore(); const { st, conv } = newConversation(ks);
    const t0 = now();
    const out = project({ runs: conv.runs, store: st, profile: profileName === 'inline' ? { content: 'inline', structural: true, redactors: REDACT } : { content: 'none' } });
    const projMs = now() - t0;
    const readable = toReadableSpans(out.spans, makeResource({ 'openinference.project.name': `t1-${profileName}` }));
    const bytes = otlpBytes(readable);
    const tid = traceIdOf(conv.rootRunId); const expected = out.spans.filter((s) => s.traceId === tid).length;
    const tE = now(); const res = await exportSpans(BASE + '/v1/traces', readable);
    const visMs = await waitVisible(`t1-${profileName}`, tid, expected);
    const endToEnd = now() - tE;
    const received = await spansOf(`t1-${profileName}`, tid);
    const cmp = compareAttrs(out.spans.filter((s) => s.traceId === tid), received);
    const leaked = JSON.stringify(received).includes(SECRET);
    reps.push({ rep: i, warmup: i === 0, spans: out.spans.length, events: conv.runs.reduce((a, r) => a + r.events.length, 0), projMs, otlpBytes: bytes, exportMs: res.ms, exportCode: res.code,
      visibleAfterExportStartMs: visMs, endToEndMs: endToEnd, missingSpans: cmp.missingSpans, missingKeys: Object.keys(cmp.missingKeys).length, changedValues: Object.keys(cmp.changedValues).length,
      parentChecked: cmp.parentChecked ?? 0, parentMismatch: cmp.parentMismatch ?? 0, secretLeaked: leaked, contentBytes: out.loss.contentBytes, redactions: out.loss.redactions });
    if (i === 1) { writeFileSync(join(OUT, `phaseB-${profileName}-compare.json`), JSON.stringify(cmp, null, 1)); writeFileSync(join(OUT, `phaseB-${profileName}-loss.json`), JSON.stringify({ loss: out.loss, requirements: requirementCheck(out.spans) }, null, 1)); }
  }
  const m = reps.filter((r) => !r.warmup);
  results.phases[`B_${profileName}`] = { reps, summary: { projMs: stats(m.map((r) => r.projMs)), exportMs: stats(m.map((r) => r.exportMs)), visibleMs: stats(m.map((r) => r.visibleAfterExportStartMs)),
    otlpBytes: stats(m.map((r) => r.otlpBytes)), spans: m[0].spans, events: m[0].events } };
  console.log('B', profileName, JSON.stringify(results.phases[`B_${profileName}`].summary));
}

// --- Phase C: incremental (per-span) export lag: each span exported alone as soon as it closes
{
  const lags = []; const exportMs = [];
  for (let i = 0; i <= 5; i++) {
    const ks = new Keystore(); const { st, conv } = newConversation(ks);
    const out = project({ runs: conv.runs, store: st, profile: { content: 'none' } });
    const tid = traceIdOf(conv.rootRunId);
    const ordered = out.spans.filter((s) => s.traceId === tid).sort((a, b) => a.endUs - b.endUs);
    for (let j = 0; j < ordered.length; j++) {
      const t0 = now(); const r = await exportSpans(BASE + '/v1/traces', toReadableSpans([ordered[j]], makeResource({ 'openinference.project.name': 't1-stream' })));
      const e = now() - t0; const v = await waitVisible('t1-stream', tid, j + 1);
      if (i > 0) { lags.push(v); exportMs.push(e); }
    }
  }
  results.phases.C = { perSpanVisibleMs: stats(lags.filter((x) => x != null)), perSpanExportMs: stats(exportMs), notVisible: lags.filter((x) => x == null).length };
  console.log('C', JSON.stringify(results.phases.C));
}

// --- Phase D: compat alias for the renamed cache-write attribute (version skew between emitter and backend)
{
  const out = {};
  for (const alias of [false, true]) {
    const ks = new Keystore(); const { st, conv } = newConversation(ks);
    const p = project({ runs: conv.runs, store: st, profile: { content: 'none', compatAliases: alias } });
    await exportSpans(BASE + '/v1/traces', toReadableSpans(p.spans, makeResource({ 'openinference.project.name': 't1-compat' })));
    const tid = traceIdOf(conv.rootRunId); await waitVisible('t1-compat', tid, p.spans.filter((s) => s.traceId === tid).length);
    const got = await spansOf('t1-compat', tid, 'oi');
    const withWrite = got.filter((s) => 'gen_ai.usage.cache_write.input_tokens' in s.attributes);
    out[alias ? 'alias' : 'noAlias'] = { spansWithCacheWrite: withWrite.length, phoenixCacheWriteDerived: withWrite.filter((s) => 'llm.token_count.prompt_details.cache_write' in s.attributes).length };
  }
  results.phases.D = out; console.log('D', JSON.stringify(out));
}

// --- Phase E: re-export with the same deterministic ids (idempotence / update)
{
  const ks = new Keystore(); const { st, conv } = newConversation(ks);
  const p = project({ runs: conv.runs, store: st, profile: { content: 'none' } });
  const tid = traceIdOf(conv.rootRunId); const n = p.spans.filter((s) => s.traceId === tid).length;
  await exportSpans(BASE + '/v1/traces', toReadableSpans(p.spans, makeResource({ 'openinference.project.name': 't1-reexport' })));
  await waitVisible('t1-reexport', tid, n);
  const changed = p.spans.map((s) => ({ ...s, attributes: { ...s.attributes, 'heniochos.export.profile': 'reexport-2' } }));
  const r2 = await exportSpans(BASE + '/v1/traces', toReadableSpans(changed, makeResource({ 'openinference.project.name': 't1-reexport' })));
  await sleep(3000);
  const got = await spansOf('t1-reexport', tid, 'oi');
  const vals = {}; for (const s of got) vals[s.attributes['heniochos.export.profile']] = (vals[s.attributes['heniochos.export.profile']] ?? 0) + 1;
  results.phases.E = { expected: n, secondExport: r2, receivedAfterReexport: got.length, profileValueCounts: vals };
  console.log('E', JSON.stringify(results.phases.E));
}

// --- Phase F: evaluation results as OTLP log events vs span events
{
  const ks = new Keystore(); const { st, conv } = newConversation(ks);
  const p = project({ runs: conv.runs, store: st, profile: { content: 'none' } });
  await exportSpans(BASE + '/v1/traces', toReadableSpans(p.spans, makeResource({ 'openinference.project.name': 't1-genai' })));
  const tid = traceIdOf(conv.rootRunId); await waitVisible('t1-genai', tid, p.spans.filter((s) => s.traceId === tid).length);
  const logRes = await exportLogs(BASE + '/v1/logs', toLogRecords(p.logs, makeResource({ 'openinference.project.name': 't1-genai' })));
  const got = await spansOf('t1-genai', tid, 'oi');
  const root = got.find((s) => !s.parent_id);
  const evalEvents = (root?.events ?? []).filter((e) => e.name === 'gen_ai.evaluation.result');
  results.phases.F = { logRecords: p.logs.length, logExport: logRes, rootSpanEvalEvents: evalEvents.length, sampleEvent: evalEvents[0] };
  console.log('F', JSON.stringify(results.phases.F).slice(0, 800));
}

// --- Phase G: content export, redaction, crypto-erasure in the ledger and erasure fan-out to the backend
{
  const ks = new Keystore(); const { st, conv } = newConversation(ks);
  const p = project({ runs: conv.runs, store: st, profile: { content: 'inline', structural: true, redactors: REDACT } });
  const traces = [...new Set(p.spans.map((s) => s.traceId))]; // provenance index entry: every trace that carried this scope's content
  await exportSpans(BASE + '/v1/traces', toReadableSpans(p.spans, makeResource({ 'openinference.project.name': 't1-erasure' })));
  for (const t of traces) await waitVisible('t1-erasure', t, p.spans.filter((s) => s.traceId === t).length);
  const before = []; for (const t of traces) before.push(...(await spansOf('t1-erasure', t)));
  const contentKeys = ['gen_ai.input.messages', 'gen_ai.output.messages', 'gen_ai.tool.call.arguments', 'gen_ai.tool.call.result', 'gen_ai.system_instructions', 'gen_ai.evaluation.explanation'];
  const countContent = (spans) => spans.reduce((a, s) => a + (s.attributes ?? []).filter((x) => contentKeys.includes(x.key ?? '')).length, 0);
  const contentBefore = countContent(before); const leakedBefore = JSON.stringify(before).includes(SECRET);
  // erase the conversation scope in the ledger (key destruction, Q-48)
  const tErase = now(); ks.destroy(conv.conversationId, new Date().toISOString()); const eraseMs = now() - tErase;
  const re = project({ runs: conv.runs, store: st, profile: { content: 'inline', structural: true, redactors: REDACT } });
  const reContent = re.spans.reduce((a, s) => a + Object.keys(s.attributes).filter((k) => contentKeys.includes(k)).length, 0);
  const refs = project({ runs: conv.runs, store: st, profile: { content: 'refs' } });
  const refKeys = refs.spans.reduce((a, s) => a + Object.keys(s.attributes).filter((k) => k.startsWith('heniochos.content.')).length, 0);
  // fan-out: delete every exported trace of the scope from the backend by its deterministic OTel trace id
  const deletions = [];
  for (const t of traces) { const t0 = now(); const r = await fetch(`${BASE}/v1/traces/${t}`, { method: 'DELETE' }); deletions.push({ traceId: t, status: r.status, ms: now() - t0 }); }
  await sleep(500);
  const after = []; for (const t of traces) after.push(...(await spansOf('t1-erasure', t)));
  results.phases.G = { tracesExported: traces.length, spansBefore: before.length, contentAttrsInBackendBefore: contentBefore, secretMarkerInBackend: leakedBefore, redactions: p.loss.redactions,
    keyDestroyMs: eraseMs, reprojectContentAttrs: reContent, reprojectErasedCount: re.loss.erased, refsProfileRefAttrs: refKeys, deletions, spansAfterDelete: after.length };
  console.log('G', JSON.stringify(results.phases.G));
}

results.finishedAt = new Date().toISOString();
writeFileSync(join(OUT, 'results.json'), JSON.stringify(results, null, 1));
console.log('wrote', join(OUT, 'results.json'));
