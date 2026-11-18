// Throwaway K2 spike. The oracle reads only the event log and the rendered requests.
import { Ledger, handleTable, transcript, canon } from './ledger.mjs';
import { stateManifest, manifestLines } from './state.mjs';
import { assemble, tierDigests, nonVolatile } from './assemble.mjs';

export function plain(asm) {
  const r = asm.request;
  return [...r.system.map((s) => s.text), ...r.tools.map((t) => canon(t)),
    ...r.messages.map((m) => (m.calls ? `${m.text}\n${canon(m.calls)}` : m.text))].join('\n');
}

const HANDLE_G = /\b(?:out|hist):\d+\b/g;

export function checkPairs(asm) {
  const msgs = asm.request.messages;
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (m.role === 'tool') {
      let j = i - 1;
      while (j >= 0 && msgs[j].role === 'tool') j -= 1;
      if (j < 0 || msgs[j].role !== 'assistant' || !(msgs[j].calls ?? []).some((c) => c.id === m.callId)) return `orphan tool result ${m.callId}`;
    }
    if (m.role === 'assistant') for (const c of m.calls ?? []) {
      let j = i + 1, found = false;
      while (j < msgs.length && msgs[j].role === 'tool') { if (msgs[j].callId === c.id) found = true; j += 1; }
      if (!found) return `call ${c.id} without result`;
    }
  }
  return null;
}

// before: { asm, manifest, items } captured before compaction. after: the assembly after it.
export function checkCompaction(ledger, runId, scen, before, after, opts) {
  const fails = [];
  const afterPlain = plain(after);
  // C1 state: every pre-compaction manifest line is still present, verbatim, in the request.
  const mAfter = stateManifest(ledger, runId);
  const afterLines = new Set(manifestLines(mAfter));
  for (const l of manifestLines(before.manifest)) {
    if (!afterLines.has(l)) fails.push(`C1 manifest lost: ${l.slice(0, 60)}`);
    else if (!afterPlain.includes(l)) fails.push(`C1 not in request: ${l.slice(0, 60)}`);
  }
  // C2 pairs.
  const p = checkPairs(after); if (p) fails.push(`C2 ${p}`);
  // C3 handles: printed before ⇒ printed after; every printed handle resolves; no duplicate binding.
  const { table, dup } = handleTable(ledger.lineage(runId));
  if (dup.length) fails.push(`C3 duplicate binding ${dup.join(',')}`);
  const beforeH = new Set(plain(before.asm).match(HANDLE_G) ?? []);
  const afterH = new Set(afterPlain.match(HANDLE_G) ?? []);
  for (const h of beforeH) if (!afterH.has(h)) fails.push(`C3 handle dropped from request ${h}`);
  for (const h of afterH) if (!table.has(h) || ledger.store.get(table.get(h).ref).state !== 'ok') fails.push(`C3 unresolvable ${h}`);
  // C4 prefix stability of the stable and context tiers across the compaction.
  for (const t of ['stable', 'context']) if (canon(tierDigests(before.asm, t)) !== canon(tierDigests(after, t))) fails.push(`C4 ${t} tier changed`);
  // C5 replay: a fresh process folding the serialised log renders the identical request.
  const replayed = assemble(Ledger.fromJSON(JSON.parse(JSON.stringify(ledger))), runId, scen, opts);
  if (replayed.digest !== after.digest) fails.push('C5 replay digest differs');
  // C6 budget.
  if (after.historyTokens > opts.targetHistoryTokens) fails.push(`C6 over target ${after.historyTokens}>${opts.targetHistoryTokens}`);
  // C8 reachability: anything no longer shown verbatim is inside a handle the request names.
  for (const it of before.items) {
    if (!it.text || afterPlain.includes(it.text)) continue;
    if (it.handle) { if (!afterH.has(it.handle)) fails.push(`C8 spilled result ${it.ref} lost its handle ${it.handle}`); continue; }
    const esc = JSON.stringify(it.text).slice(1, -1);
    const ok = [...afterH].some((h) => { const c = table.has(h) ? ledger.store.get(table.get(h).ref) : null; return c?.state === 'ok' && (c.text.includes(it.text) || c.text.includes(esc)); });
    if (!ok) fails.push(`C8 unreachable ${it.ref}`);
  }
  return fails;
}

// C7: within one epoch, each request's non-volatile chunk list is a prefix of the next one's.
export function checkEpochPrefix(prev, next) {
  const a = nonVolatile(prev), b = nonVolatile(next);
  return a.every((d, i) => b[i] === d) ? [] : ['C7 request is not a prefix of the next within the epoch'];
}

export const snapshotBefore = (ledger, runId, scen, opts) =>
  ({ asm: assemble(ledger, runId, scen, opts), manifest: stateManifest(ledger, runId), items: transcript(ledger, runId) });
