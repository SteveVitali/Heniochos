// THROWAWAY (E3 spike). Egress broker, run inside its own container (node: built-ins only).
// Participants hold a per-trial session token in the provider's key slot; the broker swaps it for
// the real key (from its own environment), allowlists Anthropic Messages paths (S4 §3.7 preset),
// gates each call on a per-session cost ceiling (pre-call estimate), meters usage from the
// response or the SSE stream, and appends one record per call to /out/egress.jsonl.
import http from 'node:http'
import { appendFileSync } from 'node:fs'

// The real key arrives as the first line on stdin (never in the container's env or argv).
let REAL = null
await new Promise((resolve) => {
  let buf = ''
  process.stdin.on('data', (d) => { buf += d; const i = buf.indexOf('\n'); if (i >= 0 && REAL == null) { REAL = buf.slice(0, i).trim(); resolve() } })
  process.stdin.on('end', resolve)
})
const ADMIN = process.env.E3_ADMIN_TOKEN
const BATCH_CAP = Number(process.env.E3_BATCH_CAP_USD || '0')
const UP = 'https://api.anthropic.com'
const LOG = '/out/egress.jsonl'
// USD per token. Haiku 5.5 is tiered at 100k prompt tokens; Sonnet 5.5 cache hits are 0.05x.
const PRICES = {
  'claude-haiku-5-5': (p) => p > 100_000 ? { in: 0.50e-6, cw: 0.625e-6, cr: 0.05e-6, out: 2.50e-6 } : { in: 0.10e-6, cw: 0.125e-6, cr: 0.01e-6, out: 0.50e-6 },
  'claude-sonnet-5-5': () => ({ in: 2e-6, cw: 2.5e-6, cr: 0.10e-6, out: 10e-6 }),
}
const priceFor = (model, prompt) => { const k = Object.keys(PRICES).find((m) => String(model).startsWith(m)); return k ? PRICES[k](prompt) : null }
const sessions = new Map() // token -> { trial, capUsd, spent, calls, refused }
let batchSpent = 0
const ALLOW = [['POST', /^\/v1\/messages(\?beta=true)?$/], ['POST', /^\/v1\/messages\/count_tokens(\?beta=true)?$/], ['GET', /^\/v1\/models(\?.*)?$/]]
const log = (r) => appendFileSync(LOG, JSON.stringify({ ts: new Date().toISOString(), ...r }) + '\n')

function refuse(res, status, reason, extra = {}) {
  res.writeHead(status, { 'content-type': 'application/json', 'heniochos-refusal': reason })
  res.end(JSON.stringify({ type: 'error', error: { type: 'permission_error', message: `heniochos: ${reason}` } }))
  log({ kind: 'refusal', reason, status, ...extra })
}

function cost(usage, model) {
  if (!usage) return null
  const prompt = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0)
  const p = priceFor(model, prompt)
  if (!p) return null
  return (usage.input_tokens || 0) * p.in + (usage.cache_creation_input_tokens || 0) * p.cw + (usage.cache_read_input_tokens || 0) * p.cr + (usage.output_tokens || 0) * p.out
}

async function readBody(req) { const ch = []; for await (const c of req) ch.push(c); return Buffer.concat(ch) }

const server = http.createServer(async (req, res) => {
  const t0 = Date.now()
  try {
    if (req.url.startsWith('/_admin/')) {
      if (req.headers['x-admin-token'] !== ADMIN) return refuse(res, 403, 'admin_denied')
      const body = req.method === 'POST' ? JSON.parse((await readBody(req)).toString() || '{}') : {}
      if (req.url === '/_admin/session' && req.method === 'POST') { sessions.set(body.token, { trial: body.trial, capUsd: body.capUsd, spent: 0, calls: 0, refused: 0 }); res.end('{"ok":true}'); return }
      if (req.url.startsWith('/_admin/session/')) { const s = sessions.get(req.url.split('/').pop()); res.end(JSON.stringify(s ? { ...s, batchSpent } : null)); return }
      if (req.url === '/_admin/health') { res.end(JSON.stringify({ ok: true, sessions: sessions.size, batchSpent })); return }
      return refuse(res, 404, 'admin_unknown')
    }
    const token = req.headers['x-api-key'] || (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
    const s = sessions.get(token)
    if (!s) return refuse(res, 401, 'unknown_route_token', { path: req.url })
    if (!ALLOW.some(([m, re]) => m === req.method && re.test(req.url))) return refuse(res, 403, 'path_not_allowed', { trial: s.trial, path: req.url, method: req.method })
    const body = req.method === 'POST' ? await readBody(req) : null
    let json = null; try { json = body ? JSON.parse(body.toString()) : null } catch {}
    const isMsg = req.url.startsWith('/v1/messages') && !req.url.includes('count_tokens')
    let est = 0
    if (isMsg) {
      const estIn = Math.ceil(body.length / 3), estOut = json?.max_tokens ?? 4096
      const p = priceFor(json?.model, estIn) ?? priceFor('claude-sonnet-5-5', 0)
      est = estIn * p.in + estOut * p.out
      if (s.spent + est > s.capUsd) { s.refused++; return refuse(res, 403, 'budget_exhausted', { trial: s.trial, spent: s.spent, est, cap: s.capUsd }) }
      if (BATCH_CAP && batchSpent + est > BATCH_CAP) { s.refused++; return refuse(res, 403, 'batch_budget_exhausted', { trial: s.trial, batchSpent, est }) }
    }
    const headers = {}
    for (const [k, v] of Object.entries(req.headers)) if (!['host', 'x-api-key', 'authorization', 'content-length', 'connection', 'accept-encoding'].includes(k)) headers[k] = v
    headers['x-api-key'] = REAL
    const up = await fetch(UP + req.url, { method: req.method, headers, body })
    const outHeaders = {}
    up.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k)) outHeaders[k] = v })
    res.writeHead(up.status, outHeaders)
    let usage = null, model = json?.model ?? null, partial = false
    const ctype = up.headers.get('content-type') || ''
    if (ctype.includes('text/event-stream')) {
      let buf = ''
      const dec = new TextDecoder()
      try {
        for await (const chunk of up.body) {
          res.write(chunk)
          buf += dec.decode(chunk, { stream: true })
          let i
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i); buf = buf.slice(i + 1)
            if (!line.startsWith('data:')) continue
            let ev; try { ev = JSON.parse(line.slice(5)) } catch { continue }
            if (ev.type === 'message_start') { usage = { ...ev.message?.usage }; model = ev.message?.model ?? model }
            if (ev.type === 'message_delta' && ev.usage) usage = { ...usage, ...ev.usage }
          }
        }
      } catch { partial = true }
      res.end()
    } else {
      const buf = Buffer.from(await up.arrayBuffer())
      res.end(buf)
      try { const j = JSON.parse(buf.toString()); usage = j.usage ?? null; model = j.model ?? model } catch {}
    }
    const c = isMsg ? cost(usage, model) : 0
    const charged = c ?? est // unknown usage is charged at the reservation, never 0
    if (isMsg) { s.spent += charged; s.calls++; batchSpent += charged }
    const declared = Array.isArray(json?.tools) ? json.tools.map((t) => t.type && t.type !== 'custom' ? `server:${t.type}` : `client:${t.name}`) : undefined
    log({ kind: 'call', trial: s.trial, method: req.method, path: req.url, status: up.status, model, usage, declared, maxTokens: json?.max_tokens, thinking: json?.thinking?.type, costUsd: c, charged, provenance: c == null ? 'estimated' : 'measured', partial, ms: Date.now() - t0, stream: ctype.includes('event-stream') })
  } catch (e) {
    log({ kind: 'error', message: String(e?.message || e).slice(0, 300) })
    if (!res.headersSent) refuse(res, 502, 'upstream_error'); else res.end()
  }
})
if (!REAL) { log({ kind: 'fatal', reason: 'no_key_on_stdin' }); process.exit(2) }
server.listen(8080, '0.0.0.0', () => log({ kind: 'listening', batchCap: BATCH_CAP, keyLoaded: true }))
