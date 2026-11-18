// Throwaway (W1, OBS-P4-002). Measures provider prompt-cache reads for fork versus fresh child first calls.
// Secrets only from process.env (passed by launch.mjs through an explicit allowlist). Never logs headers or keys.
// Hard caps: max_tokens per call, --max-calls, --wall-ms, and a running cost meter that aborts at --cap-usd.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..')
const STOP_FILE = join(repoRoot, 'docs', 'planning', 'work', 'W1', 'STOP-PAID')

// ---- arguments -------------------------------------------------------------------------------------------
const args = Object.fromEntries(process.argv.slice(2).map((a, i, all) => a.startsWith('--')
  ? [a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'] : null).filter(Boolean))
const provider = args.provider                       // 'anthropic' | 'openai'
const N = Number(args.n ?? 5)                         // fork children and fresh children each
const NEG = Number(args.neg ?? 2)                     // negative-control forks (perturbed tool description)
const CAP_USD = Number(args['cap-usd'] ?? 0)          // running meter abort threshold (leg worst case)
const MAX_CALLS = Number(args['max-calls'] ?? 13)
const WALL_MS = Number(args['wall-ms'] ?? 600_000)
const DRY = args['dry-run'] === 'true'
const MAX_INPUT_TOKENS = 10_000                       // per-call bound used by the pre-flight and the meter fallback
if (!['anthropic', 'openai'].includes(provider)) { console.error('--provider anthropic|openai'); process.exit(2) }
if (!DRY && !(CAP_USD > 0)) { console.error('--cap-usd required for a paid run'); process.exit(2) }

// ---- prices (USD per million tokens), from the pages recorded in the sheet ----------------------------------
const PRICE = {
  anthropic: { model: 'claude-haiku-5-5', input: 0.10, write5m: 0.125, read: 0.01, output: 0.50, maxOut: 16 },
  openai: { model: 'gpt-5-nano', input: 0.05, read: 0.005, output: 0.40, maxOut: 256 },
}[provider]

// ---- inputs ------------------------------------------------------------------------------------------------
const inp = (f) => readFileSync(join(here, 'inputs', f), 'utf8')
const baseTools = JSON.parse(inp('tools.json'))
const systemStable = inp('system-stable.txt')
const contextTemplate = inp('context-template.txt')
const history = JSON.parse(inp('history.json'))
const taskFork = inp('task-fork.txt').trim()
const taskFresh = inp('task-fresh.txt').trim()
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
const nonce = `trial ${provider} ${stamp}`            // makes every cache entry specific to this trial
const conversationId = `w1-fork-cache-${stamp}`         // OpenAI prompt_cache_key: one per conversation (FK6)

function toolsFor(perturb) {
  const t = structuredClone(baseTools)
  t[0].description = `[${nonce}] ` + t[0].description
  if (perturb) t[3].description = t[3].description.replace('Fictional tool 4', 'Fictional tool four')
  return t
}
const ctxFor = (ws) => contextTemplate.replace('{WORKSPACE}', ws)

// A request is an ordered list of chunks (K2 §3.3): tools, stable system, context, then history items.
// Chunk digests are over content only; cache markers are placement decisions, not content (K2/K4 split).
function logicalRequest(kind, i) {
  const tools = toolsFor(kind === 'negative')
  const context = kind === 'fresh' ? ctxFor(`/workspace/child-${i}`) : ctxFor('/workspace/parent')
  const msgs = kind === 'fresh' ? [{ role: 'user', text: taskFresh }]
    : kind === 'parent' ? history.slice()
    : [...history, { role: 'user', text: taskFork }]
  return { kind, i, tools, system: [systemStable, context], msgs }
}
const sha = (s) => createHash('sha256').update(s).digest('hex')
function chunkList(r) {
  return [
    ...r.tools.map((t) => ({ tier: 'stable', what: `tool:${t.name}`, d: sha(JSON.stringify(t)) })),
    { tier: 'stable', what: 'system', d: sha(r.system[0]) },
    { tier: 'context', what: 'context', d: sha(r.system[1]) },
    ...r.msgs.map((m, k) => ({ tier: 'history', what: `msg${k}:${m.role}`, d: sha(m.role + '\n' + m.text) })),
  ]
}
const estTokens = (r) => Math.round((JSON.stringify(r.tools).length + r.system.join('').length + r.msgs.reduce((a, m) => a + m.text.length, 0)) / 3)

// ---- provider bodies -----------------------------------------------------------------------------------------
// Anthropic markers (K2 defaults): B1 end of stable (system[0]), B2 end of context (system[1]), B3 last history block.
// A fork also carries B4 at the inherited end (the parent's B3 position), the position whose entry is known to exist.
function anthropicBody(r) {
  const cc = { type: 'ephemeral' }
  const messages = r.msgs.map((m) => ({ role: m.role, content: [{ type: 'text', text: m.text }] }))
  messages[messages.length - 1].content[0].cache_control = cc                       // B3
  if (r.kind === 'fork' || r.kind === 'negative') messages[history.length - 1].content[0].cache_control = cc   // B4
  return {
    model: PRICE.model, max_tokens: PRICE.maxOut, thinking: { type: 'disabled' },
    tools: r.tools, tool_choice: { type: 'none' },
    system: [{ type: 'text', text: r.system[0], cache_control: cc }, { type: 'text', text: r.system[1], cache_control: cc }],
    messages,
  }
}
function openaiBody(r) {
  return {
    model: PRICE.model, max_output_tokens: PRICE.maxOut, reasoning: { effort: 'minimal' }, store: false,
    prompt_cache_key: conversationId, tool_choice: 'none',
    tools: r.tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.input_schema, strict: false })),
    input: [
      { role: 'developer', content: [{ type: 'input_text', text: r.system[0] }] },
      { role: 'developer', content: [{ type: 'input_text', text: r.system[1] }] },
      ...r.msgs.map((m) => m.role === 'user'
        ? { role: 'user', content: [{ type: 'input_text', text: m.text }] }
        : { role: 'assistant', content: [{ type: 'output_text', text: m.text }] }),
    ],
  }
}

// ---- plan: parent, then interleaved fork/fresh, then negative controls -------------------------------------
const plan = [logicalRequest('parent', 0)]
for (let i = 1; i <= N; i++) { plan.push(logicalRequest('fork', i)); plan.push(logicalRequest('fresh', i)) }
for (let i = 1; i <= NEG; i++) plan.push(logicalRequest('negative', i))
if (plan.length > MAX_CALLS) { console.error(`plan has ${plan.length} calls > --max-calls ${MAX_CALLS}`); process.exit(2) }

// ---- prefix-identity check (no provider call) ---------------------------------------------------------------
const parentChunks = chunkList(plan[0])
const nStable = baseTools.length + 1
function check(r) {
  const c = chunkList(r)
  let prefix = 0
  while (prefix < Math.min(c.length, parentChunks.length) && c[prefix].d === parentChunks[prefix].d) prefix++
  const stableEqual = c.slice(0, nStable).every((x, k) => x.d === parentChunks[k].d)
  const forkOk = prefix === parentChunks.length && c.length === parentChunks.length + 1
  return { kind: r.kind, i: r.i, chunks: c.length, sharedPrefixChunks: prefix, stableEqual,
    expectation: r.kind === 'fork' ? (forkOk ? 'ok: whole parent prefix identical' : 'MISMATCH')
      : r.kind === 'fresh' ? (stableEqual && prefix === nStable ? 'ok: stable tier identical, context differs' : 'MISMATCH')
      : r.kind === 'negative' ? (prefix < nStable ? `ok (control): first divergence at chunk ${prefix}` : 'MISMATCH (control not perturbed)')
      : 'parent', estTokens: estTokens(r) }
}
const identity = plan.map(check)
const outDir = join(here, 'out', `${provider}-${stamp}`)
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'identity.json'), JSON.stringify({ parentChunks, identity }, null, 2))
console.log('prefix-identity check (chunk lists, no provider call):')
for (const x of identity) console.log(`  ${x.kind.padEnd(8)} #${x.i}  chunks=${x.chunks} sharedPrefix=${x.sharedPrefixChunks} est=${x.estTokens}  ${x.expectation}`)
if (identity.some((x) => x.expectation.includes('MISMATCH'))) { console.error('identity check failed; no paid call made'); process.exit(3) }
if (identity.some((x) => x.estTokens > MAX_INPUT_TOKENS)) { console.error('a request exceeds the input bound; no paid call made'); process.exit(3) }
const worst = plan.length * (MAX_INPUT_TOKENS * (PRICE.write5m ?? PRICE.input) + PRICE.maxOut * PRICE.output) / 1e6
console.log(`plan: ${plan.length} calls; worst case ${worst.toFixed(6)} USD; cap ${CAP_USD}`)
if (DRY) { console.log('dry run: stopping before any provider call'); process.exit(0) }
if (worst > CAP_USD + 1e-9) { console.error('worst case above --cap-usd; refusing'); process.exit(3) }

// ---- paid calls ---------------------------------------------------------------------------------------------
if (existsSync(STOP_FILE)) { console.error('STOP-PAID present: paid leg vetoed; no call made'); process.exit(4) }
const key = provider === 'anthropic' ? process.env.ANTHROPIC_API_KEY : process.env.OPENAI_API_KEY
if (!key) { console.error('credential not present in the environment'); process.exit(5) }
const deadline = Date.now() + WALL_MS
let meter = 0
const results = []
function costOf(u) {
  if (!u) return { usd: (MAX_INPUT_TOKENS * (PRICE.write5m ?? PRICE.input) + PRICE.maxOut * PRICE.output) / 1e6, basis: 'bound' }
  if (provider === 'anthropic') {
    const usd = (u.input_tokens * PRICE.input + (u.cache_creation_input_tokens ?? 0) * PRICE.write5m
      + (u.cache_read_input_tokens ?? 0) * PRICE.read + u.output_tokens * PRICE.output) / 1e6
    return { usd, basis: 'usage' }
  }
  const cached = u.input_tokens_details?.cached_tokens ?? 0
  const usd = ((u.input_tokens - cached) * PRICE.input + cached * PRICE.read + u.output_tokens * PRICE.output) / 1e6
  return { usd, basis: 'usage' }
}
function norm(u) {
  if (!u) return null
  if (provider === 'anthropic') return { inTotal: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
    uncached: u.input_tokens, cacheWrite: u.cache_creation_input_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, out: u.output_tokens }
  const cached = u.input_tokens_details?.cached_tokens ?? 0
  return { inTotal: u.input_tokens, uncached: u.input_tokens - cached, cacheWrite: 0, cacheRead: cached, out: u.output_tokens,
    reasoning: u.output_tokens_details?.reasoning_tokens ?? 0 }
}
for (const r of plan) {
  if (Date.now() > deadline) { console.error('wall-clock cap reached; stopping'); break }
  if (meter >= CAP_USD) { console.error('cost meter reached the cap; stopping'); break }
  const body = provider === 'anthropic' ? anthropicBody(r) : openaiBody(r)
  const url = provider === 'anthropic' ? 'https://api.anthropic.com/v1/messages' : 'https://api.openai.com/v1/responses'
  const headers = provider === 'anthropic'
    ? { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }
    : { 'content-type': 'application/json', authorization: `Bearer ${key}` }
  const t0 = Date.now()
  let status = 0, json = null, err = null, requestId = null
  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(90_000) })
    status = res.status
    requestId = res.headers.get('request-id') ?? res.headers.get('x-request-id')
    json = await res.json().catch(() => null)
    if (!res.ok) err = { status, message: json?.error?.message ?? 'non-2xx' }
  } catch (e) { err = { status, message: String(e?.message ?? e) } }
  const usage = provider === 'anthropic' ? json?.usage : json?.usage
  const c = costOf(err ? null : usage)
  meter += c.usd
  const row = { kind: r.kind, i: r.i, status, requestId, ms: Date.now() - t0, model: json?.model ?? null,
    stop: json?.stop_reason ?? json?.status ?? null, usage: norm(usage), rawUsage: usage ?? null, costUsd: c.usd, costBasis: c.basis,
    meterUsd: meter, error: err, at: new Date(t0).toISOString() }
  results.push(row)
  const u = row.usage
  console.log(`${r.kind.padEnd(8)} #${r.i} ${status} ${row.ms}ms in=${u?.inTotal} read=${u?.cacheRead} write=${u?.cacheWrite} uncached=${u?.uncached} out=${u?.out} cost=${c.usd.toFixed(7)} meter=${meter.toFixed(6)}${err ? ' ERR ' + err.message : ''}`)
  writeFileSync(join(outDir, 'results.json'), JSON.stringify({ provider, model: PRICE.model, stamp, nonce, conversationId, price: PRICE,
    capUsd: CAP_USD, results }, null, 2))
}
console.log(`done: ${results.length} calls, meter ${meter.toFixed(6)} USD; raw: ${outDir}`)
