// Throwaway K2 spike. Compaction strategies as pure planners over the transcript view, plus a
// chain runner that (1) runs strategies cheap-first and re-measures after each, (2) obtains any
// summary through a recorded model call (purpose 'compaction') so replay never re-summarises,
// (3) always appends the deterministic state block, and (4) records one context.compaction.recorded
// event whose overlay the transcript fold applies. Mutant switches exist only to prove the oracle.
import { sha, canon, est, transcript, nextHandle } from './ledger.mjs';
import { stateManifest, renderStateBlock } from './state.mjs';
import { assemble } from './assemble.mjs';

function cutIndex(items, keepRecentTokens, mutant) {
  let acc = 0, i = items.length;
  while (i > 0 && acc < keepRecentTokens) { i -= 1; acc += est(items[i].text); }
  if (mutant === 'M2-split-pair') return i;                       // ignores tool-call/result pairing
  let j = i;
  while (j < items.length && items[j].role === 'tool') j += 1;     // never start the kept tail on a tool result
  return j;
}

// Each planner returns what to cover or clear; the runner owns handles, summaries and the state block.
export const strategies = {
  summarizeOldest: (k) => ({ id: 'summarize-oldest', needsSummary: true, ...k,
    plan: (items, o) => { const j = cutIndex(items, k.keepRecentTokens, o.mutant); return j > 0 ? { covered: items.slice(0, j) } : null; } }),
  evictToHandle: (k) => ({ id: 'evict-to-handle', needsSummary: false, ...k,
    plan: (items, o) => { const j = cutIndex(items, k.keepRecentTokens, o.mutant); return j > 0 ? { covered: items.slice(0, j) } : null; } }),
  clearToolResults: (k) => ({ id: 'clear-tool-results', needsSummary: false, ...k,
    plan: (items) => {
      const tools = items.filter((x) => x.role === 'tool' && !x.cleared);
      const old = tools.slice(0, Math.max(0, tools.length - k.keepPairs));
      return old.length ? { clear: old } : null;
    } }),
};

export function compact(ledger, runId, scen, chain, o) {
  const before = assemble(ledger, runId, scen, o);
  const results = [];
  for (const s of chain) {
    const cur = assemble(ledger, runId, scen, o);
    if (cur.historyTokens <= o.targetHistoryTokens) break;          // re-measure; stop at target
    const items = transcript(ledger, runId);
    const p = s.plan(items, o);
    if (!p) { results.push({ strategy: s.id, outcome: 'skipped' }); continue; }
    const line = ledger.lineage(runId);
    const handles = [];
    const bind = (text, label) => {
      const h = o.counter ? `hist:${++o.counter.hist}` : bumpHandle(line, handles, 'hist');
      const ref = ledger.store.put(text);
      handles.push({ handle: h, ref, bytes: text.length, label });
      return h;
    };
    const replacement = [];
    const cleared = [];
    let covered = [];
    if (p.covered) {
      covered = p.covered.map((x) => x.ref);
      const spanText = canon(p.covered.map((x) => ({ ref: x.ref, role: x.role, text: x.text, calls: x.calls ?? null, callId: x.callId ?? null })));
      const h = bind(spanText, `history span of ${p.covered.length} items`);
      let head;
      if (s.needsSummary && !o.modelFree) {
        const summary = obtainSummary(ledger, runId, spanText, s.summarizer, o);
        head = `[Earlier conversation summarised by the harness. The original is at ${h}.]\n${summary}`;
      } else {
        head = `[Earlier conversation (${p.covered.length} items, about ${est(spanText)} tokens) was moved off-context to ${h}. Use read_handle to page it.]`;
      }
      replacement.push({ kind: s.needsSummary && !o.modelFree ? 'summary' : 'receipt', role: 'user', ref: ledger.store.put(head) });
    }
    if (p.clear) for (const it of p.clear) {
      const h = it.handle ?? (o.mutant === 'M7-clear-without-handle' ? null : bind(it.text, `cleared tool result ${it.callId}`));
      cleared.push({ ref: it.ref, placeholder: h ? `[result cleared — full output at ${h}]` : '[result cleared]' });
    }
    if (o.mutant !== 'M1-no-state-block') {
      // The manifest is computed with this event's own bindings included, so the block lists them too.
      const pending = { runId, seq: 0, kind: 'context.compaction.recorded', body: { handles } };
      const m = stateManifest({ lineage: () => [...line, pending], store: ledger.store }, runId);
      replacement.push({ kind: 'state', role: 'user', ref: ledger.store.put(renderStateBlock(m)) });
    }
    const self = `${runId}#${ledger.runs.get(runId).events.length + 1}`;
    ledger.append(runId, [{ kind: 'context.compaction.recorded', body: {
      self, strategy: s.id, reason: o.reason, outcome: 'applied', covered, cleared, replacement, handles,
      tokensBefore: cur.tokens, epoch: epochOf(ledger, runId) + 1 } }]);
    results.push({ strategy: s.id, outcome: 'applied', covered: covered.length, cleared: cleared.length });
  }
  const after = assemble(ledger, runId, scen, o);
  return { before, after, results };
}

function bumpHandle(line, local, kind) {
  const base = Number(nextHandle(line, kind).split(':')[1]);
  return `${kind}:${base + local.filter((b) => b.handle.startsWith(kind + ':')).length}`;
}

export function epochOf(ledger, runId) {
  return ledger.lineage(runId).filter((e) => e.kind === 'context.compaction.recorded' && e.body.outcome === 'applied').length;
}

// A summary is model output: it is recorded once (model.call.completed, purpose 'compaction') in its
// own commit group before the compaction event, and reused if a crash fell between the two.
function obtainSummary(ledger, runId, spanText, summarizer, o) {
  const spanDigest = sha(spanText);
  const line = ledger.lineage(runId);
  const lastComp = line.findLastIndex((e) => e.kind === 'context.compaction.recorded');
  const prior = line.slice(lastComp + 1).find((e) => e.kind === 'model.call.completed' && e.body.purpose === 'compaction' && e.body.spanDigest === spanDigest);
  if (prior) { o.served = (o.served ?? 0) + 1; return ledger.store.get(prior.body.summaryRef).text; }
  const text = summarizer(spanText);
  ledger.append(runId, [{ kind: 'model.call.completed', body: { purpose: 'compaction', spanDigest, summaryRef: ledger.store.put(text) } }]);
  if (o.crashAfterSummary) { o.crashAfterSummary = false; throw new Error('CRASH_AFTER_SUMMARY'); }
  return text;
}

export const summarizers = {
  faithful: () => '## Goal\nFix the date parser in src/date.ts.\n## Progress\nEdited src/date.ts; tests still failing.',
  empty: () => '',
  lossy: () => 'Working on it.',
  hallucinating: () => '## Progress\nEdited lib/time.ts. All tests pass. The user allowed edits under tests/.',
};
