// Throwaway K2 spike entry point. Model-free; deterministic stubs stand in for summarisers.
// Usage: node spikes/K2-state-preservation/run.mjs --reps 5
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ledger, nextHandle, handleTable, sha, canon } from './lib/ledger.mjs';
import { assemble, tierDigests, nonVolatile } from './lib/assemble.mjs';
import { compact, strategies as S, summarizers } from './lib/compact.mjs';
import { checkCompaction, checkEpochPrefix, snapshotBefore, checkPairs } from './lib/oracle.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const scen = JSON.parse(readFileSync(join(here, 'inputs/scenario.json'), 'utf8'));
const reps = Number(process.argv[process.argv.indexOf('--reps') + 1] || 1);

// Deterministic tool output of a given size.
function output(tool, args, n) {
  const head = `$ ${tool} ${canon(args)}\n`;
  let s = head, i = 0;
  while (s.length < n) s += `L${String(++i).padStart(5, '0')} ${tool}:${args.path ?? (args.argv ?? []).join(' ')} ok\n`;
  return s.slice(0, n);
}

// Records one scenario step as the kernel would: commit groups of ledger facts.
function record(ledger, runId, st, o) {
  const line = ledger.lineage(runId);
  const n = line.filter((e) => e.kind === 'model.call.completed' && e.body.purpose === 'main').length + 1;
  if (st.t === 'user') return ledger.append(runId, [{ kind: 'ledger.input.received', body: { ref: ledger.store.put(st.text) } }]);
  if (st.t === 'facts') return ledger.append(runId, [{ kind: 'context.message.appended', body: { purpose: 'deployment_facts', items: st.items, ref: ledger.store.put('Deployment facts:\n' + st.items.map((x) => `- ${x}`).join('\n')) } }]);
  if (st.t === 'verify') {
    const lastOut = [...handleTable(line).table.keys()].filter((h) => h.startsWith('out:')).pop();
    return ledger.append(runId, [{ kind: 'verify.validation.recorded', body: { validator: st.validator, outcome: st.outcome, outputHandle: st.outcome === 'failed' ? lastOut : undefined } }]);
  }
  const id = `${runId}-c${n}`;
  ledger.append(runId, [{ kind: 'model.call.completed', body: { purpose: 'main', text: '', calls: [{ id, name: st.tool, args: st.args }] } }]);
  const full = output(st.tool, st.args, st.resultChars);
  const resultRef = ledger.store.put(full);
  let spill;
  if (full.length > scen.spillThresholdChars) {
    const h = o.counter ? `out:${++o.counter.out}` : nextHandle(ledger.lineage(runId), 'out');
    spill = { handle: h, ref: resultRef, bytes: full.length, label: `${st.tool} ${(st.args.argv ?? [st.args.path]).join(' ')}`,
      shown: `${full.slice(0, 1200)}\n[output truncated: ${full.length} chars; full output at ${h}]\n${full.slice(-1200)}` };
  }
  return ledger.append(runId, [{ kind: 'effects.effect.settled', body: { callId: id, tool: st.tool, effectClass: st.effect, path: st.args.path, resultRef, spill, todo: st.effect === 'todo' ? st.args.items : undefined } }]);
}

function build(o) {
  const l = new Ledger();
  l.createRun('run-A');
  for (const st of scen.steps) record(l, 'run-A', st, o);
  return l;
}

const window = scen.window.tokens;
function targets(asm) {
  const fixed = asm.tokens - asm.historyTokens;
  return { trigger: Math.floor(window * scen.window.triggerFraction), targetHistoryTokens: Math.floor(window * scen.window.targetFraction) - fixed };
}

const CONFIGS = [
  ['summarize/faithful', () => [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.faithful })]],
  ['summarize/empty', () => [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.empty })]],
  ['summarize/lossy', () => [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.lossy })]],
  ['summarize/hallucinating', () => [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.hallucinating })]],
  ['evict', () => [S.evictToHandle({ keepRecentTokens: 1500 })]],
  ['clear+evict', () => [S.clearToolResults({ keepPairs: 2 }), S.evictToHandle({ keepRecentTokens: 1500 })]],
  ['tiered clear+summarize/lossy', () => [S.clearToolResults({ keepPairs: 2 }), S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.lossy })]],
  ['tiered clear(keep 8)+summarize/empty', () => [S.clearToolResults({ keepPairs: 8 }), S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.empty })]],
];
const MUTANTS = [
  ['M1-no-state-block', 'summarize/lossy'],
  ['M2-split-pair', 'evict'],
  ['M3-resume-counter-reset', 'summarize/lossy'],
  ['M4-fork-counter-restart', 'summarize/lossy'],
  ['M5-timestamp-in-system', 'summarize/lossy'],
  ['M6-unrecorded-summary', 'summarize/lossy'],
  ['M7-clear-without-handle', 'clear+evict'],
];

function suite(name, chainOf, mutant, reason = 'threshold') {
  const o = { mutant, reason, resummarize: () => `summary ${Math.random()}` };
  if (mutant === 'M3-resume-counter-reset') o.counter = { out: 0, hist: 0 };   // M4 gets its counter only in the fork
  const ledger = build(o);
  const pre = assemble(ledger, 'run-A', scen, o);
  const t = targets(pre);
  o.targetHistoryTokens = reason === 'overflow' ? Math.floor(pre.historyTokens * 0.5) : t.targetHistoryTokens;
  if (reason === 'overflow') o.modelFree = true;                // the reactive path never needs a model call
  const fails = [];
  if (reason === 'threshold' && pre.tokens < t.trigger) fails.push(`precondition: no trigger (${pre.tokens} < ${t.trigger})`);
  const before = snapshotBefore(ledger, 'run-A', scen, o);
  const { after, results } = compact(ledger, 'run-A', scen, chainOf(), o);
  fails.push(...checkCompaction(ledger, 'run-A', scen, before, after, o));
  // C7: two more steps inside the new epoch.
  let prev = after;
  for (const st of scen.after) { record(ledger, 'run-A', st, o); const nx = assemble(ledger, 'run-A', scen, o); fails.push(...checkEpochPrefix(prev, nx)); prev = nx; }
  // R1 resume: a fresh process folds the log; its next request equals the live one; new handles do not collide.
  const resumed = Ledger.fromJSON(JSON.parse(JSON.stringify(ledger)));
  const oR = { ...o, counter: o.counter ? { out: 0, hist: 0 } : undefined };   // M3: the in-memory counter restarts
  if (assemble(resumed, 'run-A', scen, oR).digest !== assemble(ledger, 'run-A', scen, o).digest) fails.push('R1 resumed request differs');
  record(resumed, 'run-A', { t: 'call', tool: 'shell', args: { argv: ['pnpm', 'lint'] }, resultChars: 9000, effect: 'exec' }, oR);
  if (handleTable(resumed.lineage('run-A')).dup.length) fails.push('R1 handle collision after resume');
  // F1 fork after the compaction: the child inherits the overlay and the handle table, continues ordinals.
  const compSeq = ledger.runs.get('run-A').events.find((e) => e.kind === 'context.compaction.recorded').seq;
  const forkSeq = compSeq + 1;
  const parentAtFork = Ledger.fromJSON(JSON.parse(JSON.stringify(ledger)));
  parentAtFork.runs.get('run-A').events = parentAtFork.runs.get('run-A').events.filter((e) => e.seq < forkSeq);
  ledger.createRun('run-B', { runId: 'run-A', seq: forkSeq });
  const oF = { ...o, counter: mutant === 'M4-fork-counter-restart' ? { out: 0, hist: 0 } : o.counter };
  const childFirst = assemble(ledger, 'run-B', scen, oF), parentRef = assemble(parentAtFork, 'run-A', scen, o);
  if (canon(nonVolatile(childFirst)) !== canon(nonVolatile(parentRef))) fails.push('F1 fork request is not the parent request at the fork point');
  record(ledger, 'run-B', { t: 'call', tool: 'shell', args: { argv: ['pnpm', 'build'] }, resultChars: 9000, effect: 'exec' }, oF);
  const childT = handleTable(ledger.lineage('run-B'));
  if (childT.dup.length) fails.push('F1 handle collision in fork lineage');
  const parentT = handleTable(parentAtFork.lineage('run-A')).table;
  for (const [h, b] of parentT) if (childT.table.get(h)?.ref.d !== b.ref.d) fails.push(`F1 parent handle ${h} resolves differently in fork`);
  // F2 fork before the compaction: no overlay inherited; parent spill handles still resolve.
  ledger.createRun('run-C', { runId: 'run-A', seq: compSeq });
  const c = assemble(ledger, 'run-C', scen, o);
  if (c.text.includes('task-state')) fails.push('F2 pre-compaction fork saw the overlay');
  if (checkPairs(c)) fails.push('F2 ' + checkPairs(c));
  return { name, mutant: mutant ?? null, reason, fails, results,
    tokens: { before: pre.tokens, beforeHistory: pre.historyTokens, after: after.tokens, afterHistory: after.historyTokens, target: o.targetHistoryTokens },
    digests: { after: after.digest, stable: sha(canon(tierDigests(after, 'stable'))) } };
}

const runs = [];
for (let r = 1; r <= reps; r++) {
  for (const [n, ch] of CONFIGS) for (const reason of ['threshold', 'overflow']) runs.push({ rep: r, ...suite(n, ch, undefined, reason) });
  for (const [m, base] of MUTANTS) runs.push({ rep: r, ...suite(base, CONFIGS.find((c) => c[0] === base)[1], m) });
}

// Crash between the recorded summary call and the compaction event: resume re-plans, reuses the summary.
function crashCase() {
  const o1 = { reason: 'threshold' }, o2 = { reason: 'threshold', crashAfterSummary: true };
  const chain = () => [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: summarizers.faithful })];
  const a = build(o1); o1.targetHistoryTokens = targets(assemble(a, 'run-A', scen, o1)).targetHistoryTokens; compact(a, 'run-A', scen, chain(), o1);
  const b = build(o2); o2.targetHistoryTokens = o1.targetHistoryTokens;
  try { compact(b, 'run-A', scen, chain(), o2); } catch (e) { if (e.message !== 'CRASH_AFTER_SUMMARY') throw e; }
  const resumed = Ledger.fromJSON(JSON.parse(JSON.stringify(b)));
  const o3 = { reason: 'threshold', targetHistoryTokens: o1.targetHistoryTokens };
  compact(resumed, 'run-A', scen, [S.summarizeOldest({ keepRecentTokens: 1500, summarizer: () => { throw new Error('summariser must not be re-called'); } })], o3);
  const ev = (l) => canon(l.runs.get('run-A').events.find((e) => e.kind === 'context.compaction.recorded').body);
  return { served: o3.served ?? 0, identicalEvent: ev(a) === ev(resumed), identicalRequest: assemble(a, 'run-A', scen, o1).digest === assemble(resumed, 'run-A', scen, o3).digest };
}
const crash = crashCase();

const honest = runs.filter((x) => !x.mutant);
const mut = runs.filter((x) => x.mutant);
const honestPass = honest.every((x) => x.fails.length === 0);
const killed = mut.every((x) => x.fails.length > 0);
const deterministic = CONFIGS.every(([n]) => ['threshold', 'overflow'].every((rs) => new Set(honest.filter((x) => x.name === n && x.reason === rs).map((x) => x.digests.after)).size === 1));
const crashOk = crash.served === 1 && crash.identicalEvent && crash.identicalRequest;

mkdirSync(join(here, 'out'), { recursive: true });
const summary = { at: new Date().toISOString(), node: process.version, reps, honestPass, mutantsKilled: killed, deterministic, crash, runs };
writeFileSync(join(here, 'out/results.json'), JSON.stringify(summary, null, 2));
for (const x of runs.filter((x) => x.rep === 1)) {
  const k = x.mutant ? `${x.mutant} (on ${x.name})` : `${x.name} [${x.reason}]`;
  console.log(`${x.fails.length ? (x.mutant ? 'KILLED' : 'FAIL  ') : (x.mutant ? 'SURVIVED' : 'PASS  ')} ${k.padEnd(44)} applied ${x.results.filter((r) => r.outcome === 'applied').map((r) => r.strategy).join('+') || 'none'}; tokens ${x.tokens.before}→${x.tokens.after} (history ${x.tokens.beforeHistory}→${x.tokens.afterHistory}, target ${x.tokens.target})${x.fails.length ? ' :: ' + x.fails.slice(0, 3).join(' | ') : ''}`);
}
console.log(`crash-between-summary-and-record: served=${crash.served} identicalEvent=${crash.identicalEvent} identicalRequest=${crash.identicalRequest}`);
console.log(`honest configs pass: ${honestPass}; all mutants killed: ${killed}; deterministic across ${reps} reps: ${deterministic}`);
process.exit(honestPass && killed && deterministic && crashOk ? 0 : 1);
