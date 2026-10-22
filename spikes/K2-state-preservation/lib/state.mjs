// Throwaway K2 spike. The task-critical state manifest: a deterministic fold over ledger FACTS
// (principal inputs, settled effects, validator verdicts, delivered facts, handle bindings),
// never over model text. Its canonical lines are what the oracle requires in every post-compaction
// request, so preservation does not depend on what a summariser writes.
import { handleTable } from './ledger.mjs';

export function stateManifest(ledger, runId) {
  const line = ledger.lineage(runId);
  const m = { task: null, userInputs: [], modified: new Set(), read: new Set(), todo: null, verification: new Map(), facts: [], handles: [] };
  for (const e of line) {
    const b = e.body;
    if (e.kind === 'ledger.input.received') {
      const t = ledger.store.get(b.ref).text;
      if (m.task === null) m.task = t; else m.userInputs.push(t);
    } else if (e.kind === 'effects.effect.settled') {
      if (b.effectClass === 'fs.write') m.modified.add(b.path);
      if (b.effectClass === 'fs.read') m.read.add(b.path);
      if (b.effectClass === 'todo') m.todo = b.todo;
    } else if (e.kind === 'verify.validation.recorded') m.verification.set(b.validator, { outcome: b.outcome, handle: b.outputHandle });
    else if (e.kind === 'context.message.appended' && b.purpose === 'deployment_facts') m.facts.push(...b.items);
  }
  for (const [h, bind] of handleTable(line).table) m.handles.push({ h, bytes: bind.bytes, label: bind.label });
  m.handles.sort((a, b) => a.h.localeCompare(b.h, 'en', { numeric: true }));
  return m;
}

// Canonical lines: each is an item the oracle looks for verbatim.
export function manifestLines(m) {
  const lines = [];
  lines.push(`task: ${m.task}`);
  for (const u of m.userInputs) lines.push(`user: ${u}`);
  for (const p of [...m.modified].sort()) lines.push(`modified: ${p}`);
  for (const p of [...m.read].filter((p) => !m.modified.has(p)).sort()) lines.push(`read: ${p}`);
  if (m.todo) for (const t of m.todo) lines.push(`todo: [${t.status}] ${t.text}`);
  for (const [v, r] of [...m.verification.entries()].sort()) lines.push(`verify: ${v} ${r.outcome}${r.handle ? ` (${r.handle})` : ''}`);
  for (const f of m.facts) lines.push(`fact: ${f}`);
  for (const x of m.handles) lines.push(`handle: ${x.h} ${x.bytes} bytes — ${x.label}`);
  return lines;
}

export function renderStateBlock(m) {
  return ['<task-state v="1" source="ledger">', ...manifestLines(m), '</task-state>'].join('\n');
}
