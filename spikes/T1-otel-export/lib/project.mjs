// THROWAWAY spike code for unit T1. Not product code; nothing outside spikes/T1-otel-export may import it.
// P-span projection: ledger events (R2 logical envelope) -> OTel GenAI span records at the pinned
// semconv revision (open-telemetry/semantic-conventions-genai@547934afa90a), plus a loss report.
// Pure over (events, structural reads, content reads); deterministic trace and span ids.
import { createHash } from 'node:crypto';

export const SEMCONV_SCHEMA_URL = 'https://opentelemetry.io/schemas/gen-ai-dev/1.42.0-dev';
export const MAPPING_VERSION = 'heniochos/otel-genai@1';
const h = (s, n) => createHash('sha256').update(s).digest('hex').slice(0, n);
export const traceIdOf = (rootRunId) => h('heniochos.trace\0' + rootRunId, 32);
export const spanIdOf = (runId, seq, role = '') => h(`heniochos.span\0${runId}#${seq}${role ? '\0' + role : ''}`, 16);

const FINISH = { end_turn: 'stop', stop_sequence: 'stop', tool_use: 'tool_call', max_tokens: 'length', context_window_exceeded: 'length',
  content_filter: 'content_filter', refusal: 'content_filter', compaction: 'compaction', error: 'error' };
const OP_BY_DIALECT = { 'anthropic-messages': 'chat', 'openai-responses': 'chat', 'openai-chat': 'chat', 'gemini-generate': 'generate_content' };
const count = (c) => (c && typeof c.value === 'number' ? c.value : undefined); // 'unknown' is omitted, never 0

// Semconv requirement lists for the span types this projection emits (spans.yaml at the pin).
export const REQUIREMENTS = {
  inference: { required: ['gen_ai.operation.name', 'gen_ai.provider.name'],
    conditional: ['gen_ai.request.model', 'error.type', 'server.port', 'gen_ai.conversation.id', 'gen_ai.request.stream'],
    recommended: ['server.address', 'gen_ai.request.max_tokens', 'gen_ai.request.temperature', 'gen_ai.request.top_p', 'gen_ai.request.stop_sequences',
      'gen_ai.response.id', 'gen_ai.response.model', 'gen_ai.response.finish_reasons', 'gen_ai.usage.input_tokens', 'gen_ai.usage.output_tokens',
      'gen_ai.response.time_to_first_chunk', 'gen_ai.usage.reasoning.output_tokens', 'gen_ai.usage.cache_read.input_tokens', 'gen_ai.usage.cache_write.input_tokens',
      'gen_ai.conversation.compacted', 'gen_ai.request.reasoning.level'],
    optIn: ['gen_ai.input.messages', 'gen_ai.output.messages', 'gen_ai.system_instructions', 'gen_ai.tool.definitions'] },
  invoke_agent: { required: ['gen_ai.operation.name'], conditional: ['gen_ai.agent.name', 'error.type', 'gen_ai.conversation.id', 'gen_ai.agent.description'],
    recommended: ['gen_ai.usage.input_tokens', 'gen_ai.usage.output_tokens', 'gen_ai.request.model', 'gen_ai.response.finish_reasons'],
    optIn: ['gen_ai.input.messages', 'gen_ai.output.messages', 'gen_ai.system_instructions', 'gen_ai.tool.definitions'] },
  execute_tool: { required: ['gen_ai.operation.name', 'gen_ai.tool.name'], conditional: ['gen_ai.tool.call.id', 'error.type', 'gen_ai.agent.name', 'gen_ai.conversation.id'],
    recommended: ['gen_ai.tool.type', 'gen_ai.tool.description'], optIn: ['gen_ai.tool.call.arguments', 'gen_ai.tool.call.result'] },
};

export function project({ runs, store, profile, scores = [] }) {
  const P = { content: 'none', structural: false, compatAliases: false, turnSpans: true, redactors: [], ...profile };
  const spans = []; const logs = []; const loss = { dropped: {}, redactions: 0, erased: 0, contentBytes: 0, eventDispositions: {} };
  const runIndex = new Map(runs.map((r) => [r.runId, r]));
  const rootOf = (runId) => { let r = runIndex.get(runId); for (let i = 0; i < 16 && r; i++) { const p = r.events[0]?.body?.parent?.runId; if (!p) return r.runId; r = runIndex.get(p) ?? { runId: p, events: [] }; } return runId; };
  const spawnParent = new Map(); // childRunId -> parent turn span id
  const rootSpanOf = new Map(); // runId -> root span record
  const disp = (kind, d) => { loss.eventDispositions[kind] ??= d; };
  const drop = (e, field, reason) => { const k = `${e.kind}.${field}`; loss.dropped[k] ??= { reason, n: 0 }; loss.dropped[k].n++; };
  const readJson = (ref) => { const r = store.read(ref); return r.state === 'ok' ? JSON.parse(r.bytes.toString('utf8')) : undefined; };
  const redact = (s) => { let out = s; for (const re of P.redactors) out = out.replace(re, () => { loss.redactions++; return '[redacted]'; }); return out; };
  const content = (attrs, key, ref, e, field, render) => {
    if (!ref) return;
    if (P.content === 'none') { drop(e, field, 'content-excluded-by-profile'); return; }
    if (P.content === 'refs') { attrs[`heniochos.content.${key}.ref`] = ref.d; return; }
    const r = store.read(ref);
    if (r.state !== 'ok') { loss.erased++; drop(e, field, `content-${r.state}`); return; }
    const text = redact(r.bytes.toString('utf8'));
    const v = render ? render(text) : text; loss.contentBytes += v.length; attrs[key] = v;
  };
  const us2hr = (us) => [Math.floor(us / 1e6), (us % 1e6) * 1000];

  for (const run of runs) {
    const ev = run.events; const created = ev[0]; const runId = run.runId;
    const traceId = traceIdOf(rootOf(runId));
    const parentRun = created.body.parent?.runId;
    const root = { traceId, spanId: spanIdOf(runId, 1), parentSpanId: parentRun ? spawnParent.get(runId) : undefined, name: 'invoke_agent', kind: created.body.participantClass === 'hosted' ? 'CLIENT' : 'INTERNAL',
      startUs: created.atUs, endUs: ev[ev.length - 1].atUs, status: { code: 0 }, attributes: { 'gen_ai.operation.name': 'invoke_agent', 'gen_ai.conversation.id': run.conversationId,
        'heniochos.run.id': runId, 'heniochos.run.participant_class': created.body.participantClass, 'heniochos.ledger.spec_version': created.body.specVersion,
        'heniochos.mapping.version': MAPPING_VERSION, 'heniochos.export.profile': P.content }, events: [], links: [], meta: { runId, seq: 1, type: 'invoke_agent' } };
    for (const c of created.causes ?? []) if (c.runId !== parentRun) root.links.push({ traceId: traceIdOf(rootOf(c.runId)), spanId: spanIdOf(c.runId, 1), attributes: { 'heniochos.link.kind': 'causes', 'heniochos.link.target': `${c.runId}#${c.seq}` } });
    if (['evals', 'experiments'].includes(ev[1]?.producer?.part ?? created.producer?.part)) { // measurement runs are not agents
      delete root.attributes['gen_ai.operation.name']; root.attributes['heniochos.operation.name'] = created.producer.part === 'evals' ? 'evaluate' : 'experiment'; root.name = root.attributes['heniochos.operation.name']; root.meta.type = 'measurement'; }
    disp('ledger.run.created', 'span (invoke_agent root)');
    rootSpanOf.set(runId, root); spans.push(root);
    let turnSpan = null; let compactionSpan = null; const open = new Map(); const tools = new Map(); let toolDefs = [];
    let lastFailed = null; let usageIn = 0, usageOut = 0, costUsd = 0, unpriced = false, compacted = false, epoch = 0, lastOutputRef;
    const agentName = () => root.attributes['gen_ai.agent.name'];
    const parentForScope = () => (compactionSpan ?? turnSpan ?? root).spanId;
    for (const e of ev) {
      const b = e.body;
      switch (e.kind) {
        case 'ledger.run.created': if (b.correlate) for (const [k, v] of Object.entries(b.correlate)) root.attributes[`heniochos.correlate.${k}`] = v; drop(e, 'effectiveEnvelope', 'no-destination (heniochos.* candidate)'); break;
        case 'compose.plan.bound': {
          disp(e.kind, 'attributes on root');
          root.attributes['heniochos.plan.digest'] = b.planDigest; root.attributes['heniochos.definition.digest'] = b.definitionDigest;
          const plan = readJson(b.plan);
          if (plan?.metadata?.name) { root.attributes['gen_ai.agent.name'] = plan.metadata.name; root.name = `invoke_agent ${plan.metadata.name}`; }
          if (plan?.metadata?.version) root.attributes['heniochos.agent.version'] = plan.metadata.version;
          if (P.structural && plan?.metadata?.description) root.attributes['gen_ai.agent.description'] = plan.metadata.description;
          if (b.toolDefinitions) { toolDefs = readJson(b.toolDefinitions) ?? []; if (P.structural) root.attributes['gen_ai.tool.definitions'] = JSON.stringify(toolDefs); }
          drop(e, 'bindings', 'no-destination (digests kept in ledger)'); break; }
        case 'kernel.strategy.bound': disp(e.kind, 'attributes on root'); root.attributes['heniochos.strategy.id'] = b.id; root.attributes['heniochos.strategy.version'] = b.version; root.attributes['heniochos.strategy.family'] = b.family; break;
        case 'tools.mcp.connected': disp(e.kind, 'span event on root'); root.events.push({ name: 'heniochos.mcp.connected', timeUs: e.atUs, attributes: { 'mcp.protocol.version': b.revision, 'heniochos.mcp.server': b.server, 'network.transport': b.transport === 'stdio' ? 'pipe' : 'tcp' } }); break;
        case 'ledger.run.started': disp(e.kind, 'folded (root start)'); break;
        case 'ledger.turn.opened':
          disp(e.kind, 'span (turn)');
          turnSpan = { traceId, spanId: spanIdOf(runId, e.seq), parentSpanId: root.spanId, name: `turn ${e.scope.turn}`, kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs, status: { code: 0 },
            attributes: { 'heniochos.turn.ordinal': e.scope.turn, 'heniochos.turn.trigger': b.trigger }, events: [], links: [], meta: { runId, seq: e.seq, type: 'turn' } };
          if (P.turnSpans) spans.push(turnSpan); else turnSpan = null; break;
        case 'ledger.input.received':
          disp(e.kind, 'span event on turn'); (turnSpan ?? root).events.push({ name: 'heniochos.input.received', timeUs: e.atUs, attributes: { 'heniochos.input.operation_id': b.operationId } });
          content(root.attributes, 'gen_ai.input.messages', b.input, e, 'input', (t) => JSON.stringify([{ role: 'user', parts: [{ type: 'text', content: t }] }])); break;
        case 'ledger.step.opened': disp(e.kind, 'opens inference span (id source)'); open.set(`step:${e.scope.step}`, e); break;
        case 'budget.reservation.made': case 'budget.usage.consumed': disp(e.kind, 'aggregated (heniochos.cost.usd on spans)'); break;
        case 'model.call.requested': {
          disp(e.kind, 'span (chat / generate_content)');
          const key = `call:${b.callId}`;
          if (open.has(key)) { open.get(key).span.events.push({ name: 'heniochos.model.attempt', timeUs: e.atUs, attributes: { 'heniochos.model.attempt': b.attempt } }); break; }
          const stepEv = e.scope.step ? open.get(`step:${e.scope.step}`) : undefined;
          let parentId = e.scope.effect && tools.get(e.scope.effect) ? tools.get(e.scope.effect).spanId : parentForScope();
          if (b.purpose === 'compaction' && !compactionSpan) {
            compactionSpan = { traceId, spanId: spanIdOf(runId, e.seq, 'compaction'), parentSpanId: (turnSpan ?? root).spanId, name: 'compaction', kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs, status: { code: 0 },
              attributes: { 'heniochos.operation.name': 'compaction' }, events: [], links: [], meta: { runId, seq: e.seq, type: 'compaction' } };
            spans.push(compactionSpan); parentId = compactionSpan.spanId;
          } else if (b.purpose === 'plan') {
            const planSpan = { traceId, spanId: spanIdOf(runId, e.seq, 'plan'), parentSpanId: parentId, name: agentName() ? `plan ${agentName()}` : 'plan', kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs,
              status: { code: 0 }, attributes: { 'gen_ai.operation.name': 'plan', ...(agentName() ? { 'gen_ai.agent.name': agentName() } : {}) }, events: [], links: [], meta: { runId, seq: e.seq, type: 'plan' } };
            spans.push(planSpan); parentId = planSpan.spanId;
          }
          const op = OP_BY_DIALECT[b.endpoint?.dialect] ?? 'chat';
          const span = { traceId, spanId: spanIdOf(runId, stepEv?.seq ?? e.seq), parentSpanId: parentId, name: `${op} ${b.model.id}`, kind: 'CLIENT', startUs: e.atUs, endUs: e.atUs, status: { code: 0 },
            attributes: { 'gen_ai.operation.name': op, 'gen_ai.provider.name': b.model.provider, 'gen_ai.request.model': b.model.id, 'gen_ai.conversation.id': run.conversationId,
              'heniochos.model.purpose': b.purpose, 'heniochos.request.digest': b.request.digest, 'heniochos.adapter.id': b.adapter?.id },
            events: [], links: [], meta: { runId, seq: stepEv?.seq ?? e.seq, type: 'inference' } };
          if (b.endpoint?.host) { span.attributes['server.address'] = b.endpoint.host; if (b.endpoint.port) span.attributes['server.port'] = b.endpoint.port; } else drop(e, 'endpoint.host', 'missing-source');
          if (b.params) { if (b.params.maxTokens != null) span.attributes['gen_ai.request.max_tokens'] = b.params.maxTokens; if (b.params.temperature != null) span.attributes['gen_ai.request.temperature'] = b.params.temperature; if (b.params.stream) span.attributes['gen_ai.request.stream'] = true; }
          else if (b.estimate?.outputCap) span.attributes['gen_ai.request.max_tokens'] = b.estimate.outputCap;
          if (compacted) span.attributes['gen_ai.conversation.compacted'] = true;
          if (P.content === 'inline') {
            const req = readJson(b.request.ref);
            if (req) { const sys = redact(req.system ?? ''); const msgs = req.messages.map((m) => ({ role: m.role, parts: [{ type: 'text', content: redact(String(m.content)) }] }));
              if (sys) span.attributes['gen_ai.system_instructions'] = JSON.stringify([{ type: 'text', content: sys }]);
              span.attributes['gen_ai.input.messages'] = JSON.stringify(msgs); loss.contentBytes += span.attributes['gen_ai.input.messages'].length; }
            else { loss.erased++; drop(e, 'request.ref', 'content-erased'); }
          } else content(span.attributes, 'gen_ai.input.messages', b.request.ref, e, 'request.ref');
          if (P.structural && toolDefs.length) span.attributes['gen_ai.tool.definitions'] = JSON.stringify(toolDefs);
          drop(e, 'estimate', 'no-destination (budget, heniochos.* candidate)'); drop(e, 'profile', 'no-destination (digest kept in ledger)');
          open.set(key, { span, firstAt: e.atUs }); spans.push(span); break; }
        case 'model.call.failed': {
          disp(e.kind, 'span event on inference span (+ status if final)');
          const o = open.get(`call:${b.callId}`);
          o.span.events.push({ name: 'heniochos.model.attempt_failed', timeUs: e.atUs, attributes: { 'heniochos.model.attempt': b.attempt, 'error.type': b.error.class, 'http.response.status_code': b.error.status } });
          o.lastError = b.error; o.span.endUs = e.atUs; lastFailed = o; drop(e, 'error.body', P.content === 'none' ? 'content-excluded-by-profile' : 'content (error body)'); break; }
        case 'kernel.retry.scheduled': disp(e.kind, 'span event on inference span');
          if (lastFailed) lastFailed.span.events.push({ name: 'heniochos.retry.scheduled', timeUs: e.atUs, attributes: { 'heniochos.retry.attempt': b.attempt, 'heniochos.retry.delay_ms': b.delayMs, 'error.type': b.errorClass } });
          break;
        case 'model.call.completed': {
          disp(e.kind, 'closes inference span');
          const o = open.get(`call:${b.callId}`); const s = o.span; const a = s.attributes;
          s.endUs = e.atUs; o.lastError = undefined;
          a['gen_ai.response.model'] = b.responseModel; if (b.responseId?.surface) a['gen_ai.response.id'] = b.responseId.surface;
          a['gen_ai.response.finish_reasons'] = [FINISH[b.stop] ?? b.stop]; a['heniochos.model.stop'] = b.stop; a['heniochos.model.raw_stop'] = b.rawStop;
          const u = b.usage; const set = (k, c) => { const v = count(c); if (v !== undefined) a[k] = v; else drop(e, `usage.${k}`, 'unknown (omitted, never 0)'); };
          set('gen_ai.usage.input_tokens', u.input.total); set('gen_ai.usage.output_tokens', u.output.total);
          if (count(u.input.cacheRead)) a['gen_ai.usage.cache_read.input_tokens'] = count(u.input.cacheRead);
          if (count(u.input.cacheWrite)) { a['gen_ai.usage.cache_write.input_tokens'] = count(u.input.cacheWrite); if (P.compatAliases) a['gen_ai.usage.cache_creation.input_tokens'] = count(u.input.cacheWrite); }
          if (count(u.output.reasoning)) a['gen_ai.usage.reasoning.output_tokens'] = count(u.output.reasoning);
          a['heniochos.usage.input_tokens.provenance'] = u.input.total.provenance; a['heniochos.usage.channel'] = u.channel;
          if (u.input.total.provenance !== 'reported') a['heniochos.usage.derived'] = true;
          if (b.cost?.effective?.amount != null) { a['heniochos.cost.usd'] = b.cost.effective.amount; a['heniochos.cost.basis'] = b.cost.effective.basis; costUsd += b.cost.effective.amount; }
          else { a['heniochos.cost.state'] = b.cost?.effective?.state ?? 'unpriced'; unpriced = true; }
          if (b.timing?.firstChunkMs != null && s.attributes['gen_ai.request.stream']) a['gen_ai.response.time_to_first_chunk'] = b.timing.firstChunkMs / 1000;
          else drop(e, 'timing', 'missing-source');
          if (b.purpose !== 'judge') { usageIn += count(u.input.total) ?? 0; usageOut += count(u.output.total) ?? 0; }
          if (P.content === 'inline') content(a, 'gen_ai.output.messages', b.response, e, 'response', (t) => { const m = JSON.parse(t); return JSON.stringify([{ role: 'assistant', parts: [{ type: 'text', content: m.content }] }]); });
          else content(a, 'gen_ai.output.messages', b.response, e, 'response');
          lastOutputRef = b.response; if (a['heniochos.model.purpose'] === 'main') root.attributes['gen_ai.response.finish_reasons'] = a['gen_ai.response.finish_reasons']; drop(e, 'reasoning', 'no-destination (count only; continuation is content)');
          open.delete(`call:${b.callId}`); break; }
        case 'ledger.step.closed': disp(e.kind, 'folded (inference span end)'); open.delete(`step:${e.scope.step}`); break;
        case 'context.compaction.recorded': {
          disp(e.kind, 'span (heniochos compaction) + gen_ai.conversation.compacted on later inference spans');
          if (!compactionSpan) { compactionSpan = { traceId, spanId: spanIdOf(runId, e.seq, 'compaction'), parentSpanId: (turnSpan ?? root).spanId, name: 'compaction', kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs, status: { code: 0 }, attributes: { 'heniochos.operation.name': 'compaction' }, events: [], links: [], meta: { runId, seq: e.seq, type: 'compaction' } }; spans.push(compactionSpan); }
          const a = compactionSpan.attributes; compactionSpan.endUs = e.atUs; compactionSpan.name = `compaction ${b.applied?.[0]?.strategy ?? ''}`.trim();
          a['heniochos.compaction.outcome'] = b.outcome; a['heniochos.compaction.epoch'] = b.epoch; a['heniochos.compaction.strategy'] = b.applied?.[0]?.strategy; a['heniochos.compaction.op'] = b.applied?.[0]?.op;
          if (count(b.tokens?.before) != null) a['heniochos.compaction.tokens_before'] = count(b.tokens.before); if (count(b.tokens?.after) != null) a['heniochos.compaction.tokens_after'] = count(b.tokens.after);
          if (b.outcome === 'applied') { compacted = true; epoch = b.epoch; }
          drop(e, 'replacement', P.content === 'none' ? 'content-excluded-by-profile' : 'content (summary)'); compactionSpan = null; break; }
        case 'effects.effect.intended': {
          disp(e.kind, 'span (execute_tool)');
          const span = { traceId, spanId: spanIdOf(runId, e.seq), parentSpanId: (turnSpan ?? root).spanId, name: `execute_tool ${b.surfaceName}`, kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs, status: { code: 0 },
            attributes: { 'gen_ai.operation.name': 'execute_tool', 'gen_ai.tool.name': b.surfaceName, 'gen_ai.tool.type': b.otelType, 'gen_ai.conversation.id': run.conversationId,
              'heniochos.tool.id': b.toolId, 'heniochos.effect.ordinal': e.scope.effect, 'heniochos.effect.class': b.effectClass },
            events: [], links: [], meta: { runId, seq: e.seq, type: 'execute_tool' } };
          if (agentName()) span.attributes['gen_ai.agent.name'] = agentName();
          if (b.providerCallId?.surface) span.attributes['gen_ai.tool.call.id'] = b.providerCallId.surface;
          const def = toolDefs.find((d) => d.name === b.surfaceName); if (P.structural && def?.description) span.attributes['gen_ai.tool.description'] = def.description;
          if (b.mcp) { span.attributes['mcp.method.name'] = b.mcp.method; span.attributes['mcp.protocol.version'] = b.mcp.revision; if (b.mcp.sessionId?.surface) span.attributes['mcp.session.id'] = b.mcp.sessionId.surface; }
          content(span.attributes, 'gen_ai.tool.call.arguments', b.argsRef, e, 'argsRef');
          tools.set(e.scope.effect, span); spans.push(span); break; }
        case 'authority.approval.requested': {
          disp(e.kind, 'span (heniochos approval wait, child of execute_tool)');
          const t = tools.get(e.scope.effect);
          const ap = { traceId, spanId: spanIdOf(runId, e.seq), parentSpanId: t.spanId, name: 'approval', kind: 'INTERNAL', startUs: e.atUs, endUs: e.atUs, status: { code: 0 },
            attributes: { 'heniochos.operation.name': 'approval', 'heniochos.approval.deadline_ms': b.deadlineMs }, events: [], links: [], meta: { runId, seq: e.seq, type: 'approval' } };
          t.approval = ap; spans.push(ap); drop(e, 'preview', P.content === 'none' ? 'content-excluded-by-profile' : 'content (preview)'); break; }
        case 'authority.approval.resolved': disp(e.kind, 'closes approval span'); { const ap = tools.get(e.scope.effect)?.approval; if (ap) { ap.endUs = e.atUs; ap.attributes['heniochos.approval.decision'] = b.decision; ap.attributes['heniochos.approval.by'] = b.by; } } break;
        case 'authority.decision.recorded': disp(e.kind, 'span event on execute_tool'); { const t = tools.get(e.scope.effect); t.events.push({ name: 'heniochos.authority.decision', timeUs: e.atUs, attributes: { 'heniochos.authority.verdict': b.verdict, 'heniochos.authority.basis': b.basis } }); t.attributes['heniochos.authority.verdict'] = b.verdict; } break;
        case 'effects.effect.dispatched': disp(e.kind, 'span event on execute_tool'); tools.get(e.scope.effect).events.push({ name: 'heniochos.effect.dispatched', timeUs: e.atUs, attributes: { 'heniochos.effect.attempt': b.attempt } }); break;
        case 'sandbox.exec.completed': { disp(e.kind, 'attributes on execute_tool (command refinement)'); const t = tools.get(e.scope.effect); t.attributes['process.exit.code'] = b.exitCode; t.attributes['heniochos.sandbox.backend'] = b.backend;
          drop(e, 'commandRef', P.content === 'none' ? 'content-excluded-by-profile' : 'content (command line)'); drop(e, 'outputRef', P.content === 'none' ? 'content-excluded-by-profile' : 'content (output)'); break; }
        case 'effects.effect.settled': {
          disp(e.kind, 'closes execute_tool span');
          const t = tools.get(e.scope.effect); t.endUs = e.atUs; t.attributes['heniochos.effect.outcome'] = b.outcome;
          if (b.outcome !== 'ok') { t.status = { code: 2, message: b.outcome }; t.attributes['error.type'] = b.outcome; }
          else content(t.attributes, 'gen_ai.tool.call.result', b.resultRef, e, 'resultRef');
          break; }
        case 'subagents.child.spawned': disp(e.kind, 'parent of child invoke_agent span'); spawnParent.set(b.childRunId, (e.scope.effect && tools.get(e.scope.effect) ? tools.get(e.scope.effect) : (turnSpan ?? root)).spanId); drop(e, 'carve', 'no-destination (heniochos.* candidate)'); break;
        case 'subagents.child.joined': disp(e.kind, 'span event on turn'); (turnSpan ?? root).events.push({ name: 'heniochos.child.joined', timeUs: e.atUs, attributes: { 'heniochos.child.run_id': b.childRunId, 'heniochos.child.outcome': b.outcome } }); break;
        case 'ledger.turn.closed': disp(e.kind, 'closes turn span'); if (turnSpan) { turnSpan.endUs = e.atUs; turnSpan.attributes['heniochos.turn.outcome'] = b.outcome; } break;
        case 'evals.score.recorded': {
          disp(e.kind, 'gen_ai.evaluation.result (log record + span event on target root when in batch)');
          const v = b.value.kind === 'assertion' ? (b.value.value ? 1 : 0) : b.value.kind === 'number' ? b.value.value : undefined;
          const attrs = { 'gen_ai.evaluation.name': b.name, ...(v !== undefined ? { 'gen_ai.evaluation.score.value': v } : {}), ...(b.label ? { 'gen_ai.evaluation.score.label': b.label } : {}),
            'heniochos.evaluation.scorer.id': b.scorer.id, 'heniochos.evaluation.scorer.version': b.scorer.version, 'heniochos.evaluation.outcome': b.outcome };
          content(attrs, 'gen_ai.evaluation.explanation', b.reason, e, 'reason');
          const targetTrace = traceIdOf(rootOf(b.target.runId)); const targetSpan = spanIdOf(b.target.runId, 1);
          logs.push({ eventName: 'gen_ai.evaluation.result', timeUs: e.atUs, traceId: targetTrace, spanId: targetSpan, attributes: attrs });
          scores.push({ targetRunId: b.target.runId, event: { name: 'gen_ai.evaluation.result', timeUs: e.atUs, attributes: attrs } });
          break; }
        default:
          if (e.kind.startsWith('ledger.run.') && e === ev[ev.length - 1]) {
            disp(e.kind, 'closes root span (status, outcome)');
            const o = b.outcome; root.endUs = e.atUs;
            root.attributes['heniochos.run.outcome.kind'] = o.kind; if (o.reason) root.attributes['heniochos.run.outcome.reason'] = o.reason; root.attributes['heniochos.run.outcome.cause'] = o.cause;
            if (o.verification) root.attributes['heniochos.run.verification'] = o.verification.status;
            if (o.kind === 'failed' || o.kind === 'refused' || o.kind === 'budget_exhausted') { root.status = { code: 2, message: o.reason ?? o.kind }; root.attributes['error.type'] = o.reason ?? o.kind; }
          } else { disp(e.kind, 'dropped (no mapping)'); drop(e, '*', 'unmapped-kind'); }
      }
    }
    if (usageIn) root.attributes['gen_ai.usage.input_tokens'] = usageIn; if (usageOut) root.attributes['gen_ai.usage.output_tokens'] = usageOut;
    if (costUsd) root.attributes['heniochos.cost.usd'] = Number(costUsd.toFixed(6)); if (unpriced) root.attributes['heniochos.cost.state'] = 'partially_unpriced';
    if (P.content === 'inline' && lastOutputRef) content(root.attributes, 'gen_ai.output.messages', lastOutputRef, { kind: 'ledger.run.*' }, 'final-output', (t) => { const m = JSON.parse(t); return JSON.stringify([{ role: 'assistant', parts: [{ type: 'text', content: m.content }] }]); });
  }
  // scores that target runs in this batch ride as span events on the target root (settle-window rule)
  for (const s of scores) { const r = rootSpanOf.get(s.targetRunId); if (r) r.events.push(s.event); }
  for (const s of spans) for (const ev2 of s.events) if (ev2.timeUs > s.endUs) s.endUs = ev2.timeUs;
  return { spans, logs, loss };
}

export function requirementCheck(spans) {
  const out = {};
  for (const s of spans) {
    const t = s.meta.type; const req = REQUIREMENTS[t]; if (!req) continue;
    out[t] ??= { n: 0, missing: {} }; out[t].n++;
    for (const [lvl, keys] of Object.entries(req)) for (const k of keys) if (!(k in s.attributes)) { const key = `${lvl}:${k}`; out[t].missing[key] = (out[t].missing[key] ?? 0) + 1; }
  }
  return out;
}
