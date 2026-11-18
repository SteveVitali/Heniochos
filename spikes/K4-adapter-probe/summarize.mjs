// THROWAWAY K4 spike: summarize out/<leg>-<runId>/results.json files into markdown tables for the sheet.
// Usage: node spikes/K4-adapter-probe/summarize.mjs <results.json> [<results.json> ...]
import { readFileSync } from 'node:fs';

const files = process.argv.slice(2);
const all = files.flatMap((f) => { const j = JSON.parse(readFileSync(f, 'utf8')); return j.results.map((r) => ({ ...r, runId: j.runId })); });
const legs = [...new Set(all.map((r) => r.leg))];
const fmt = (v) => (v === undefined ? 'absent' : v === null ? 'null' : typeof v === 'object' ? JSON.stringify(v) : String(v));
const uniq = (xs) => [...new Set(xs.map(fmt))].join(' / ');

for (const leg of legs) {
  const R = all.filter((r) => r.leg === leg);
  const arms = [...new Set(R.map((r) => r.arm))];
  const by = (arm, cell, step) => R.filter((r) => r.arm === arm && r.cell === cell && (step === undefined || (r.step ?? 1) === step));
  const ok = (rs) => rs.filter((r) => r.httpStatus === 200 && !r.error && !r.streamError);
  const rows = [];
  const row = (label, f) => rows.push([label, ...arms.map((a) => f(a))]);
  const finish = (r) => (r.finish ? (r.finish.unified ?? r.finish.normalized ?? '—') + ' ← ' + fmt(r.finish.raw) + (r.finish.incomplete ? `(${r.finish.incomplete})` : '') : 'none');
  row('text: calls ok / run', (a) => `${ok(by(a, 'text')).length}/${by(a, 'text').length}`);
  row('text: stop (normalized ← raw)', (a) => uniq(ok(by(a, 'text')).map(finish)));
  row('text: usage fields (in.total, in.noCache, in.cacheRead, in.cacheWrite, out.total, out.reasoning)', (a) => uniq(ok(by(a, 'text')).map((r) => {
    if (r.arm === 'raw') return 'provider-native (see raw usage)';
    if (r.arm === 'pi') return [r.usage?.input + r.usage?.cacheRead + r.usage?.cacheWrite, r.usage?.input, r.usage?.cacheRead, r.usage?.cacheWrite, r.usage?.output, r.usage?.reasoning].map(fmt).join(',');
    return [r.usage?.inputTokens?.total, r.usage?.inputTokens?.noCache, r.usage?.inputTokens?.cacheRead, r.usage?.inputTokens?.cacheWrite, r.usage?.outputTokens?.total, r.usage?.outputTokens?.reasoning].map(fmt).join(',');
  })));
  row('text: reasoning blocks emitted with reasoning off', (a) => uniq(ok(by(a, 'text')).map((r) => r.reasoning?.length ?? 0)));
  for (const cell of ['tool', 'reason']) {
    row(`${cell}: step-1 ok, tool call parsed`, (a) => `${ok(by(a, cell, 1)).filter((r) => r.toolCalls?.length === 1 && r.toolCalls[0].name === 'get_weather').length}/${by(a, cell, 1).length}`);
    row(`${cell}: step-1 stop`, (a) => uniq(ok(by(a, cell, 1)).map(finish)));
    row(`${cell}: step-1 reasoning blocks (count; text chars; continuity data)`, (a) => uniq(ok(by(a, cell, 1)).map((r) => (r.reasoning ?? []).map((x) => {
      const len = (x.text ?? '').length;
      const cont = x.hasSignature !== undefined ? (x.hasSignature ? `opaque ${x.signatureLen ?? ''}`.trim() + (x.detailTypes ? ` ${x.detailTypes.join('+')}` : '') : 'none')
        : x.providerMetadata ? Object.entries(x.providerMetadata).map(([k, v]) => `${k}:${Object.keys(v ?? {}).join('+')}`).join(';') : 'none';
      return `${len > 0 ? 'text' : 'empty'}|${cont}`;
    }).join(' ') || '0')));
    row(`${cell}: step-1 reasoning tokens reported`, (a) => uniq(ok(by(a, cell, 1)).map((r) => (r.arm === 'raw' ? (r.rawUsage?.output_tokens_details?.thinking_tokens ?? r.rawUsage?.output_tokens_details?.reasoning_tokens ?? r.rawUsage?.completion_tokens_details?.reasoning_tokens) : r.arm === 'pi' ? r.usage?.reasoning : r.usage?.outputTokens?.reasoning))));
    row(`${cell}: replay accepted (step 2 ok)`, (a) => `${ok(by(a, cell, 2)).length}/${by(a, cell, 1).length}`);
  }
  row('cache: step-1 in.total / cacheWrite', (a) => uniq(ok(by(a, 'cache', 1)).map((r) => `${r.meterUsage?.input}/${fmt(r.arm === 'aisdk-compat' ? r.usage?.inputTokens?.cacheWrite : r.meterUsage?.cacheWrite)}`)));
  row('cache: step-2 cacheRead > 0', (a) => `${ok(by(a, 'cache', 2)).filter((r) => (r.meterUsage?.cacheRead ?? 0) > 0).length}/${by(a, 'cache', 2).length}`);
  row('cache: step-2 cacheRead values', (a) => uniq(ok(by(a, 'cache', 2)).map((r) => r.meterUsage?.cacheRead)));
  row('length: stop (normalized ← raw)', (a) => uniq(ok(by(a, 'length')).map(finish)));
  row('length: output tokens reported', (a) => uniq(ok(by(a, 'length')).map((r) => r.meterUsage?.output)));
  row('abort: outcome surfaced', (a) => uniq(by(a, 'abort').map((r) => (r.error ? `throws ${r.error.name}` : r.finish ? `finish ${r.finish.unified ?? r.finish.normalized}` : 'none'))));
  row('abort: usage after abort', (a) => uniq(by(a, 'abort').map((r) => (r.meterUsage ? `in=${r.meterUsage.input} out=${r.meterUsage.output}` : r.usage ? 'zero-filled' : 'unknown'))));
  for (const cell of ['err404', 'err401']) {
    row(`${cell}: status / surfaced as`, (a) => uniq(by(a, cell).map((r) => `${r.httpStatus} / ${r.error ? (r.error.name ?? 'error') + (r.error.isRetryable !== undefined ? ` retryable=${r.error.isRetryable}` : '') : r.streamError ? `stream error event (${r.streamError.reason ?? ''})` : 'none'}`)));
    row(`${cell}: provider error type preserved in message`, (a) => uniq(by(a, cell).map((r) => /not_found_error|authentication_error|invalid_api_key|model_not_found|not a valid model|"code":4\d\d|User not found|No auth/i.test(JSON.stringify(r.error ?? r.streamError ?? {})) ? 'yes' : 'no')));
  }
  row('max HTTP attempts per call (retries)', (a) => String(Math.max(...R.filter((r) => r.arm === a).map((r) => r.attempts ?? 0))));
  row('provider-reported cost surfaced', (a) => uniq(ok(R.filter((r) => r.arm === a && r.cell === 'text')).map((r) => (r.providerCost !== undefined ? 'yes' : 'no'))));
  row('adapter-computed cost', (a) => uniq(ok(R.filter((r) => r.arm === a && r.cell === 'text')).map((r) => (r.adapterCost !== undefined ? 'yes (catalogue)' : 'no'))));
  console.log(`\n#### ${leg} (${[...new Set(R.map((r) => r.model))].join(', ')}; runs ${[...new Set(R.map((r) => r.runId))].join(', ')})\n`);
  console.log(`| Check | ${arms.join(' | ')} |`);
  console.log(`|---|${arms.map(() => '---').join('|')}|`);
  for (const r of rows) console.log(`| ${r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ')} |`);
  // cost totals
  const est = R.reduce((s, r) => s + (r.meterUsage ? r.meterUsd : 0), 0);
  const unknown = R.filter((r) => !r.meterUsage && r.httpStatus === 200).length;
  const rep = R.reduce((s, r) => s + (r.providerCost ?? 0), 0);
  const repN = R.filter((r) => r.providerCost !== undefined).length;
  console.log(`\nCalls ${R.length}; HTTP 200 ${R.filter((r) => r.httpStatus === 200).length}; usage-priced estimate ${est.toFixed(6)} USD over calls with usage; ${unknown} HTTP-200 calls with unknown usage; provider-reported cost ${rep.toFixed(6)} USD over ${repN} calls.`);
}
