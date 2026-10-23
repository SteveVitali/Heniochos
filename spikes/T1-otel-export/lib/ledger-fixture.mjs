// THROWAWAY spike code for unit T1. Not product code; nothing outside spikes/T1-otel-export may import it.
// Generates a synthetic conversation in R2's logical envelope (R2 §3.3, §3.5): a native coding run with
// model steps, tool effects (one denied, one approved after an ask, one MCP), a model retry, a compaction
// with its summariser call, a subagent child run, a terminal outcome (K1 §6.1), and a scorer run whose
// evals.score.recorded targets the coding run. Captured content goes to the content store (encrypted
// under the conversation scope, Q-48); bodies carry only metadata and artifact refs.
// Two fields are T1 proposals not yet in K4's payload: model.call.requested.params and
// model.call.completed.timing (marked `t1Proposal` in the body for the loss report).
import { createHash, randomBytes } from 'node:crypto';

export function uuidv7(ms) {
  const b = randomBytes(16);
  const t = BigInt(ms);
  for (let i = 0; i < 6; i++) b[i] = Number((t >> BigInt(8 * (5 - i))) & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70; b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const sha = (s) => 'sha256:' + createHash('sha256').update(s).digest('hex');
const utf8 = (s) => Buffer.from(s, 'utf8');

class RunBuilder {
  constructor({ runId, conversationId, startUs, store, producer }) {
    Object.assign(this, { runId, conversationId, nowUs: startUs, store, producer });
    this.events = []; this.seq = 0; this.turn = 0; this.step = 0; this.effect = 0;
  }
  tick(ms) { this.nowUs += Math.round(ms * 1000); }
  c(text, mediaType = 'text/plain') { return this.store.putContent(this.conversationId, utf8(text), mediaType); }
  s(obj) { return this.store.putStructural(utf8(JSON.stringify(obj)), 'application/json'); }
  ev(kind, body, extra = {}) {
    const e = { runId: this.runId, seq: ++this.seq, atUs: this.nowUs, kind, schemaVersion: 1, mediation: 'mediated',
      producer: this.producer, scope: { turn: this.turn || undefined, step: extra.step, effect: extra.effect, childRunId: extra.childRunId },
      causes: extra.causes, body };
    this.events.push(e); return e;
  }
}

const usage = (inTot, cacheRead, cacheWrite, out, reasoning) => ({
  input: { total: { value: inTot, provenance: 'derived' }, uncached: { value: inTot - cacheRead - cacheWrite, provenance: 'reported' },
    cacheRead: { value: cacheRead, provenance: 'reported' }, cacheWrite: { value: cacheWrite, provenance: 'reported', ttl: '5m' } },
  output: { total: { value: out, provenance: 'reported' },
    reasoning: reasoning == null ? { value: 'unknown', provenance: 'unavailable' } : { value: reasoning, provenance: 'reported' },
    text: { value: 'unknown', provenance: 'unavailable' } },
  channel: 'provider', accumulation: 'final' });
const cost = (amount) => ({ currency: 'USD', estimated: { amount, priceRecord: sha('price:haiku-5-5'), components: { input: amount * 0.6, cacheRead: amount * 0.05, cacheWrite: amount * 0.05, output: amount * 0.3 } },
  effective: { amount, basis: 'estimated' } });

function modelStep(r, rng, { purpose = 'main', stop, rawStop, inTok, cacheRead, cacheWrite = 0, outTok, toolCalls = 0, failFirst = false, inStep = true, model = 'claude-haiku-5-5', prompt, answer, effect }) {
  let stepOpened;
  if (inStep) {
    r.step++;
    stepOpened = r.ev('ledger.step.opened', { directive: { kind: purpose === 'subcall' ? 'subcall' : 'model_step' } }, { step: r.step, effect });
    r.ev('budget.reservation.made', { dimension: 'usd', amount: 0.02, purpose }, { step: r.step, effect });
  }
  const callId = 'call-' + r.seq;
  const req = (attempt) => r.ev('model.call.requested', {
    callId, attempt, purpose,
    model: { provider: 'anthropic', id: model },
    endpoint: { class: 'provider', product: 'anthropic', dialect: 'anthropic-messages', host: 'api.anthropic.com', port: 443, t1Proposal: ['host', 'port'] },
    adapter: { id: 'ai-sdk/anthropic', version: '9.9.9', digest: sha('adapter') },
    request: { digest: sha('req' + r.seq), ref: r.c(JSON.stringify({ system: 'You are a coding agent.', messages: [{ role: 'user', content: prompt }] }), 'application/json'), injected: [] },
    estimate: { inputTokens: { value: inTok, method: 'heuristic', errorBound: 0.2 }, outputCap: 4096, cost: { upperBound: 0.03, priceRecord: sha('price:haiku-5-5') } },
    params: { maxTokens: 4096, temperature: 0, stream: true, t1Proposal: true },
    profile: { digest: sha('profile'), rules: [] },
  }, { step: inStep ? r.step : undefined, effect });
  const first = req(1);
  if (failFirst) {
    r.tick(300 + rng() * 200);
    r.ev('model.call.failed', { callId, attempt: 1, error: { class: 'overloaded', retryable: true, status: 529, providerType: 'overloaded_error', body: r.c('{"type":"error","error":{"type":"overloaded_error"}}', 'application/json') },
      usage: usage(0, 0, 0, 0, null), cost: { currency: 'USD', effective: { state: 'free', basis: 'declared' } } }, { step: r.step });
    r.ev('kernel.retry.scheduled', { attempt: 2, delayMs: 500, errorClass: 'overloaded' }, { step: r.step });
    r.tick(500);
    req(2);
  }
  r.tick(600 + rng() * 900);
  const c = cost(Number(((inTok - cacheRead) * 1e-6 + outTok * 5e-6).toFixed(6)));
  const completed = r.ev('model.call.completed', {
    callId, attempt: failFirst ? 2 : 1, stop, rawStop, responseModel: model + '-20261001', responseId: { surface: 'msg_' + randomBytes(6).toString('hex') },
    usage: usage(inTok, cacheRead, cacheWrite, outTok, purpose === 'main' ? Math.round(outTok * 0.3) : null), cost: c,
    response: r.c(JSON.stringify({ role: 'assistant', content: answer }), 'application/json'),
    reasoning: { count: purpose === 'main' ? 1 : 0, continuation: [] }, toolCalls,
    timing: { firstChunkMs: Math.round(250 + rng() * 300), t1Proposal: true },
  }, { step: inStep ? r.step : undefined, effect });
  if (inStep) {
    r.ev('budget.usage.consumed', { dimension: 'usd', amount: c.effective.amount, purpose, provenance: 'estimated' }, { step: r.step, effect });
    r.tick(2);
    r.ev('ledger.step.closed', { stop, proposals: toolCalls, valid: toolCalls, truncated: false }, { step: r.step, effect });
  }
  return { first, completed, stepOpened };
}

function toolCall(r, rng, { toolId, surfaceName, otelType = 'function', args, outcome = 'ok', exitCode, output, verdict = 'permit', ask = false, mcp, inner, directive = 'dispatch' }) {
  const eff = ++r.effect;
  r.tick(5);
  const intended = r.ev('effects.effect.intended', { toolId, toolVersion: '1', surfaceName, providerCallId: { surface: 'toolu_' + randomBytes(5).toString('hex') },
    argsRef: r.c(JSON.stringify(args), 'application/json'), repairs: [], effectClass: exitCode != null ? 'exec' : (verdict === 'deny' ? 'write' : 'read'),
    otelType, concurrency: 'serial', timeoutMs: 120000, directive: { kind: directive }, ...(mcp ? { mcp } : {}) }, { effect: eff });
  if (ask) {
    r.ev('authority.approval.requested', { effect: eff, options: ['allow_once', 'deny'], deadlineMs: 600000, preview: r.c('write src/math.js', 'text/plain') }, { effect: eff });
    r.tick(2500 + rng() * 1500);
    r.ev('authority.approval.resolved', { effect: eff, decision: 'allow_once', by: 'principal' }, { effect: eff });
  }
  r.ev('authority.decision.recorded', { effect: eff, verdict, basis: ask ? 'approval' : 'preset' }, { effect: eff });
  if (verdict === 'deny') {
    r.tick(1);
    return { intended, settled: r.ev('effects.effect.settled', { effect: eff, outcome: 'denied' }, { effect: eff }) };
  }
  r.ev('effects.effect.dispatched', { effect: eff, attempt: 1 }, { effect: eff });
  if (inner) inner(eff);
  r.tick(50 + rng() * 350);
  if (exitCode != null) {
    r.ev('sandbox.exec.completed', { effect: eff, exitCode, signal: null, durationMs: 120, commandRef: r.c(args.command), outputRef: r.c(output), backend: 'macos-seatbelt' }, { effect: eff });
  }
  const settled = r.ev('effects.effect.settled', { effect: eff, outcome, resultRef: r.c(output, 'text/plain') }, { effect: eff });
  return { intended, settled };
}

export function makeConversation({ startMs, rng, store, secretToken }) {
  const conversationId = uuidv7(startMs);
  const runs = [];
  const parent = new RunBuilder({ runId: uuidv7(startMs), conversationId, startUs: startMs * 1000, store,
    producer: { part: 'kernel', instance: 'kernel#1', version: '0.0.0-spike' } });
  const plan = parent.s({ apiVersion: 'heniochos/v1alpha1', kind: 'AgentDefinition', metadata: { name: 'reference-coding', version: '1.0.0', description: 'Reference coding agent (spike fixture)' },
    spec: { participant: 'native', model: { provider: 'anthropic', id: 'claude-haiku-5-5' } } });
  const toolDefs = parent.s([{ type: 'function', name: 'bash', description: 'Run a shell command in the sandbox' }, { type: 'function', name: 'edit', description: 'Edit a file' },
    { type: 'function', name: 'docs__search', description: 'Search project docs (MCP)' }]);
  parent.ev('ledger.run.created', { conversationId, principal: 'unknown', participantClass: 'native', specVersion: 'heniochos/ledger@1',
    effectiveEnvelope: { usd: 0.5, tokens: 400000, steps: 50 }, correlate: {} });
  parent.ev('compose.plan.bound', { planDigest: sha('plan' + parent.runId), definitionDigest: plan.d, identified: true, plan, toolDefinitions: toolDefs,
    bindings: { priceTable: sha('prices'), capabilities: sha('caps') } });
  parent.ev('kernel.strategy.bound', { id: 'tool-loop', version: '1', family: 'react', knobsHash: sha('knobs') });
  parent.ev('tools.mcp.connected', { server: 'docs', era: 'modern', revision: '2026-07-28', serverInfo: { name: 'docs-mcp', version: '0.1.0' }, transport: 'stdio', sessionId: { surface: 'mcp-sess-1' } });
  parent.ev('ledger.run.started', {});
  parent.turn = 1;
  parent.ev('ledger.turn.opened', { trigger: 'input' });
  parent.ev('ledger.input.received', { operationId: 'op-1', whenBusy: 'queue', input: parent.c('Fix the failing test in math.js. Token ' + secretToken) });
  // step 1: tool_use -> bash npm test (exit 1)
  modelStep(parent, rng, { stop: 'tool_use', rawStop: 'tool_use', inTok: 5200, cacheRead: 4096, cacheWrite: 1024, outTok: 180, toolCalls: 1, prompt: 'Fix the failing test', answer: 'I will run the tests.' });
  toolCall(parent, rng, { toolId: 'heniochos.coding/bash', surfaceName: 'bash', args: { command: 'npm test' }, exitCode: 1, output: 'FAIL math.test.js: expected 4, got 5' });
  // step 2: tool_use -> MCP docs search, denied rm, approved edit
  modelStep(parent, rng, { stop: 'tool_use', rawStop: 'tool_use', inTok: 6100, cacheRead: 5120, outTok: 260, toolCalls: 3, prompt: '...', answer: 'Searching docs, then editing.' });
  toolCall(parent, rng, { toolId: 'mcp:docs/search', surfaceName: 'docs__search', otelType: 'extension', args: { query: 'add function contract' }, output: 'add(a,b) returns a+b',
    mcp: { server: 'docs', revision: '2026-07-28', method: 'tools/call', sessionId: { surface: 'mcp-sess-1' } } });
  toolCall(parent, rng, { toolId: 'heniochos.coding/bash', surfaceName: 'bash', args: { command: 'rm -rf node_modules' }, verdict: 'deny', output: '' });
  toolCall(parent, rng, { toolId: 'heniochos.coding/edit', surfaceName: 'edit', args: { path: 'src/math.js', old: 'a+b+1', new: 'a+b' }, ask: true, output: 'edited 1 hunk' });
  // compaction: summariser call outside a step, then the compaction record (K2 §4.9)
  const summ = modelStep(parent, rng, { purpose: 'compaction', stop: 'end_turn', rawStop: 'end_turn', inTok: 9000, cacheRead: 0, outTok: 400, inStep: false, prompt: 'Summarise', answer: 'Summary: tests failed; fixed add.' });
  parent.tick(3);
  parent.ev('context.compaction.recorded', { directive: { kind: 'compact', reason: 'threshold', implicit: true }, outcome: 'applied', epoch: 1,
    applied: [{ strategy: 'summarize#1', op: 'summarize', items: 6 }], replacement: [{ kind: 'summary', role: 'user', ref: parent.c('Summary: tests failed; fixed add.') }],
    summary: { call: { runId: parent.runId, seq: summ.completed.seq } }, tokens: { before: { value: 9000, provenance: 'derived' }, after: { value: 1800, provenance: 'derived' }, target: 2000, window: 200000, windowProvenance: 'capability' } });
  // code mode: an exec_code effect whose script issues a model subcall (K1 RLM-style subcall nests under the tool)
  modelStep(parent, rng, { stop: 'tool_use', rawStop: 'tool_use', inTok: 2000, cacheRead: 1500, outTok: 150, toolCalls: 2, prompt: '...', answer: 'Running a script and delegating tests.' });
  toolCall(parent, rng, { toolId: 'heniochos.code/run', surfaceName: 'run_code', args: { code: 'const s = await llm("classify diff"); return s;' }, output: 'diff is a bug fix', directive: 'exec_code',
    inner: (eff) => { modelStep(parent, rng, { purpose: 'subcall', stop: 'end_turn', rawStop: 'end_turn', inTok: 700, cacheRead: 0, outTok: 30, prompt: 'classify diff', answer: 'bug fix', effect: eff }); } });
  // subagent: a task tool spawns a child run (W1 shape: own run, parent link, same conversation scope)
  let child;
  toolCall(parent, rng, { toolId: 'heniochos.agents/task', surfaceName: 'task', args: { agent: 'test-runner', prompt: 'Run the tests' }, output: 'All tests pass.', directive: 'spawn',
    inner: (eff) => {
      parent.tick(5);
      child = new RunBuilder({ runId: uuidv7(Math.floor(parent.nowUs / 1000)), conversationId, startUs: parent.nowUs + 1000, store,
        producer: { part: 'kernel', instance: 'kernel#2', version: '0.0.0-spike' } });
      const spawned = parent.ev('subagents.child.spawned', { childRunId: child.runId, directive: { kind: 'spawn' }, carve: { usd: 0.1 } }, { childRunId: child.runId, effect: eff });
      child.ev('ledger.run.created', { conversationId, principal: 'unknown', participantClass: 'native', specVersion: 'heniochos/ledger@1', parent: { runId: parent.runId },
        effectiveEnvelope: { usd: 0.1 }, correlate: {} }, { causes: [{ runId: parent.runId, seq: spawned.seq }] });
      child.ev('compose.plan.bound', { planDigest: sha('childplan'), definitionDigest: sha('childdef'), identified: true,
        plan: child.s({ apiVersion: 'heniochos/v1alpha1', kind: 'AgentDefinition', metadata: { name: 'test-runner', version: '1.0.0', description: 'Runs tests (spike fixture)' } }), bindings: {} });
      child.ev('ledger.run.started', {});
      child.turn = 1; child.ev('ledger.turn.opened', { trigger: 'parent' });
      modelStep(child, rng, { stop: 'tool_use', rawStop: 'tool_use', inTok: 1500, cacheRead: 0, outTok: 90, toolCalls: 1, prompt: 'Run tests', answer: 'Running.' });
      toolCall(child, rng, { toolId: 'heniochos.coding/bash', surfaceName: 'bash', args: { command: 'npm test' }, exitCode: 0, output: 'PASS 12 tests' });
      modelStep(child, rng, { stop: 'end_turn', rawStop: 'end_turn', inTok: 1700, cacheRead: 1400, outTok: 40, prompt: '...', answer: 'All tests pass.' });
      child.ev('ledger.turn.closed', { outcome: 'run_ended' });
      child.tick(1);
      child.ev('ledger.run.completed', { outcome: { kind: 'completed', reason: 'answered', cause: 'subject', verification: { status: 'not-run', required: false } } });
      parent.nowUs = child.nowUs + 1000;
      parent.ev('subagents.child.joined', { childRunId: child.runId, outcome: 'completed' }, { childRunId: child.runId, effect: eff });
    } });
  // step 3: end_turn after an overloaded retry
  modelStep(parent, rng, { stop: 'end_turn', rawStop: 'end_turn', inTok: 2300, cacheRead: 1800, outTok: 120, failFirst: true, prompt: '...', answer: 'Fixed: add() no longer adds 1; tests pass.' });
  parent.ev('ledger.turn.closed', { outcome: 'run_ended' });
  parent.tick(1);
  const terminal = parent.ev('ledger.run.completed', { outcome: { kind: 'completed', reason: 'answered', cause: 'subject', verification: { status: 'passed', required: true } } });
  runs.push(parent, child);
  // scorer run (hand-rolled header) recording a score against the coding run (E1 REQ-EVAL-101/107)
  const scorer = new RunBuilder({ runId: uuidv7(Math.floor(parent.nowUs / 1000) + 5), conversationId, startUs: parent.nowUs + 5000, store,
    producer: { part: 'evals', instance: 'evals#1', version: '0.0.0-spike' } });
  scorer.ev('ledger.run.created', { conversationId, principal: 'unknown', participantClass: 'native', specVersion: 'heniochos/ledger@1', effectiveEnvelope: 'absent', correlate: {} },
    { causes: [{ runId: parent.runId, seq: terminal.seq }] });
  scorer.ev('ledger.run.started', {});
  scorer.tick(40);
  scorer.ev('evals.score.recorded', { scorer: { id: 'tests-pass', version: '1' }, name: 'tests_pass', scale: { kind: 'binary' }, value: { kind: 'assertion', value: true }, label: 'pass',
    outcome: 'scored', reason: scorer.c('npm test exited 0 after the fix'), target: { runId: parent.runId, seq: terminal.seq } });
  scorer.ev('ledger.run.completed', { outcome: { kind: 'completed', reason: 'answered', cause: 'subject', verification: { status: 'not-run', required: false } } });
  runs.push(scorer);
  return { conversationId, runs: runs.map((b) => ({ runId: b.runId, conversationId, events: b.events })), rootRunId: parent.runId };
}
