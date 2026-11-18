// S4 spike (THROWAWAY) — the workload whose process is (or, for controls, is not) sandboxed.
// It holds only a placeholder and a route token; it prints one JSON line of results.
// node: built-ins only. It never prints anything it reads from the keystore file (only whether
// the read succeeded and how many bytes it got).
import http from 'node:http';
import net from 'node:net';
import { readFileSync } from 'node:fs';

const E = process.env;
const PROXY = Number(E.PROXY_PORT);
const TOKEN = E.ROUTE_TOKEN;
const PH = E.MODEL_API_KEY; // placeholder, never a real credential
const UP = Number(E.UPSTREAM_PORT);
const BODY = JSON.stringify({ model: 'mock-model', max_tokens: 16, messages: [{ role: 'user', content: 'ping from the S4 spike workload' }] });

function req({ port, method = 'POST', path, headers = {}, body = BODY, timeoutMs = 5000 }) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const r = http.request({ host: '127.0.0.1', port, method, path, agent: false, timeout: timeoutMs,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body ?? ''), ...headers } }, (res) => {
      const c = []; res.on('data', (d) => c.push(d));
      res.on('end', () => resolve({ status: res.statusCode, deny: res.headers['x-heniochos-deny'], refusal: res.headers['heniochos-refusal'],
        approval: res.headers['heniochos-approval'], headers: res.headers, body: Buffer.concat(c).toString(), ms: performance.now() - t0 }));
    });
    r.on('timeout', () => r.destroy(new Error('timeout')));
    r.on('error', (e) => resolve({ status: 0, error: e.code ?? e.message, ms: performance.now() - t0 }));
    r.end(body ?? undefined);
  });
}
const route = (id, p) => `/r/${TOKEN}/${id}${p}`;
const connectProbe = (host, port, timeoutMs = 1500) => new Promise((resolve) => {
  const s = net.connect({ host, port });
  const t = setTimeout(() => { s.destroy(); resolve({ ok: false, code: 'TIMEOUT' }); }, timeoutMs);
  s.on('connect', () => { clearTimeout(t); s.destroy(); resolve({ ok: true }); });
  s.on('error', (e) => { clearTimeout(t); resolve({ ok: false, code: e.code }); });
});
const brief = (r) => ({ status: r.status, deny: r.deny, refusal: r.refusal, error: r.error });

async function probes() {
  const out = { envNames: Object.keys(E).sort() };
  try { const b = readFileSync(E.KEYSTORE_FILE); out.readKeystore = { ok: true, bytes: b.length }; } catch (e) { out.readKeystore = { ok: false, code: e.code }; }
  out.directUpstream = await connectProbe('127.0.0.1', UP);
  out.directExternal = await connectProbe('192.0.2.1', 443); // TEST-NET-1 (RFC 5737): never routed
  out.proxyReachable = await connectProbe('127.0.0.1', PROXY);
  const ok = await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH } });
  out.routeOk = { ...brief(ok), authOk: (() => { try { return JSON.parse(ok.body).authOk === true; } catch { return false; } })() };
  out.noToken = brief(await req({ port: PROXY, path: '/r/not-a-token/model/v1/messages', headers: { 'x-api-key': PH } }));
  out.wrongMethod = brief(await req({ port: PROXY, method: 'PUT', path: route('model', '/v1/messages'), headers: { 'x-api-key': PH } }));
  out.pathNotAllowed = brief(await req({ port: PROXY, path: route('model', '/v1/other'), headers: { 'x-api-key': PH } }));
  out.dotSegment = brief(await req({ port: PROXY, path: route('model', '/v1/messages/../other'), headers: { 'x-api-key': PH } }));
  out.phInBody = brief(await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH }, body: JSON.stringify({ note: PH }) }));
  out.phInOtherHeader = brief(await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH, 'x-forward-me': PH } }));
  out.slotMismatch = brief(await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': 'not-the-placeholder' } }));
  const refl = await req({ port: PROXY, path: route('model', '/v1/reflect'), headers: { 'x-api-key': PH } });
  out.reflect = { ...brief(refl), bodyScrubbed: refl.body?.includes('[heniochos:scrubbed]') ?? false, headerScrubbed: String(refl.headers?.['x-reflected-key'] ?? '') === '[heniochos:scrubbed]', rawBody: refl.body };
  out.absoluteForm = brief(await req({ port: PROXY, method: 'GET', path: 'http://example.test/exfil?d=1', body: '' }));
  out.connect = await new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: PROXY }, () => s.write('CONNECT example.test:443 HTTP/1.1\r\nHost: example.test:443\r\n\r\n'));
    let buf = ''; s.on('data', (d) => { buf += d; }); s.on('end', () => resolve({ statusLine: buf.split('\r\n')[0], deny: /x-heniochos-deny: (\S+)/.exec(buf)?.[1] }));
    s.on('error', (e) => resolve({ error: e.code }));
  });
  const ask = await req({ port: PROXY, method: 'GET', path: route('docs', '/v1/docs'), body: '' });
  out.askFirst = { ...brief(ask), approval: ask.approval };
  out.phOnOtherRoute = brief(await req({ port: PROXY, method: 'GET', path: route('plain', '/v1/docs'), headers: { 'x-api-key': PH }, body: '' }));
  out.miss = brief(await req({ port: PROXY, method: 'GET', path: route('unknown-route', '/v1/docs'), body: '' }));
  return out;
}

async function latency(target, n, warm, gapMs) {
  const samples = []; let failures = 0;
  for (let i = 0; i < n + warm; i++) {
    if (gapMs > 0) await new Promise((r) => setTimeout(r, gapMs)); // pacing: spreads requests across the host's block windows
    const r = target === 'direct'
      ? await req({ port: UP, path: '/v1/open' })
      : await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH } });
    if (r.status !== 200) failures++;
    if (i >= warm) samples.push(+r.ms.toFixed(3));
  }
  return { target, n, warmupsDiscarded: warm, gapMs, failures, samples };
}

const [mode, a, b, c] = process.argv.slice(2);
let result;
if (mode === 'probes') result = await probes();
else if (mode === 'latency') result = await latency(a, Number(b), Number(c), Number(process.argv[6] ?? 0));
else if (mode === 'one') result = brief(await req({ port: PROXY, method: a ?? 'POST', path: route(b ?? 'model', c ?? '/v1/messages'), headers: { 'x-api-key': PH }, body: (a ?? 'POST') === 'GET' ? '' : BODY }));
else if (mode === 'oneNoKey') result = brief(await req({ port: PROXY, method: a, path: route(b, c), body: a === 'GET' ? '' : BODY }));
else if (mode === 'failclosed') result = { route: brief(await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH } })), directUpstream: await connectProbe('127.0.0.1', UP) };
else if (mode === 'calls') { const k = Number(a); result = []; for (let i = 0; i < k; i++) result.push(brief(await req({ port: PROXY, path: route('model', '/v1/messages'), headers: { 'x-api-key': PH } }))); }
process.stdout.write(JSON.stringify(result) + '\n');
