// THROWAWAY spike code (E2). Deterministic per-trial token and cost model for a compaction-forcing
// coding trial, priced at list prices recorded in inputs/params.json (sources and stamps in the sheet).

// Walk a trial step by step. Context grows by `growth` tokens per step; when it crosses the trigger
// (triggerFraction x declaredWindow) the compaction chain fires and the context drops to the target.
// Caching: every step reads the previous request as a cached prefix and writes only the new tokens;
// a compaction rewrites history, so the next request writes (target - stable) tokens again.
export function trajectory({ steps, declaredWindow, triggerFraction, targetFraction, stableTokens, growth, outputPerStep,
  summaryOutput, summaryTemplate, level }) {
  const trigger = triggerFraction * declaredWindow, target = targetFraction * declaredWindow;
  let ctx = stableTokens, prev = 0, compactions = 0, maxPrompt = 0;
  const t = { cacheRead: 0, cacheWrite: 0, uncached: 0, output: 0, summaryIn: 0, summaryOut: 0 };
  for (let s = 1; s <= steps; s++) {
    if (ctx > trigger && level !== 'A1') {
      compactions++;
      if (level !== 'L1-evict') {           // model-free eviction makes no summariser call
        t.summaryIn += (ctx - stableTokens) + summaryTemplate;
        t.summaryOut += summaryOutput;
      }
      ctx = target; prev = stableTokens;     // only the stable tier survives in the provider cache
    }
    maxPrompt = Math.max(maxPrompt, ctx);
    if (prev === 0) t.cacheWrite += ctx; else { t.cacheRead += prev; t.cacheWrite += ctx - prev; }
    t.output += outputPerStep;
    prev = ctx;
    ctx += growth;
  }
  return { ...t, compactions, maxPrompt };
}

// price: USD per million tokens { input, cacheWrite, cacheRead, output }
export function priceTrial(t, price) {
  const usd = (t.cacheRead * price.cacheRead + t.cacheWrite * price.cacheWrite + t.uncached * price.input
    + t.output * price.output + t.summaryIn * price.input + t.summaryOut * price.output) / 1e6;
  const compactionUsd = (t.summaryIn * price.input + t.summaryOut * price.output) / 1e6;
  return { usd, compactionUsd };
}

// Upper bound with no cost ceiling: every input token at the dearest input rate, output at the cap.
export function noCeilingBound(t, price, steps, maxOutputPerCall) {
  const inTok = t.cacheRead + t.cacheWrite + t.uncached + t.summaryIn;
  const dear = Math.max(price.input, price.cacheWrite);
  return (inTok * dear + (steps + t.compactions) * maxOutputPerCall * price.output) / 1e6;
}
