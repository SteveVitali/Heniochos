// Throwaway K2 spike. Tiered assembly: stable (plan-rendered system and tool declarations) →
// context (repository instructions, rendered once) → history (the P-transcript fold) → volatile
// (a per-request notice that never enters history). Every message is one chunk with a digest, so
// "request n is a prefix of request n+1 within an epoch" is a cheap list comparison (R2 F7).
import { canon, sha, est, transcript } from './ledger.mjs';

export function assemble(ledger, runId, scen, opts = {}) {
  const chunks = [];
  const add = (tier, obj) => { const s = canon(obj); chunks.push({ tier, digest: sha(s), tokens: est(s), text: s }); return obj; };
  const systemText = opts.mutant === 'M5-timestamp-in-system'
    ? `${scen.plan.system}\nCurrent time: ${new Date().toISOString()}`   // a volatile value in the stable tier
    : scen.plan.system;
  const system = [add('stable', { role: 'system', text: systemText })];
  const tools = scen.plan.tools.map((t) => add('stable', { tool: t }));
  const messages = [];
  messages.push(add('context', { role: 'user', text: `<instructions source="${scen.instructions.source}" class="content">\n${scen.instructions.text}\n</instructions>` }));
  for (const it of transcript(ledger, runId)) {
    let text = it.text;
    if (opts.mutant === 'M6-unrecorded-summary' && it.kind === 'summary') text = opts.resummarize(); // re-summarised at render
    const msg = it.role === 'assistant' ? { role: 'assistant', text, calls: it.calls }
      : it.role === 'tool' ? { role: 'tool', callId: it.callId, text }
      : { role: 'user', text };
    messages.push(add('history', msg));
  }
  const steps = ledger.lineage(runId).filter((e) => e.kind === 'model.call.completed' && e.body.purpose === 'main').length;
  messages.push(add('volatile', { role: 'user', text: `[notice: ${steps} of ${scen.maxSteps ?? 60} steps used]` }));
  const tokens = chunks.reduce((a, c) => a + c.tokens, 0);
  const historyTokens = chunks.filter((c) => c.tier === 'history').reduce((a, c) => a + c.tokens, 0);
  return { request: { system, tools, messages }, chunks, tokens, historyTokens, text: chunks.map((c) => c.text).join('\n'), digest: sha(canon(chunks.map((c) => c.digest))) };
}

export const nonVolatile = (a) => a.chunks.filter((c) => c.tier !== 'volatile').map((c) => c.digest);
export const tierDigests = (a, tier) => a.chunks.filter((c) => c.tier === tier).map((c) => c.digest);
