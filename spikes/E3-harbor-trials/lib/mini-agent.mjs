// THROWAWAY (E3 spike). Minimal native participant: one bash tool, Anthropic Messages over the
// broker (placeholder session token only), commands run in the task container via docker exec.
import { docker } from './docker.mjs'

const SYSTEM = (workdir) => `You are a software agent working inside a Linux container through a single bash tool.
The working directory is ${workdir}. Each tool call runs in a fresh bash process with a 120 s limit.
Solve the task completely and verify your work with commands. When you are done, reply with a one-line summary and make no further tool call.`

const TOOLS = [{ name: 'bash', description: 'Run a bash command in the task container and return combined stdout/stderr and the exit code.',
  input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } }]

const clip = (s, n = 5000) => (s.length <= 2 * n ? s : `${s.slice(0, n)}\n…[${s.length - 2 * n} chars elided]…\n${s.slice(-n)}`)

export async function runMiniAgent({ brokerUrl, token, model, container, workdir, instruction, maxTurns, maxTokens, wallMs, run }) {
  const t0 = Date.now()
  const messages = [{ role: 'user', content: instruction }]
  const steps = []
  let outcome = { kind: 'completed', reason: 'answered', cause: 'subject' }
  for (let turn = 1; ; turn++) {
    if (turn > maxTurns) { outcome = { kind: 'budget_exhausted', reason: 'steps', cause: 'subject', limit: maxTurns }; break }
    if (Date.now() - t0 > wallMs) { outcome = { kind: 'budget_exhausted', reason: 'wall_clock', cause: 'subject' }; break }
    // rolling cache breakpoint on the last user content block
    const msgs = messages.map((m, i) => i === messages.length - 1 && Array.isArray(m.content)
      ? { ...m, content: m.content.map((b, j) => j === m.content.length - 1 ? { ...b, cache_control: { type: 'ephemeral' } } : b) } : m)
    const req = { model, max_tokens: maxTokens, system: [{ type: 'text', text: SYSTEM(workdir), cache_control: { type: 'ephemeral' } }], tools: TOOLS, messages: msgs }
    const tc = Date.now()
    const r = await fetch(`${brokerUrl}/v1/messages`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': token, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(req) })
    const j = await r.json().catch(() => ({}))
    if (r.status !== 200) {
      const refusal = r.headers.get('heniochos-refusal')
      run.append('model.call.failed', 'mediated', { status: r.status, refusal, error: j?.error?.message?.slice(0, 200) })
      outcome = refusal === 'budget_exhausted' || refusal === 'batch_budget_exhausted'
        ? { kind: 'budget_exhausted', reason: 'cost_usd', cause: 'subject', refusal }
        : { kind: 'failed', reason: 'model_error', cause: 'infrastructure', status: r.status }
      break
    }
    run.append('model.call.completed', 'reported', { turn, model: j.model, stopReason: j.stop_reason, usage: j.usage, ms: Date.now() - tc })
    messages.push({ role: 'assistant', content: j.content })
    const uses = (j.content || []).filter((b) => b.type === 'tool_use')
    const step = { turn, model: j.model, text: (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n'), usage: j.usage, toolCalls: [], results: [] }
    steps.push(step)
    if (!uses.length && j.stop_reason === 'max_tokens') {
      // output limit hit (often by thinking) before any tool call: nudge once per turn, never treat as done
      messages.push({ role: 'user', content: [{ type: 'text', text: 'Your previous response reached the output token limit before a tool call. Think briefly and make one bash tool call.' }] })
      run.append('kernel.validation.recorded', 'mediated', { turn, verdict: 'retry', reason: 'max_tokens_without_tool_call' })
      continue
    }
    if (!uses.length) break
    const results = []
    for (const u of uses) {
      const cmd = String(u.input?.command ?? '')
      run.append('effects.effect.intended', 'mediated', { tool: 'bash', toolUseId: u.id, argv: ['bash', '-lc', cmd.slice(0, 2000)] })
      const x = await docker(['exec', '-w', workdir, container, 'timeout', '-k', '5', '120', 'bash', '-lc', cmd], { timeoutMs: 135_000 })
      const out = clip((x.stdout + x.stderr) || '')
      run.append('effects.effect.settled', 'mediated', { toolUseId: u.id, exit: x.code, ms: Math.round(x.ms), bytes: (x.stdout + x.stderr).length })
      step.toolCalls.push({ id: u.id, name: 'bash', arguments: { command: cmd } })
      step.results.push({ id: u.id, content: `exit=${x.code}\n${out}` })
      results.push({ type: 'tool_result', tool_use_id: u.id, content: `exit=${x.code}\n${out}` })
    }
    messages.push({ role: 'user', content: results })
  }
  return { outcome, steps, messages, wallMs: Date.now() - t0 }
}
