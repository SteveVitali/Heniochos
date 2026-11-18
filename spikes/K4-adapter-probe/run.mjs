// THROWAWAY K4 spike: compare model-adapter candidates on three providers.
// Arms: aisdk (AI SDK provider layer, LanguageModelV4.doStream, no `ai` core), aisdk-compat
// (@ai-sdk/openai-compatible, OpenRouter leg only), pi (@earendil-works/pi-ai), raw (own thin fetch + SSE).
// Secrets come only from process.env; nothing here prints or writes a key value.
// Usage: node --env-file=.env spikes/K4-adapter-probe/run.mjs --leg anthropic|openai|openrouter
//          [--arms aisdk,pi,raw] [--cells text,tool,cache,length,abort,err404,err401] [--reps 3] [--cap-usd 0.5]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { builtinModels } from '@earendil-works/pi-ai/providers/all';
import { Type } from '@earendil-works/pi-ai';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const LEG = args.leg;
const REPS = Number(args.reps ?? 3);
const CAP = Number(args['cap-usd'] ?? 0.5);
const WALL_MS = Number(args['wall-ms'] ?? 15 * 60 * 1000);
const RUN_ID = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15);
const OUT = join(HERE, 'out', `${LEG}-${RUN_ID}`);
mkdirSync(OUT, { recursive: true });
const PREFIX = readFileSync(join(HERE, 'inputs', 'cache-prefix.txt'), 'utf8');

// ---- provider legs: model ids, list prices (USD per MTok) from the sheet's pre-flight ----
const LEGS = {
  anthropic: { model: 'claude-haiku-5-5', keyVar: 'ANTHROPIC_API_KEY', price: { in: 0.10, cw: 0.125, cr: 0.01, out: 0.50 }, worstIn: 0.125, worstOut: 0.50 },
  openai: { model: 'gpt-5-nano', keyVar: 'OPENAI_API_KEY', price: { in: 0.05, cw: 0.05, cr: 0.005, out: 0.40 }, worstIn: 0.05, worstOut: 0.40 },
  openrouter: { model: 'deepseek/deepseek-v4-flash', keyVar: 'OPENROUTER_API_KEY', route: args.route ? JSON.parse(args.route) : { order: ['deepinfra'], allow_fallbacks: false },
    price: { in: 0.09, cw: 0.09, cr: 0.018, out: 0.18 }, worstIn: 0.70, worstOut: 1.32 },
};
const L = LEGS[LEG];
if (!L) throw new Error('unknown --leg');
const KEY = process.env[L.keyVar];
if (!KEY) throw new Error(`missing env ${L.keyVar}`);
const defaultArms = LEG === 'openrouter' ? 'aisdk,aisdk-compat,pi,raw' : 'aisdk,pi,raw';
const ARMS = (args.arms ?? defaultArms).split(',');
const CELLS = (args.cells ?? 'text,tool,reason,cache,length,abort,err404,err401').split(',');
const BAD_KEY = 'k4-probe-invalid-key-000';

// ---- cost meter (aborts the leg at CAP) ----
let spent = 0; let calls = 0; const MAX_CALLS = Number(args['max-calls'] ?? 120);
const t0 = Date.now();
function charge(rec, maxIn, maxOut) {
  const u = rec.meterUsage;
  let c;
  if (u && Number.isFinite(u.input)) c = ((u.noCache ?? u.input) * L.price.in + (u.cacheRead ?? 0) * L.price.cr + (u.cacheWrite ?? 0) * L.price.cw + (u.output ?? 0) * L.price.out) / 1e6;
  else c = rec.httpStatus && rec.httpStatus >= 400 ? 0 : (maxIn * L.worstIn + maxOut * L.worstOut) / 1e6; // unknown usage: charge the bound
  rec.meterUsd = c; rec.meterBasis = u && Number.isFinite(u.input) ? 'usage x list price' : (c === 0 ? 'http error, nothing billed' : 'unknown usage: charged at bound');
  spent += c;
}
function guard() {
  if (spent >= CAP) throw new Error(`cost meter reached cap ${CAP}`);
  if (calls >= MAX_CALLS) throw new Error(`max calls ${MAX_CALLS} reached`);
  if (Date.now() - t0 > WALL_MS) throw new Error('wall-clock timeout');
}

// ---- traced fetch: records status and attempt counts; never records request headers or bodies with keys ----
function tracedFetch(trace) {
  return async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const t = Date.now();
    const res = await fetch(input, init);
    trace.push({ host: url.host, path: url.pathname, status: res.status, ms: Date.now() - t,
      requestId: res.headers.get('request-id') ?? res.headers.get('x-request-id') ?? undefined,
      retryAfter: res.headers.get('retry-after') ?? undefined });
    return res;
  };
}
const redact = (s) => (typeof s === 'string' ? s.split(KEY).join('[REDACTED]').split(BAD_KEY).join('[BAD_KEY]').slice(0, 400) : s);
function errInfo(e) {
  if (!e) return undefined;
  return { name: e.name ?? e.constructor?.name, status: e.statusCode ?? e.status, isRetryable: e.isRetryable, message: redact(String(e.message ?? e)) };
}

// ---- common cell definitions ----
const EFF = (spec) => (spec.reasoning === 'high' ? (LEG === 'anthropic' ? 'high' : 'medium') : 'low');
const TOOL = { name: 'get_weather', description: 'Get the current weather for a city.',
  schema: { type: 'object', properties: { city: { type: 'string', description: 'City name' } }, required: ['city'], additionalProperties: false } };
const TOOL_RESULT = { city: 'Paris', tempC: 18, sky: 'clear' };
function cellSpec(cell, rep, arm) {
  switch (cell) {
    case 'text': return { system: 'You are terse.', user: 'Reply with the single word: pong', maxTokens: 256, reasoning: 'off' };
    case 'tool': return { system: 'You are a weather assistant. Always use the tool for weather questions.', user: 'What is the weather in Paris right now? Use the get_weather tool.', maxTokens: 1024, reasoning: 'low', tools: true };
    case 'cache': return { system: `Probe session ${RUN_ID}-${arm}-${rep}.\n${PREFIX}`, user: null, maxTokens: 64, reasoning: 'off', cache: true,
      questions: ['Which entry number defines the term "harbor-saffron"? Answer with the number only.', 'Which entry number defines the term "lantern-granite"? Answer with the number only.'] };
    case 'reason': return { system: 'You are a careful assistant. Think before you act.', user: 'The city I mean is the capital of the country whose flag is blue, white and red in vertical stripes, where the Seine flows. Work out which city that is, then call get_weather for it.', maxTokens: 2048, reasoning: 'high', tools: true };
    case 'length': return { system: 'You are terse.', user: 'List the numbers from 1 to 200 separated by commas.', maxTokens: 16, reasoning: 'off' };
    case 'abort': return { system: 'You are a writer.', user: 'Write a 300-word story about a lighthouse keeper.', maxTokens: 512, reasoning: 'off', abortAfterText: true };
    case 'err404': return { system: 'x', user: 'ping', maxTokens: 16, reasoning: 'off', badModel: true };
    case 'err401': return { system: 'x', user: 'ping', maxTokens: 16, reasoning: 'off', badKey: true };
  }
}

// =====================================================================================
// Arm: AI SDK provider layer (LanguageModelV4.doStream)
// =====================================================================================
function aisdkModel(arm, spec, trace) {
  const apiKey = spec.badKey ? BAD_KEY : KEY;
  const fetch = tracedFetch(trace);
  const id = spec.badModel ? (LEG === 'openrouter' ? 'k4probe/nonexistent-model' : 'k4-nonexistent-model') : L.model;
  if (LEG === 'anthropic') return createAnthropic({ apiKey, fetch })(id);
  if (LEG === 'openai') return createOpenAI({ apiKey, fetch }).responses(id);
  if (arm === 'aisdk-compat') return createOpenAICompatible({ name: 'openrouter', baseURL: 'https://openrouter.ai/api/v1', apiKey, fetch, includeUsage: true }).chatModel(id);
  return createOpenRouter({ apiKey, fetch }).chat(id, { usage: { include: true }, provider: L.route });
}
function aisdkProviderOptions(arm, spec, extra = {}) {
  if (LEG === 'anthropic') return { anthropic: spec.reasoning === 'off' ? { thinking: { type: 'disabled' } } : { thinking: { type: 'adaptive', display: 'summarized' }, effort: EFF(spec) } };
  if (LEG === 'openai') return { openai: { reasoningEffort: spec.reasoning === 'off' ? 'minimal' : EFF(spec), ...(spec.reasoning === 'off' ? {} : { reasoningSummary: 'auto' }), ...extra } };
  if (arm === 'aisdk-compat') return { openrouter: { reasoning: { effort: spec.reasoning === 'off' ? 'none' : EFF(spec) }, provider: L.route, usage: { include: true } } };
  return { openrouter: { reasoning: { effort: spec.reasoning === 'off' ? 'none' : EFF(spec) } } };
}
async function aisdkCall(arm, spec, prompt, extraOpts = {}) {
  const trace = []; const rec = { arm, events: {}, seq: [], text: '', reasoning: [], toolCalls: [], http: trace };
  const model = aisdkModel(arm, spec, trace);
  const ac = new AbortController();
  const t = Date.now(); let first;
  try {
    const { stream, request } = await model.doStream({
      prompt, maxOutputTokens: spec.maxTokens, abortSignal: ac.signal, includeRawChunks: false,
      ...(spec.tools ? { tools: [{ type: 'function', name: TOOL.name, description: TOOL.description, inputSchema: TOOL.schema }], toolChoice: { type: 'auto' } } : {}),
      providerOptions: aisdkProviderOptions(arm, spec, extraOpts),
    });
    rec.requestBodyKeys = request?.body ? Object.keys(typeof request.body === 'string' ? JSON.parse(request.body) : request.body) : undefined;
    rec.requestBody = request?.body ? (typeof request.body === 'string' ? JSON.parse(request.body) : request.body) : undefined;
    const reader = stream.getReader();
    let cur = null;
    for (;;) {
      const { value: p, done } = await reader.read();
      if (done) break;
      rec.events[p.type] = (rec.events[p.type] ?? 0) + 1;
      if (rec.seq.length < 40 && rec.seq[rec.seq.length - 1] !== p.type) rec.seq.push(p.type);
      if (p.type === 'text-delta') { first ??= Date.now() - t; rec.text += p.delta; if (spec.abortAfterText && rec.text.length > 0 && !ac.signal.aborted) { rec.abortedAtMs = Date.now() - t; ac.abort(); } }
      if (p.type === 'reasoning-start') { cur = { text: '', providerMetadata: p.providerMetadata ?? null }; rec.reasoning.push(cur); }
      if (p.type === 'reasoning-delta') { if (cur) { cur.text += p.delta; if (p.providerMetadata) cur.providerMetadata = { ...(cur.providerMetadata ?? {}), ...p.providerMetadata }; } }
      if (p.type === 'reasoning-end' && cur && p.providerMetadata) cur.providerMetadata = { ...(cur.providerMetadata ?? {}), ...p.providerMetadata };
      if (p.type === 'tool-call') rec.toolCalls.push({ id: p.toolCallId, name: p.toolName, input: p.input, providerMetadata: p.providerMetadata ?? null });
      if (p.type === 'finish') { rec.finish = { unified: p.finishReason?.unified, raw: p.finishReason?.raw }; rec.usage = { inputTokens: p.usage.inputTokens, outputTokens: p.usage.outputTokens }; rec.rawUsage = p.usage.raw; rec.providerMetadata = p.providerMetadata; }
      if (p.type === 'error') rec.streamError = errInfo(p.error);
    }
  } catch (e) { rec.error = errInfo(e); }
  rec.ttftMs = first; rec.durationMs = Date.now() - t; rec.httpStatus = trace[0]?.status; rec.attempts = trace.length;
  const u = rec.usage;
  if (u) rec.meterUsage = { input: u.inputTokens.total, noCache: u.inputTokens.noCache, cacheRead: u.inputTokens.cacheRead, cacheWrite: u.inputTokens.cacheWrite, output: u.outputTokens.total };
  rec.providerCost = rec.providerMetadata?.openrouter?.usage?.cost;
  return rec;
}
function aisdkPrompt(spec, user) {
  const sys = { role: 'system', content: spec.system, ...(spec.cache && LEG === 'anthropic' ? { providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } } } : {}) };
  return [sys, { role: 'user', content: [{ type: 'text', text: user }] }];
}
async function aisdkCell(arm, cell, rep) {
  const spec = cellSpec(cell, rep, arm);
  if (spec.cache) {
    const extra = LEG === 'openai' ? { promptCacheKey: `k4-${RUN_ID}-${arm}-${rep}` } : {};
    const a = await aisdkCall(arm, spec, aisdkPrompt(spec, spec.questions[0]), extra);
    const b = await aisdkCall(arm, spec, aisdkPrompt(spec, spec.questions[1]), extra);
    return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
  }
  const prompt = aisdkPrompt(spec, spec.user);
  const a = await aisdkCall(arm, spec, prompt);
  if (!spec.tools || a.toolCalls.length === 0) return [a];
  // replay: assistant reasoning (with provider metadata as provider options) + tool call, then the tool result
  const assistant = { role: 'assistant', content: [
    ...a.reasoning.map((r) => ({ type: 'reasoning', text: r.text, ...(r.providerMetadata ? { providerOptions: r.providerMetadata } : {}) })),
    ...(a.text ? [{ type: 'text', text: a.text }] : []),
    ...a.toolCalls.map((c) => ({ type: 'tool-call', toolCallId: c.id, toolName: c.name, input: JSON.parse(c.input), ...(c.providerMetadata ? { providerOptions: c.providerMetadata } : {}) })) ] };
  const toolMsg = { role: 'tool', content: a.toolCalls.map((c) => ({ type: 'tool-result', toolCallId: c.id, toolName: c.name, output: { type: 'json', value: TOOL_RESULT } })) };
  const b = await aisdkCall(arm, spec, [...prompt, assistant, toolMsg]);
  return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
}

// =====================================================================================
// Arm: pi-ai
// =====================================================================================
const PI = builtinModels();
function piModel(spec) {
  const provider = LEG;
  let m = PI.getModel(provider, L.model);
  if (spec.badModel) m = { ...m, id: LEG === 'openrouter' ? 'k4probe/nonexistent-model' : 'k4-nonexistent-model' };
  if (LEG === 'openrouter') m = { ...m, compat: { ...(m.compat ?? {}), openRouterRouting: L.route } };
  return m;
}
function piOptions(spec, trace, payloads, providerEvents, extra = {}) {
  const base = { apiKey: spec.badKey ? BAD_KEY : KEY, maxTokens: spec.maxTokens, fetch: tracedFetch(trace),
    onPayload: (p) => { payloads.push(JSON.parse(JSON.stringify(p))); return undefined; },
    onProviderStreamEvent: (d) => { if (providerEvents.length < 400) providerEvents.push(d); } , ...extra };
  if (LEG === 'anthropic') return { ...base, ...(spec.reasoning === 'off' ? { thinkingEnabled: false } : { thinkingEnabled: true, effort: EFF(spec), thinkingDisplay: 'summarized' }) };
  if (LEG === 'openai') return { ...base, reasoningEffort: spec.reasoning === 'off' ? 'minimal' : EFF(spec), ...(spec.reasoning === 'off' ? {} : { reasoningSummary: 'auto' }) };
  return { ...base, ...(spec.reasoning === 'off' ? {} : { reasoningEffort: EFF(spec) }) };
}
async function piCall(spec, context, extra = {}) {
  const trace = []; const payloads = []; const providerEvents = [];
  const rec = { arm: 'pi', events: {}, seq: [], text: '', reasoning: [], toolCalls: [], http: trace };
  const ac = new AbortController();
  const t = Date.now(); let first; let final;
  try {
    const s = PI.stream(piModel(spec), context, { ...piOptions(spec, trace, payloads, providerEvents, extra), signal: ac.signal });
    for await (const ev of s) {
      rec.events[ev.type] = (rec.events[ev.type] ?? 0) + 1;
      if (rec.seq.length < 40 && rec.seq[rec.seq.length - 1] !== ev.type) rec.seq.push(ev.type);
      if (ev.type === 'text_delta') { first ??= Date.now() - t; rec.text += ev.delta; if (spec.abortAfterText && !ac.signal.aborted) { rec.abortedAtMs = Date.now() - t; ac.abort(); } }
      if (ev.type === 'done') final = ev.message;
      if (ev.type === 'error') { final = ev.error; rec.streamError = { reason: ev.reason, message: redact(ev.error?.errorMessage) }; }
    }
  } catch (e) { rec.error = errInfo(e); }
  rec.ttftMs = first; rec.durationMs = Date.now() - t; rec.httpStatus = trace[0]?.status; rec.attempts = trace.length;
  if (final) {
    rec.message = final;
    rec.finish = { normalized: final.stopReason, raw: final.rawStopReason };
    rec.usage = final.usage;
    for (const b of final.content) {
      if (b.type === 'thinking') rec.reasoning.push({ text: b.thinking, hasSignature: !!b.thinkingSignature, signatureLen: b.thinkingSignature?.length ?? 0, redacted: !!b.redacted });
      if (b.type === 'toolCall') rec.toolCalls.push({ id: b.id, name: b.name, input: b.arguments });
    }
    rec.meterUsage = { input: final.usage.input + final.usage.cacheRead + final.usage.cacheWrite, noCache: final.usage.input, cacheRead: final.usage.cacheRead, cacheWrite: final.usage.cacheWrite, output: final.usage.output };
    if (final.stopReason === 'error' || final.stopReason === 'aborted') {
      // pi zero-fills usage on failures; treat all-zero usage as unknown for the meter
      if (final.usage.input === 0 && final.usage.output === 0) rec.meterUsage = undefined;
    }
    rec.adapterCost = final.usage.cost;
  }
  rec.requestBody = payloads[0];
  // last provider event carrying usage (raw usage, for comparison)
  rec.rawUsage = [...providerEvents].reverse().map((d) => d?.usage ?? d?.response?.usage ?? d?.message?.usage).find(Boolean);
  rec.providerEventCount = providerEvents.length;
  return rec;
}
async function piCell(cell, rep) {
  const spec = cellSpec(cell, rep, 'pi');
  const tools = spec.tools ? [{ name: TOOL.name, description: TOOL.description, parameters: Type.Object({ city: Type.String({ description: 'City name' }) }) }] : undefined;
  if (spec.cache) {
    const extra = { sessionId: `k4-${RUN_ID}-pi-${rep}` };
    const mk = (q) => ({ systemPrompt: spec.system, messages: [{ role: 'user', content: q, timestamp: Date.now() }] });
    const a = await piCall(spec, mk(spec.questions[0]), extra);
    const b = await piCall(spec, mk(spec.questions[1]), extra);
    return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
  }
  const context = { systemPrompt: spec.system, messages: [{ role: 'user', content: spec.user, timestamp: Date.now() }], ...(tools ? { tools } : {}) };
  const a = await piCall(spec, context);
  if (!spec.tools || a.toolCalls.length === 0 || !a.message) return [a];
  context.messages.push(a.message);
  for (const c of a.toolCalls) context.messages.push({ role: 'toolResult', toolCallId: c.id, toolName: c.name, content: [{ type: 'text', text: JSON.stringify(TOOL_RESULT) }], isError: false, timestamp: Date.now() });
  const b = await piCall(spec, context);
  delete a.message; delete b.message;
  return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
}

// =====================================================================================
// Arm: raw (own thin layer: fetch + SSE parsing per provider dialect)
// =====================================================================================
async function* sse(res) {
  const dec = new TextDecoder(); let buf = '';
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, i); buf = buf.slice(i + 2);
      let event = 'message'; const data = [];
      for (const line of block.split('\n')) { if (line.startsWith('event:')) event = line.slice(6).trim(); else if (line.startsWith('data:')) data.push(line.slice(5).trimStart()); }
      if (data.length) yield { event, data: data.join('\n') };
    }
  }
}
function rawRequest(spec, body) {
  const key = spec.badKey ? BAD_KEY : KEY;
  if (LEG === 'anthropic') return ['https://api.anthropic.com/v1/messages', { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body];
  if (LEG === 'openai') return ['https://api.openai.com/v1/responses', { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body];
  return ['https://openrouter.ai/api/v1/chat/completions', { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body];
}
async function rawCall(spec, body) {
  const trace = []; const rec = { arm: 'raw', events: {}, seq: [], text: '', reasoning: [], toolCalls: [], http: trace, requestBody: body };
  const ac = new AbortController();
  const t = Date.now(); let first;
  const [url, headers, b] = rawRequest(spec, body);
  const st = { blocks: {}, items: {}, output: [], toolAcc: {}, reasoningDetails: [] };
  try {
    const res = await tracedFetch(trace)(url, { method: 'POST', headers, body: JSON.stringify(b), signal: ac.signal });
    if (!res.ok) { const txt = await res.text(); rec.error = { status: res.status, message: redact(txt) }; }
    else for await (const { event, data } of sse(res)) {
      if (data === '[DONE]') { rec.events['[DONE]'] = 1; break; }
      const d = JSON.parse(data);
      const type = LEG === 'openrouter' ? (d.usage ? 'chunk+usage' : 'chunk') : (d.type ?? event);
      rec.events[type] = (rec.events[type] ?? 0) + 1;
      if (rec.seq.length < 40 && rec.seq[rec.seq.length - 1] !== type) rec.seq.push(type);
      const gotText = (s) => { if (!s) return; first ??= Date.now() - t; rec.text += s; if (spec.abortAfterText && !ac.signal.aborted) { rec.abortedAtMs = Date.now() - t; ac.abort(); } };
      if (LEG === 'anthropic') {
        if (d.type === 'message_start') { rec.rawUsage = { ...d.message.usage }; rec.responseModel = d.message.model; }
        if (d.type === 'content_block_start') st.blocks[d.index] = { ...d.content_block, _json: '' };
        if (d.type === 'content_block_delta') {
          const blk = st.blocks[d.index];
          if (d.delta.type === 'text_delta') { blk.text = (blk.text ?? '') + d.delta.text; gotText(d.delta.text); }
          if (d.delta.type === 'thinking_delta') blk.thinking = (blk.thinking ?? '') + d.delta.thinking;
          if (d.delta.type === 'signature_delta') blk.signature = (blk.signature ?? '') + d.delta.signature;
          if (d.delta.type === 'input_json_delta') blk._json += d.delta.partial_json;
        }
        if (d.type === 'message_delta') { rec.finish = { raw: d.delta.stop_reason, stopDetails: d.delta.stop_details ?? undefined }; rec.rawUsage = { ...rec.rawUsage, ...d.usage }; }
        if (d.type === 'error') rec.streamError = d.error;
      } else if (LEG === 'openai') {
        if (d.type === 'response.output_text.delta') gotText(d.delta);
        if (d.type === 'response.output_item.done') st.output.push(d.item);
        if (d.type === 'response.completed' || d.type === 'response.incomplete' || d.type === 'response.failed') {
          rec.finish = { raw: d.response.status, incomplete: d.response.incomplete_details?.reason }; rec.rawUsage = d.response.usage; rec.responseModel = d.response.model; }
        if (d.type === 'error') rec.streamError = { message: redact(d.message), code: d.code };
      } else {
        const ch = d.choices?.[0];
        if (ch?.delta?.content) gotText(ch.delta.content);
        if (ch?.delta?.reasoning) { st.reasoningText = (st.reasoningText ?? '') + ch.delta.reasoning; }
        if (ch?.delta?.reasoning_details) st.reasoningDetails.push(...ch.delta.reasoning_details);
        for (const tc of ch?.delta?.tool_calls ?? []) { const a = (st.toolAcc[tc.index] ??= { id: '', name: '', args: '' }); if (tc.id) a.id = tc.id; if (tc.function?.name) a.name += tc.function.name; if (tc.function?.arguments) a.args += tc.function.arguments; }
        if (ch?.finish_reason) rec.finish = { raw: ch.finish_reason, native: ch.native_finish_reason };
        if (d.usage) { rec.rawUsage = d.usage; rec.responseModel = d.model; rec.routedProvider = d.provider; }
        if (d.error) rec.streamError = { message: redact(JSON.stringify(d.error)) };
      }
    }
  } catch (e) { rec.error = { ...(rec.error ?? {}), ...errInfo(e) }; }
  rec.ttftMs = first; rec.durationMs = Date.now() - t; rec.httpStatus = trace[0]?.status; rec.attempts = trace.length;
  // assemble content
  if (LEG === 'anthropic') {
    rec.content = Object.keys(st.blocks).sort((x, y) => x - y).map((k) => { const { _json, ...blk } = st.blocks[k]; if (blk.type === 'tool_use') blk.input = _json ? JSON.parse(_json) : {}; return blk; });
    for (const blk of rec.content) { if (blk.type === 'thinking') rec.reasoning.push({ text: blk.thinking ?? '', hasSignature: !!blk.signature, signatureLen: blk.signature?.length ?? 0 }); if (blk.type === 'redacted_thinking') rec.reasoning.push({ redacted: true }); if (blk.type === 'tool_use') rec.toolCalls.push({ id: blk.id, name: blk.name, input: blk.input }); }
    const u = rec.rawUsage; if (u && rec.finish) rec.meterUsage = { input: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), noCache: u.input_tokens, cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, output: u.output_tokens };
  } else if (LEG === 'openai') {
    rec.content = st.output;
    for (const it of st.output) { if (it.type === 'reasoning') rec.reasoning.push({ text: (it.summary ?? []).map((s) => s.text).join('\n'), hasSignature: !!it.encrypted_content, signatureLen: it.encrypted_content?.length ?? 0 }); if (it.type === 'function_call') rec.toolCalls.push({ id: it.call_id, name: it.name, input: JSON.parse(it.arguments || '{}') }); }
    const u = rec.rawUsage; if (u) { const cr = u.input_tokens_details?.cached_tokens ?? 0; rec.meterUsage = { input: u.input_tokens, noCache: u.input_tokens - cr, cacheRead: cr, cacheWrite: 0, output: u.output_tokens }; }
  } else {
    rec.content = { reasoningText: st.reasoningText ?? '', reasoningDetails: st.reasoningDetails, tools: Object.values(st.toolAcc) };
    if (st.reasoningText || st.reasoningDetails.length) rec.reasoning.push({ text: st.reasoningText ?? '', hasSignature: st.reasoningDetails.length > 0, detailTypes: [...new Set(st.reasoningDetails.map((x) => x.type))] });
    for (const a of Object.values(st.toolAcc)) rec.toolCalls.push({ id: a.id, name: a.name, input: a.args ? JSON.parse(a.args) : {} });
    const u = rec.rawUsage; if (u) { const cr = u.prompt_tokens_details?.cached_tokens ?? 0; const cw = u.prompt_tokens_details?.cache_write_tokens ?? 0; rec.meterUsage = { input: u.prompt_tokens, noCache: u.prompt_tokens - cr - cw, cacheRead: cr, cacheWrite: cw, output: u.completion_tokens }; rec.providerCost = u.cost; }
  }
  return rec;
}
function rawBody(spec, msgs, extra = {}) {
  const model = spec.badModel ? (LEG === 'openrouter' ? 'k4probe/nonexistent-model' : 'k4-nonexistent-model') : L.model;
  const tools = spec.tools;
  if (LEG === 'anthropic') return { model, max_tokens: spec.maxTokens, stream: true,
    system: spec.cache ? [{ type: 'text', text: spec.system, cache_control: { type: 'ephemeral' } }] : spec.system, messages: msgs,
    ...(spec.reasoning === 'off' ? { thinking: { type: 'disabled' } } : { thinking: { type: 'adaptive', display: 'summarized' }, output_config: { effort: EFF(spec) } }),
    ...(tools ? { tools: [{ name: TOOL.name, description: TOOL.description, input_schema: TOOL.schema }], tool_choice: { type: 'auto' } } : {}) };
  if (LEG === 'openai') return { model, instructions: spec.system, input: msgs, max_output_tokens: spec.maxTokens, stream: true, store: false, include: ['reasoning.encrypted_content'],
    reasoning: spec.reasoning === 'off' ? { effort: 'minimal' } : { effort: EFF(spec), summary: 'auto' },
    ...(tools ? { tools: [{ type: 'function', name: TOOL.name, description: TOOL.description, parameters: TOOL.schema, strict: false }], tool_choice: 'auto' } : {}), ...extra };
  return { model, messages: [{ role: 'system', content: spec.system }, ...msgs], max_tokens: spec.maxTokens, stream: true, usage: { include: true }, provider: L.route,
    reasoning: { effort: spec.reasoning === 'off' ? 'none' : EFF(spec) },
    ...(tools ? { tools: [{ type: 'function', function: { name: TOOL.name, description: TOOL.description, parameters: TOOL.schema } }], tool_choice: 'auto' } : {}) };
}
const rawUser = (text) => (LEG === 'openai' ? { role: 'user', content: [{ type: 'input_text', text }] } : { role: 'user', content: text });
async function rawCell(cell, rep) {
  const spec = cellSpec(cell, rep, 'raw');
  if (spec.cache) {
    const extra = LEG === 'openai' ? { prompt_cache_key: `k4-${RUN_ID}-raw-${rep}` } : {};
    const a = await rawCall(spec, rawBody(spec, [rawUser(spec.questions[0])], extra));
    const b = await rawCall(spec, rawBody(spec, [rawUser(spec.questions[1])], extra));
    return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
  }
  const msgs = [rawUser(spec.user)];
  const a = await rawCall(spec, rawBody(spec, msgs));
  if (!spec.tools || a.toolCalls.length === 0) return [a];
  let next;
  if (LEG === 'anthropic') next = [...msgs, { role: 'assistant', content: a.content }, { role: 'user', content: a.toolCalls.map((c) => ({ type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(TOOL_RESULT) })) }];
  else if (LEG === 'openai') next = [...msgs, ...a.content, ...a.toolCalls.map((c) => ({ type: 'function_call_output', call_id: c.id, output: JSON.stringify(TOOL_RESULT) }))];
  else next = [...msgs, { role: 'assistant', content: a.text || null, tool_calls: a.content.tools.map((x) => ({ id: x.id, type: 'function', function: { name: x.name, arguments: x.args } })), ...(a.content.reasoningDetails.length ? { reasoning_details: a.content.reasoningDetails } : {}) },
    ...a.toolCalls.map((c) => ({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(TOOL_RESULT) }))];
  const b = await rawCall(spec, rawBody(spec, next));
  return [Object.assign(a, { step: 1 }), Object.assign(b, { step: 2 })];
}

// =====================================================================================
// driver
// =====================================================================================
const results = [];
const bound = { text: [4000, 256], tool: [4000, 1024], reason: [4000, 2048], cache: [4000, 64], length: [4000, 16], abort: [4000, 512], err404: [4000, 16], err401: [4000, 16] };
outer: for (const cell of CELLS) {
  const reps = cell.startsWith('err') ? 1 : REPS;
  for (let rep = 1; rep <= reps; rep++) {
    for (const arm of ARMS) {
      try { guard(); } catch (e) { console.error(`STOP: ${e.message}`); break outer; }
      let recs;
      try {
        recs = arm.startsWith('aisdk') ? await aisdkCell(arm, cell, rep) : arm === 'pi' ? await piCell(cell, rep) : await rawCell(cell, rep);
      } catch (e) { recs = [{ arm, error: errInfo(e), harnessError: true }]; }
      for (const r of recs) {
        calls++; charge(r, ...bound[cell]);
        Object.assign(r, { leg: LEG, model: L.model, cell, rep, at: new Date().toISOString() });
        results.push(r);
        const u = r.meterUsage;
        console.log([LEG, arm, cell, rep, r.step ?? 1, `http=${r.httpStatus}`, `finish=${JSON.stringify(r.finish ?? null)}`,
          `in=${u?.input} nc=${u?.noCache} cr=${u?.cacheRead} cw=${u?.cacheWrite} out=${u?.output}`, `reasoning=${r.reasoning?.length ?? 0}`, `tools=${r.toolCalls?.length ?? 0}`,
          `ttft=${r.ttftMs}`, `err=${r.error ? (r.error.status ?? '') + ' ' + (r.error.name ?? '') : ''}`, `meter=$${r.meterUsd?.toFixed(6)}`].join(' '));
      }
    }
  }
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify({ leg: LEG, model: L.model, runId: RUN_ID, arms: ARMS, cells: CELLS, reps: REPS, cap: CAP, spentUsd: spent, calls, results }, null, 1));
console.log(`DONE leg=${LEG} calls=${calls} meter=$${spent.toFixed(6)} out=${OUT}`);
