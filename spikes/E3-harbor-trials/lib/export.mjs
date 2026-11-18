// THROWAWAY (E3 spike). Exports from a finished trial: ATIF v1.8 trajectory (Harbor RFC 0001),
// and a draft Heniochos rollout record with token-level projections refused when tokens are absent.
const BASH_DEF = { type: 'function', function: { name: 'bash', description: 'Run a bash command', parameters: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } } }
const metricsOf = (u) => u ? { prompt_tokens: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), completion_tokens: u.output_tokens || 0, cached_tokens: u.cache_read_input_tokens || 0 } : undefined

export function atifFromMiniAgent({ trialId, model, instruction, steps }) {
  const out = [{ step_id: 1, source: 'user', message: instruction }]
  for (const s of steps) {
    const st = { step_id: out.length + 1, source: 'agent', model_name: s.model, message: s.text || '', llm_call_count: 1 }
    if (s.toolCalls.length) {
      st.tool_calls = s.toolCalls.map((t) => ({ tool_call_id: t.id, function_name: t.name, arguments: t.arguments }))
      st.observation = { results: s.results.map((r) => ({ source_call_id: r.id, content: r.content })) }
    }
    const m = metricsOf(s.usage); if (m) st.metrics = m
    out.push(st)
  }
  return finish({ trialId, agent: { name: 'e3-mini-agent', version: '0.0.0', model_name: model, tool_definitions: [BASH_DEF] }, steps: out })
}

export function atifFromClaude({ trialId, model, instruction, msgs, version }) {
  const out = [{ step_id: 1, source: 'user', message: instruction }]
  const byId = new Map()
  for (const m of msgs) {
    if (m.type === 'assistant') {
      const id = m.message?.id ?? `anon-${out.length}`
      let st = byId.get(id)
      if (!st) { st = { step_id: out.length + 1, source: 'agent', model_name: m.message?.model, message: '' }; byId.set(id, st); out.push(st) }
      for (const b of m.message?.content ?? []) {
        if (b.type === 'text') st.message += (st.message ? '\n' : '') + b.text
        if (b.type === 'thinking' && b.thinking) st.reasoning_content = (st.reasoning_content ?? '') + b.thinking
        if (b.type === 'tool_use') (st.tool_calls ??= []).push({ tool_call_id: b.id, function_name: b.name, arguments: b.input ?? {} })
      }
      const mm = metricsOf(m.message?.usage); if (mm) st.metrics = { ...mm, extra: { provenance: 'participant-reported, per-message (not final)' } }
    }
    if (m.type === 'user' && Array.isArray(m.message?.content)) {
      for (const b of m.message.content) if (b.type === 'tool_result') {
        const owner = [...byId.values()].find((s) => s.tool_calls?.some((t) => t.tool_call_id === b.tool_use_id))
        if (!owner) continue
        const content = typeof b.content === 'string' ? b.content : (b.content ?? []).map((x) => x.text ?? '').join('\n')
        ;(owner.observation ??= { results: [] }).results.push({ source_call_id: b.tool_use_id, content })
      }
    }
    if (m.type === 'system' && m.subtype === 'compact_boundary') out.push({ step_id: out.length + 1, source: 'system', message: 'Context compaction performed', extra: { context_management: { type: 'compaction', boundary: 'replace' } } })
  }
  return finish({ trialId, agent: { name: 'claude-code', version: version ?? 'unknown', model_name: model }, steps: out })
}

function finish({ trialId, agent, steps }) {
  const fm = { total_prompt_tokens: 0, total_completion_tokens: 0, total_cached_tokens: 0, total_steps: steps.length }
  for (const s of steps) if (s.metrics) { fm.total_prompt_tokens += s.metrics.prompt_tokens; fm.total_completion_tokens += s.metrics.completion_tokens; fm.total_cached_tokens += s.metrics.cached_tokens }
  return { schema_version: 'ATIF-v1.8', session_id: trialId, trajectory_id: trialId, agent, steps, final_metrics: fm }
}

// Draft `heniochos/rollout` record: references, not content, unless an export profile opts in.
export function rolloutRecord({ c, trial, participant, outcome, score, egress, reported, turns, atifRef }) {
  const tokenLevel = turns.every((t) => t.promptTokenIds && t.completionTokenIds)
  const reasons = []
  if (c.contamination.canary) reasons.push('benchmark_canary')
  if (!tokenLevel) reasons.push('token_ids_unavailable')
  if (score.outcome !== 'scored') reasons.push('not_scorable')
  return {
    schema: 'heniochos/rollout@0-draft',
    case: { id: c.caseId, source: c.source, contamination: c.contamination },
    trial, participant, outcome,
    reward: score.outcome === 'scored' ? { value: score.rewards[c.verifier.scale.key] ?? null, all: score.rewards, scale: c.verifier.scale, scorer: 'harbor-reward-file', scoringRun: score.runRef } : { outcome: 'not-scorable', reason: score.reason, cause: score.cause },
    usage: { egress, reported },
    turns: turns.map((t, i) => ({ index: i, model: t.model, requestRef: t.requestRef ?? null, responseRef: t.responseRef ?? null, promptTokenIds: t.promptTokenIds ?? 'unavailable', completionTokenIds: t.completionTokenIds ?? 'unavailable', logprobs: t.logprobs ?? 'unavailable', lossMask: tokenLevel ? 'assistant-tokens' : 'n/a' })),
    trajectory: atifRef,
    projections: {
      'atif@1.8': { status: 'written', ref: atifRef },
      'harbor-rollout-detail': tokenLevel ? { status: 'writable' } : { status: 'refused', reason: 'token_ids_unavailable' },
      'openenv-training-trace@1': tokenLevel ? { status: 'writable' } : { status: 'refused', reason: 'token_ids_unavailable' },
    },
    training: { eligible: reasons.length === 0, reasons },
  }
}
