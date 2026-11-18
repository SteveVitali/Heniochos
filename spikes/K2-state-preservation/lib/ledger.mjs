// Throwaway K2 spike. A minimal in-memory model of the R2 ledger, enough to test K2's contracts:
// runs are lines of events (runId, seq), forks are new runs with an exclusive source position,
// captured content lives in a content store and is referenced by digest, and every view
// (transcript, handle table, state manifest) is a pure fold over the run's lineage.
import { createHash } from 'node:crypto';

export const sha = (s) => 'sha256:' + createHash('sha256').update(s).digest('hex');

// RFC 8785-like canonical JSON for the I-JSON values used here (sorted keys, no whitespace).
export function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
}

export class ContentStore {
  constructor() { this.blobs = new Map(); }
  put(text) { const d = sha(text); this.blobs.set(d, text); return { d, n: text.length }; }
  get(ref) { return this.blobs.has(ref.d) ? { state: 'ok', text: this.blobs.get(ref.d) } : { state: 'missing' }; }
  toJSON() { return [...this.blobs.entries()]; }
  static fromJSON(entries) { const s = new ContentStore(); for (const [k, v] of entries) s.blobs.set(k, v); return s; }
}

export class Ledger {
  constructor(store = new ContentStore()) { this.runs = new Map(); this.store = store; }
  createRun(runId, forkOf) {
    if (forkOf) {
      const parent = this.runs.get(forkOf.runId);
      if (!parent || forkOf.seq < 1 || forkOf.seq > parent.events.length + 1) throw new Error('bad forkOf');
    }
    this.runs.set(runId, { runId, forkOf, events: [] });
    this.append(runId, [{ kind: 'ledger.run.created', body: { runId, forkOf: forkOf ?? null } }]);
    return runId;
  }
  // A commit group: all or nothing. Seq is dense per run.
  append(runId, group) {
    const run = this.runs.get(runId);
    const out = [];
    for (const ev of group) {
      const e = { runId, seq: run.events.length + 1, kind: ev.kind, body: structuredClone(ev.body) };
      run.events.push(e); out.push(e);
    }
    return out;
  }
  // The lineage of a run: the parent's events strictly before forkOf.seq (recursively), then its own.
  lineage(runId) {
    const run = this.runs.get(runId);
    const own = run.events;
    if (!run.forkOf) return [...own];
    const parentLine = this.lineage(run.forkOf.runId);
    const inherited = parentLine.filter((e) => e.runId !== run.forkOf.runId || e.seq < run.forkOf.seq);
    return [...inherited, ...own.filter((e) => e.kind !== 'ledger.run.created')];
  }
  toJSON() { return { runs: [...this.runs.values()], store: this.store.toJSON() }; }
  static fromJSON(o) {
    const l = new Ledger(ContentStore.fromJSON(o.store));
    for (const r of o.runs) l.runs.set(r.runId, structuredClone(r));
    return l;
  }
}

const HANDLE_RE = /^(out|hist):(\d+)$/;

// Handle bindings ride inside the events that create them: effects.effect.settled.spill (tool output)
// and context.compaction.recorded.handles (history spans). The table is a fold, never a counter.
export function handleTable(lineage) {
  const table = new Map();
  const dup = [];
  for (const e of lineage) {
    const bindings = [];
    if (e.kind === 'effects.effect.settled' && e.body.spill) bindings.push(e.body.spill);
    if (e.kind === 'context.compaction.recorded') bindings.push(...(e.body.handles ?? []));
    for (const b of bindings) {
      if (!HANDLE_RE.test(b.handle)) throw new Error('bad handle ' + b.handle);
      if (table.has(b.handle)) dup.push(b.handle);
      table.set(b.handle, { ...b, origin: `${e.runId}#${e.seq}` });
    }
  }
  return { table, dup };
}

export function nextHandle(lineage, kind) {
  let max = 0;
  for (const h of handleTable(lineage).table.keys()) {
    const m = HANDLE_RE.exec(h);
    if (m[1] === kind) max = Math.max(max, Number(m[2]));
  }
  return `${kind}:${max + 1}`;
}

export const est = (s) => Math.ceil(s.length / 4); // heuristic token estimate (provenance: estimated)

// P-transcript: the model-context view of the lineage, with compaction overlays applied.
// Items are messages; tool results carry their call id so pair integrity can be checked.
export function transcript(ledger, runId) {
  const line = ledger.lineage(runId);
  let items = [];
  for (const e of line) {
    const ref = `${e.runId}#${e.seq}`;
    const b = e.body;
    if (e.kind === 'ledger.input.received') items.push({ ref, role: 'user', text: ledger.store.get(b.ref).text, src: 'principal' });
    else if (e.kind === 'context.message.appended') items.push({ ref, role: 'user', text: ledger.store.get(b.ref).text, src: 'context' });
    else if (e.kind === 'model.call.completed' && b.purpose === 'main')
      items.push({ ref, role: 'assistant', text: b.text ?? '', calls: b.calls ?? [], src: 'model' });
    else if (e.kind === 'effects.effect.settled') {
      const shown = b.spill ? b.spill.shown : ledger.store.get(b.resultRef).text;
      items.push({ ref, role: 'tool', callId: b.callId, text: shown, src: 'tool', fullRef: b.resultRef, handle: b.spill?.handle });
    } else if (e.kind === 'verify.validation.recorded')
      items.push({ ref, role: 'user', text: `[validator ${b.validator}: ${b.outcome}${b.outputHandle ? ` — output at ${b.outputHandle}` : ''}]`, src: 'verify' });
    else if (e.kind === 'context.compaction.recorded' && b.outcome === 'applied') items = applyOverlay(items, b, ledger.store);
  }
  return items;
}

function applyOverlay(items, ov, store) {
  const covered = new Set(ov.covered);
  const cleared = new Map(ov.cleared.map((c) => [c.ref, c.placeholder]));
  const repl = ov.replacement.map((r) => ({ ref: `${ov.self}/${r.kind}`, role: r.role, text: store.get(r.ref).text, src: 'compaction', kind: r.kind }));
  const head = repl.filter((r) => r.kind !== 'state');
  const state = repl.filter((r) => r.kind === 'state');
  const out = [];
  let inserted = false;
  for (const it of items) {
    if (it.src === 'compaction' && it.kind === 'state' && state.length) continue; // superseded by this epoch's block
    if (covered.has(it.ref)) {
      if (!inserted) { out.push(...head); inserted = true; }
      continue;
    }
    out.push(cleared.has(it.ref) ? { ...it, text: cleared.get(it.ref), cleared: true } : it);
  }
  if (!inserted && head.length) out.unshift(...head);
  // The epoch's state block sits right after the last compaction-originated item: the head of the history tier.
  let last = -1;
  out.forEach((x, i) => { if (x.src === 'compaction') last = i; });
  out.splice(last + 1, 0, ...state);
  return out;
}
