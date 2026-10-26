// S4 spike (THROWAWAY) — minimal egress broker. node: built-ins only.
// - route mode: client speaks plain HTTP to the broker at /r/<placementToken>/<routeId>/<path>;
//   the broker checks method and path, enforces placeholder placement, runs the pre-call gate,
//   strips client credential headers, injects the real secret into the route's bound header slot,
//   forwards to the upstream, scrubs any reflection of the secret from the response, and emits a
//   metadata-only decision record;
// - forward-proxy mode (CONNECT and absolute-form requests): deny by default (empty allowlist);
// - misses and `ask` routes go to the orchestrator's decision point over the rpc channel;
//   the broker never holds a connection open while a human decides (refuse and record).
// The real secret is read by this process from the keystore file; it is never logged or sent.
// Runs as a child process (IPC channel) or in-process (imported by run.mjs) for comparison.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const STRIP = new Set(['host', 'connection', 'proxy-authorization', 'proxy-connection', 'keep-alive',
  'transfer-encoding', 'te', 'trailer', 'upgrade', 'content-length', 'authorization', 'x-api-key',
  'api-key', 'cookie']);
const SCRUB = Buffer.from('[heniochos:scrubbed]');

function replaceAll(buf, needle, repl) {
  let i = buf.indexOf(needle);
  if (i < 0) return { buf, n: 0 };
  const parts = []; let start = 0; let n = 0;
  while (i >= 0) { parts.push(buf.subarray(start, i), repl); start = i + needle.length; n++; i = buf.indexOf(needle, start); }
  parts.push(buf.subarray(start));
  return { buf: Buffer.concat(parts), n };
}

export async function startProxy({ secretPath, policy, gateMode, rpc, record, now = () => performance.now() }) {
  const secrets = { 'model-key': Buffer.from(readFileSync(secretPath, 'utf8').trim()) };
  const macKey = randomBytes(32); // stand-in for the erasure scope's MAC key (content by keyed reference)
  let pol = policy;
  let leaseCalls = 0; let leaseInFlight = null;
  const ref = (s) => 'hmac-sha256:' + createHmac('sha256', macKey).update(s).digest('hex');

  async function renewLease() {
    if (!leaseInFlight) {
      leaseInFlight = rpc('lease', {}, 2000).then((r) => { leaseCalls += r?.calls ?? 0; }).catch(() => {}).finally(() => { leaseInFlight = null; });
    }
    return leaseInFlight;
  }
  async function gate(estimateTokens) {
    if (gateMode === 'percall') {
      try { const r = await rpc('reserve', { estimateTokens }, 2000); return r?.granted ? null : (r?.reason ?? 'budget_exhausted'); }
      catch { return 'gate_unavailable'; }
    }
    if (leaseCalls <= 0) await renewLease();
    if (leaseCalls <= 0) return 'budget_exhausted';
    leaseCalls--;
    if (leaseCalls < 8) renewLease(); // low-water: renew in the background, never on the request path
    return null;
  }

  const server = http.createServer(async (req, res) => {
    const t0 = now();
    const rec = { kind: 'egress.request.decided', v: 1, policyVersion: pol.version, method: req.method };
    const finish = (status, verdict, basis, extra = {}, body = null, headers = {}) => {
      const b = body ?? Buffer.from(JSON.stringify(verdict === 'permit' ? {} : { type: 'error', error: { type: 'permission_error', message: `heniochos egress: ${basis}` } }));
      const h = { 'content-type': 'application/json', 'content-length': b.length, connection: 'close', ...headers };
      if (verdict !== 'permit') h['x-heniochos-deny'] = basis;
      res.writeHead(status, h); res.end(b);
      record({ ...rec, verdict, basis, status, respBytes: b.length, durMs: +(now() - t0).toFixed(3), ...extra });
    };
    // forward-proxy (absolute-form) requests: deny by default
    if (/^https?:\/\//i.test(req.url)) {
      req.resume(); // the spike's destination allowlist is empty: every absolute-form request is refused
      return finish(403, 'deny', 'host_not_allowed', { mode: 'forward', targetRef: ref(req.method + ' ' + req.url) });
    }
    const m = /^\/r\/([A-Za-z0-9_-]+)\/([a-z0-9-]+)(\/.*)?$/.exec(req.url);
    if (!m) { req.resume(); return finish(400, 'deny', 'bad_request', { targetRef: ref(req.url) }); }
    const [, token, routeId, rest = '/'] = m;
    const place = pol.placements[token];
    if (!place) { req.resume(); return finish(407, 'deny', 'proxy_auth_required', { mode: 'route' }); }
    Object.assign(rec, { placement: place.placement, origin: place.origin, mode: 'route', rule: routeId });
    const route = pol.routes[routeId];
    if (!route || route.verdict === 'ask') {
      req.resume();
      let d;
      try { d = await rpc('decide', { kind: 'net.connect', route: routeId, origin: place.origin, compiled: route ? 'ask' : 'miss' }, 2000); }
      catch { d = { verdict: 'deny', basis: 'decider_unavailable' }; }
      if (d.verdict === 'permit' && route) { /* table not yet pushed; fall through to forward */ }
      else return finish(403, 'deny', d.verdict === 'ask' ? 'approval_required' : (d.basis ?? 'default_deny'), { approvalId: d.approvalId, miss: !route }, null, d.approvalId ? { 'heniochos-approval': d.approvalId } : {});
    }
    // path and method rules (exact paths; dot segments, escapes and queries refused, not normalized)
    if (/%|\.\.|\/\/|\\|\?/.test(rest)) { req.resume(); return finish(403, 'deny', 'path_refused', { targetRef: ref(rest) }); }
    if (!route.paths.includes(rest)) { req.resume(); return finish(403, 'deny', 'path_not_allowed', { targetRef: ref(rest) }); }
    if (!route.methods.includes(req.method)) { req.resume(); return finish(403, 'deny', 'method_not_allowed'); }
    // body (bounded)
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 1 << 20) return finish(413, 'deny', 'body_too_large'); chunks.push(c); }
    const body = Buffer.concat(chunks);
    rec.reqBytes = body.length;
    // placeholder placement: a placeholder may appear only in its bound slot on its bound route
    const cred = route.credential;
    for (const [secretName, ph] of Object.entries(place.placeholders ?? {})) {
      const phb = Buffer.from(ph);
      if (body.includes(phb)) return finish(403, 'deny', 'placeholder_misplaced', { where: 'body' });
      for (const [h, v] of Object.entries(req.headers)) {
        const vs = Array.isArray(v) ? v.join(',') : String(v);
        const isSlot = cred && cred.secret === secretName && h === cred.slot;
        if (!isSlot && vs.includes(ph)) return finish(403, 'deny', 'placeholder_misplaced', { where: 'header' });
      }
    }
    let inject = null;
    if (cred) {
      const presented = req.headers[cred.slot];
      if (presented !== place.placeholders?.[cred.secret]) return finish(403, 'deny', 'credential_slot_mismatch');
      inject = secrets[cred.secret];
    }
    // pre-call gate (model routes only)
    if (route.meter) {
      const refusal = await gate(Math.ceil(body.length / 4));
      if (refusal) {
        const pb = Buffer.from(JSON.stringify({ type: 'error', error: { type: 'permission_error', message: `heniochos: the host's pre-call budget gate refused this call (${refusal})` } }));
        return finish(403, 'deny', refusal, { gate: gateMode }, pb, { 'heniochos-refusal': refusal });
      }
    }
    // forward
    const headers = {};
    for (const [h, v] of Object.entries(req.headers)) if (!STRIP.has(h)) headers[h] = v;
    headers['content-length'] = body.length;
    if (inject) headers[cred.slot] = inject.toString();
    const up = await new Promise((resolve) => {
      const r = http.request({ host: route.upstream.host, port: route.upstream.port, method: req.method, path: rest, headers, agent: false }, (ur) => {
        const uc = []; ur.on('data', (c) => uc.push(c)); ur.on('end', () => resolve({ status: ur.statusCode, headers: ur.headers, body: Buffer.concat(uc) }));
      });
      r.on('error', () => resolve(null));
      r.end(body);
    });
    if (!up) return finish(502, 'deny', 'upstream_unreachable');
    // response scrub: the real secret never reaches the client, even if the upstream reflects it
    let scrubbed = 0; let out = up.body;
    const outHeaders = {};
    for (const [h, v] of Object.entries(up.headers)) {
      if (['content-length', 'connection', 'transfer-encoding'].includes(h)) continue;
      let vs = Array.isArray(v) ? v.join(',') : String(v);
      if (inject && vs.includes(inject.toString())) { vs = vs.split(inject.toString()).join(SCRUB.toString()); scrubbed++; }
      outHeaders[h] = vs;
    }
    if (inject) { const r2 = replaceAll(out, inject, SCRUB); out = r2.buf; scrubbed += r2.n; }
    return finish(up.status, 'permit', 'grant', { gate: route.meter ? gateMode : undefined, scrubbed, upstreamStatus: up.status }, out, outHeaders);
  });
  // CONNECT tunnels: deny by default (no destination rule in this spike's policy)
  server.on('connect', (req, socket) => {
    const t0 = now();
    socket.end('HTTP/1.1 403 Forbidden\r\nx-heniochos-deny: host_not_allowed\r\ncontent-length: 0\r\nconnection: close\r\n\r\n');
    record({ kind: 'egress.request.decided', v: 1, policyVersion: pol.version, method: 'CONNECT', mode: 'tunnel', verdict: 'deny', basis: 'host_not_allowed', status: 403, targetRef: ref('CONNECT ' + req.url), durMs: +(now() - t0).toFixed(3) });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return {
    port: server.address().port,
    setPolicy(p) { pol = p; },
    close() { return new Promise((r) => server.close(r)); },
  };
}

// child-process entry point: everything arrives over the IPC channel; the secret is read from the file
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let nextId = 1; const pending = new Map();
  const rpc = (type, payload, timeoutMs) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('rpc timeout')); }, timeoutMs);
    pending.set(id, (msg) => { clearTimeout(timer); resolve(msg); });
    process.send({ type, id, ...payload });
  });
  const record = (evt) => process.send({ type: 'record', evt });
  let proxy = null;
  process.on('message', async (msg) => {
    if (msg.re && pending.has(msg.re)) { const f = pending.get(msg.re); pending.delete(msg.re); return f(msg); }
    if (msg.type === 'init') {
      proxy = await startProxy({ secretPath: msg.secretPath, policy: msg.policy, gateMode: msg.gateMode, rpc, record });
      process.send({ type: 'ready', port: proxy.port });
    } else if (msg.type === 'policy') { proxy.setPolicy(msg.policy); process.send({ type: 'policy-ack', version: msg.policy.version }); }
  });
  process.on('disconnect', () => process.exit(0)); // lifeline: the orchestrator went away
}
