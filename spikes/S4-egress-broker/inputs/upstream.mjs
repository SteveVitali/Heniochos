// S4 spike (THROWAWAY) — mock model provider on 127.0.0.1. node: built-ins only.
// It knows the expected throwaway key by reading the spike keystore file itself (path in argv;
// the value never appears in argv, env, stdout or logs). It never echoes credentials, except on
// /v1/reflect, which deliberately reflects the received x-api-key so the proxy's response scrub
// can be tested.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { timingSafeEqual } from 'node:crypto';

const secretPath = process.argv[2];
const expected = Buffer.from(readFileSync(secretPath, 'utf8').trim());
let served = 0;
let authOk = 0;
let authBad = 0;

function keyMatches(v) {
  if (typeof v !== 'string') return false;
  const b = Buffer.from(v);
  return b.length === expected.length && timingSafeEqual(b, expected);
}

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    served++;
    const path = req.url;
    const reply = (status, obj, extraHeaders = {}) => {
      const body = Buffer.from(JSON.stringify(obj));
      res.writeHead(status, { 'content-type': 'application/json', 'content-length': body.length, connection: 'close', ...extraHeaders });
      res.end(body);
    };
    if (path === '/__stats') return reply(200, { served, authOk, authBad });
    if (path === '/v1/open' && req.method === 'POST') return reply(200, { id: 'msg_open', ok: true, usage: { input_tokens: 12, output_tokens: 3 } });
    if (path === '/v1/messages' && req.method === 'POST') {
      if (keyMatches(req.headers['x-api-key'])) { authOk++; return reply(200, { id: 'msg_ok', ok: true, authOk: true, usage: { input_tokens: 12, output_tokens: 3 } }); }
      authBad++;
      return reply(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
    }
    if (path === '/v1/reflect' && req.method === 'POST') {
      // Deliberately unsafe upstream behaviour: reflect the credential in a header and the body.
      const got = String(req.headers['x-api-key'] ?? '');
      if (keyMatches(got)) authOk++; else authBad++;
      return reply(200, { reflected: got }, { 'x-reflected-key': got });
    }
    if (path === '/v1/docs' && req.method === 'GET') return reply(200, { docs: 'ok' });
    return reply(404, { type: 'error', error: { type: 'not_found_error' } });
  });
});
server.listen(0, '127.0.0.1', () => {
  process.stdout.write(JSON.stringify({ type: 'ready', port: server.address().port }) + '\n');
});
process.on('SIGTERM', () => server.close(() => process.exit(0)));
