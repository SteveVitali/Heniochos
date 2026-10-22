// lib/egress.mjs -- THROWAWAY H1 spike: a host-side model egress proxy (not product code).
// The participant is given a placeholder key and a base URL pointing here; this proxy strips any
// credential the participant sends, injects the real key from the host environment, forwards only
// allowlisted model paths, meters usage per call from the response stream, and can refuse calls
// (a pre-call budget gate). It never writes headers or key values anywhere.
import http from "node:http";
import https from "node:https";
import tls from "node:tls";

const UPSTREAMS = {
  anthropic: { host: "api.anthropic.com", keyEnv: "ANTHROPIC_API_KEY", auth: (k) => ({ "x-api-key": k }),
    allow: [/^\/v1\/messages(\?|$)/, /^\/v1\/messages\/count_tokens(\?|$)/] },
  openai: { host: "api.openai.com", keyEnv: "OPENAI_API_KEY", auth: (k) => ({ authorization: `Bearer ${k}` }),
    allow: [/^\/v1\/responses(\?|$)/, /^\/v1\/models(\?|$|\/)/] },
};
const STRIP = new Set(["x-api-key", "authorization", "cookie", "proxy-authorization", "host", "connection", "content-length", "accept-encoding"]);

function viaProxy(host) {
  const p = process.env.HTTPS_PROXY || process.env.https_proxy;
  const noProxy = (process.env.NO_PROXY || process.env.no_proxy || "").split(",").map((s) => s.trim());
  if (!p || noProxy.includes(host)) return null;
  return new URL(p);
}

function connectTls(host) {
  const proxy = viaProxy(host);
  if (!proxy) return Promise.resolve(null); // let https.request connect directly
  return new Promise((res, rej) => {
    const req = http.request({ host: proxy.hostname, port: proxy.port, method: "CONNECT", path: `${host}:443` });
    req.on("connect", (r, sock) => {
      if (r.statusCode !== 200) return rej(new Error(`proxy CONNECT ${r.statusCode}`));
      res(tls.connect({ socket: sock, servername: host }));
    });
    req.on("error", rej);
    req.end();
  });
}

function parseUsage(kind, contentType, body) {
  const calls = [];
  try {
    if (contentType.includes("text/event-stream")) {
      let start = null, delta = null, oai = null, model = null, stop = null;
      for (const block of body.split(/\n\n/)) {
        const data = block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
        if (!data || data === "[DONE]") continue;
        let j; try { j = JSON.parse(data); } catch { continue; }
        if (j.type === "message_start") { start = j.message?.usage; model = j.message?.model; }
        if (j.type === "message_delta") { delta = j.usage; stop = j.delta?.stop_reason ?? stop; }
        if (j.type === "response.completed" || j.type === "response.incomplete" || j.type === "response.failed") { oai = j.response?.usage; model = j.response?.model; stop = j.response?.status; }
      }
      if (start || delta) calls.push({ model, stop, usage: { ...(start || {}), ...(delta || {}) } });
      if (oai) calls.push({ model, stop, usage: oai });
    } else if (contentType.includes("json")) {
      const j = JSON.parse(body);
      if (j.usage) calls.push({ model: j.model, stop: j.stop_reason ?? j.status, usage: j.usage });
    }
  } catch { /* usage unavailable */ }
  return calls;
}

// startEgress({ kind, port, onCall(rec), gate(): {allow: boolean, reason?} , log(rec) })
export function startEgress({ kind, port = 0, onCall = () => {}, gate = () => ({ allow: true }), log = () => {} }) {
  const up = UPSTREAMS[kind];
  const realKey = process.env[up.keyEnv];
  if (!realKey) throw new Error(`egress: ${up.keyEnv} not set in host environment`);
  const server = http.createServer(async (req, res) => {
    const t0 = Date.now();
    const path = req.url || "/";
    const allowed = up.allow.some((r) => r.test(path));
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const reqBody = Buffer.concat(chunks);
    let reqModel = null, stream = null;
    try { const j = JSON.parse(reqBody.toString("utf8")); reqModel = j.model ?? null; stream = j.stream ?? null; } catch { /* not json */ }
    const sentAuth = Object.keys(req.headers).filter((h) => h === "x-api-key" || h === "authorization").sort();
    if (!allowed) {
      log({ t: new Date().toISOString(), event: "egress.denied", method: req.method, path, reason: "path_not_allowlisted" });
      res.writeHead(403, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: { type: "egress_denied", message: "path not allowlisted by host egress policy" } }));
    }
    const g = path.startsWith("/v1/messages/count_tokens") ? { allow: true } : gate({ path, model: reqModel });
    if (!g.allow) {
      log({ t: new Date().toISOString(), event: "egress.gated", method: req.method, path, model: reqModel, reason: g.reason });
      const status = g.status || 400;
      res.writeHead(status, { "content-type": "application/json" });
      return res.end(JSON.stringify(kind === "anthropic"
        ? { type: "error", error: { type: "invalid_request_error", message: `host budget gate: ${g.reason}` } }
        : { error: { type: "invalid_request_error", code: "host_budget_gate", message: `host budget gate: ${g.reason}` } }));
    }
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) if (!STRIP.has(k)) headers[k] = v;
    Object.assign(headers, up.auth(realKey), { host: up.host, "content-length": reqBody.length, "accept-encoding": "identity" });
    let sock = null;
    try { sock = await connectTls(up.host); } catch (e) {
      log({ t: new Date().toISOString(), event: "egress.upstream_error", path, error: String(e.message).slice(0, 120) });
      res.writeHead(502); return res.end();
    }
    log({ t: new Date().toISOString(), event: "egress.request", method: req.method, path, reqModel, stream, headerNames: Object.keys(req.headers).sort() });
    const opts = { host: up.host, port: 443, method: req.method, path, headers, servername: up.host };
    if (sock) opts.createConnection = () => sock;
    const ureq = https.request(opts, (ures) => {
      const ct = String(ures.headers["content-type"] || "");
      const pass = {};
      for (const [k, v] of Object.entries(ures.headers)) if (!["set-cookie", "connection", "transfer-encoding"].includes(k)) pass[k] = v;
      res.writeHead(ures.statusCode, pass);
      const bufs = []; let ended = false;
      ures.on("data", (d) => { bufs.push(d); res.write(d); });
      const onAbort = () => {
        if (ended) return; ended = true;
        const parsed = parseUsage(kind, ct, Buffer.concat(bufs).toString("utf8"));
        const complete = parsed.some((c) => c.stop === "completed" || c.stop === "end_turn" || c.stop === "tool_use" || c.stop === "incomplete");
        const calls = parsed.map((c) => ({ ...c, partial: !complete }));
        log({ t: new Date().toISOString(), event: complete ? "egress.call" : "egress.call_aborted", closedByClient: true, method: req.method, path, status: ures.statusCode, reqModel, latencyMs: Date.now() - t0, calls });
        if (!path.startsWith("/v1/messages/count_tokens")) for (const c of calls) onCall({ ...c, path, status: ures.statusCode });
      };
      res.on("close", () => { if (!res.writableFinished) { try { ures.destroy(); } catch {} onAbort(); } });
      ures.on("aborted", onAbort);
      ures.on("end", () => {
        if (ended) return; ended = true;
        res.end();
        const body = Buffer.concat(bufs).toString("utf8");
        const calls = parseUsage(kind, ct, body);
        const rec = { t: new Date().toISOString(), event: "egress.call", method: req.method, path, status: ures.statusCode,
          reqModel, stream, sentAuthHeaders: sentAuth, latencyMs: Date.now() - t0, calls,
          errorType: ures.statusCode >= 400 ? (() => { try { return JSON.parse(body).error?.type ?? null; } catch { return null; } })() : null };
        log(rec);
        if (!path.startsWith("/v1/messages/count_tokens")) for (const c of calls) onCall({ ...c, path, status: ures.statusCode });
      });
    });
    ureq.on("error", (e) => { log({ t: new Date().toISOString(), event: "egress.upstream_error", path, error: String(e.message).slice(0, 120) }); try { res.writeHead(502); res.end(); } catch {} });
    ureq.end(reqBody);
  });
  server.on("upgrade", (req, socket) => {
    log({ t: new Date().toISOString(), event: "egress.denied", method: "UPGRADE", path: req.url, reason: "websocket_not_supported_by_spike_proxy" });
    socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  });
  return new Promise((res) => server.listen(port, "127.0.0.1", () => res({ server, port: server.address().port, close: () => new Promise((r) => server.close(r)) })));
}
