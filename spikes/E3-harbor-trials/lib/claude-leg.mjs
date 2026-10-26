// THROWAWAY (E3 spike). Hosted participant: Claude Code CLI (native linux binary, bind-mounted
// read-only at /opt/claude/claude) run headless INSIDE the task container. It holds only the
// per-trial session token; ANTHROPIC_BASE_URL points at the broker on the internal network.
// HOME and CLAUDE_CONFIG_DIR are fresh directories inside the container (never the host user's).
import { docker } from './docker.mjs'

export async function runClaude({ container, workdir, instruction, model, token, maxTurns, wallMs, run, extraEnv = {} }) {
  const home = `/tmp/e3-cc-home-${token.slice(-8)}`
  await docker(['exec', container, 'mkdir', '-p', `${home}/.claude`])
  const env = {
    HOME: home, CLAUDE_CONFIG_DIR: `${home}/.claude`,
    ANTHROPIC_BASE_URL: 'http://e3spike-broker:8080', ANTHROPIC_API_KEY: token, ANTHROPIC_MODEL: model,
    ANTHROPIC_SMALL_FAST_MODEL: model, IS_SANDBOX: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    DISABLE_AUTOUPDATER: '1', DISABLE_TELEMETRY: '1', DISABLE_ERROR_REPORTING: '1',
    ...extraEnv,
  }
  if (Object.keys(extraEnv).length) run.append('hosting.knobs.recorded', 'mediated', { env: extraEnv })
  const envArgs = Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`])
  const args = ['exec', '-i', '-w', workdir, ...envArgs, container, '/opt/claude/claude', '-p', '--output-format', 'stream-json', '--verbose',
    '--model', model, '--max-turns', String(maxTurns), '--permission-mode', 'bypassPermissions']
  const lines = []
  let partial = ''
  const t0 = Date.now()
  const r = await docker(args, {
    input: instruction, timeoutMs: wallMs,
    onStdout: (s) => { partial += s; let i; while ((i = partial.indexOf('\n')) >= 0) { const l = partial.slice(0, i); partial = partial.slice(i + 1); if (l.trim()) lines.push(l) } },
  })
  if (r.killed) await docker(['exec', container, 'pkill', '-KILL', '-f', '/opt/claude/claude']) // host kill after the wall clock
  const msgs = lines.map((l) => { try { return JSON.parse(l) } catch { return { type: '_unparsed', raw: l.slice(0, 200) } } })
  const init = msgs.find((m) => m.type === 'system' && m.subtype === 'init')
  const result = msgs.findLast((m) => m.type === 'result')
  for (const m of msgs) {
    if (m.type === 'assistant') for (const b of m.message?.content ?? []) if (b.type === 'tool_use') run.append('effects.effect.intended', 'reported', { tool: b.name, toolUseId: b.id })
    if (m.type === 'user') for (const b of (Array.isArray(m.message?.content) ? m.message.content : [])) if (b.type === 'tool_result') run.append('effects.effect.settled', 'reported', { toolUseId: b.tool_use_id, isError: !!b.is_error })
    if (m.type === 'system' && m.subtype === 'compact_boundary') run.append('context.compaction.recorded', 'reported', { trigger: m.compact_metadata?.trigger, pre: m.compact_metadata?.pre_tokens })
  }
  if (init) run.append('hosting.handle.recorded', 'reported', { sessionId: init.session_id, version: init.claude_code_version, model: init.model, apiKeySource: init.apiKeySource, permissionMode: init.permissionMode, tools: init.tools?.length })
  let outcome
  if (r.killed) outcome = { kind: 'budget_exhausted', reason: 'wall_clock', cause: 'subject', native: 'host_kill' }
  else if (!result) outcome = { kind: 'failed', reason: '_participant_crashed', cause: 'infrastructure', exit: r.code, stderr: r.stderr.slice(-300) }
  else if (result.subtype === 'success' && !result.is_error) outcome = { kind: 'completed', reason: 'answered', cause: 'subject', native: result.subtype }
  else if (result.subtype === 'error_max_turns') outcome = { kind: 'budget_exhausted', reason: 'steps', cause: 'subject', native: result.subtype }
  else if (result.is_error && /heniochos: budget/.test(JSON.stringify(result))) outcome = { kind: 'budget_exhausted', reason: 'cost_usd', cause: 'subject', native: result.subtype }
  else outcome = { kind: 'failed', reason: 'model_error', cause: 'infrastructure', native: result.subtype, terminal: result.terminal_reason }
  return { outcome, msgs, init, result, exit: r.code, stderrTail: r.stderr.slice(-500), wallMs: Date.now() - t0 }
}
