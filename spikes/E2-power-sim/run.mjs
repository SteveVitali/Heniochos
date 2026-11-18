// THROWAWAY spike (E2): model-free power, error-rate and cost simulation for the experiment engine.
// No network, no credentials, no dependencies. Usage: node spikes/E2-power-sim/run.mjs [--part all|typeI|power|exact|family|peek|missing|cost|obligations]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rng, qnorm, phi, caseDiffs, signFlip, signFlipNormal, withinCasePerm, pooledZ, pairedCLT, holm, verdict } from './lib/stats.mjs';
import { calibrate, simComparison } from './lib/dgm.mjs';
import { trajectory, priceTrial, noCeilingBound } from './lib/cost.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(readFileSync(join(here, 'inputs', 'params.json'), 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const part = arg('part', 'all');
const outDir = join(here, 'out'); mkdirSync(outDir, { recursive: true });
const results = { startedAt: new Date().toISOString(), node: process.version, seed: P.seed, parts: {} };
const t0 = Date.now();
const log = (...a) => console.log(...a);
const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;
const se = (p, n) => Math.sqrt(p * (1 - p) / n);
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const D = P.dgm;

// Miller (2024) eq. 9 with K' = K(1 - piNS) effective scored replicates.
function millerN({ omega2, sigmaA2, sigmaB2 }, K, delta, alphaTwoSided, power, piNS = D.piNS) {
  const Ke = K * (1 - piNS);
  const z = qnorm(1 - alphaTwoSided / 2) + qnorm(power);
  return Math.ceil(z * z * (omega2 + sigmaA2 / Ke + sigmaB2 / Ke) / (delta * delta));
}
function millerPower({ omega2, sigmaA2, sigmaB2 }, K, delta, n, alphaTwoSided, piNS = D.piNS) {
  const Ke = K * (1 - piNS);
  const sev = Math.sqrt((omega2 + sigmaA2 / Ke + sigmaB2 / Ke) / n);
  return phi(Math.abs(delta) / sev - qnorm(1 - alphaTwoSided / 2));
}

// ---------------- Part 1: type I error under the weak null with case-by-arm heterogeneity ----------------
if (part === 'all' || part === 'typeI') {
  const c = P.typeI, r = rng(P.seed + 1), rows = [];
  for (const sigmaInt of c.sigmaInt) for (const K of c.K) {
    const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt, delta: 0 });
    const prm = { ...cal, sigmaCase: D.sigmaCase, sigmaInt, K, piNS: D.piNS };
    const rej = { signFlipExact: 0, signFlipNormal: 0, pairedCLT: 0, withinCasePerm: 0, pooledZ: 0 };
    for (let rep = 0; rep < c.reps; rep++) {
      const cases = simComparison(r, prm, c.n); const d = caseDiffs(cases);
      if (signFlip(d, c.m, r) <= P.alpha) rej.signFlipExact++;
      if (signFlipNormal(d) <= P.alpha) rej.signFlipNormal++;
      if (pairedCLT(d) <= P.alpha) rej.pairedCLT++;
      if (withinCasePerm(cases, c.m, r) <= P.alpha) rej.withinCasePerm++;
      if (pooledZ(cases) <= P.alpha) rej.pooledZ++;
    }
    const row = { sigmaInt, K, n: c.n, reps: c.reps, realisedDelta: round(cal.realisedDelta, 5) };
    for (const [k, v] of Object.entries(rej)) row[k] = round(v / c.reps, 3);
    row.mcSE = round(se(P.alpha, c.reps), 3);
    rows.push(row); log('typeI', JSON.stringify(row));
  }
  results.parts.typeI = rows;
}

// ---------------- Part 2: power grid (normal approximation to the case-level sign-flip test) ----------------
if (part === 'all' || part === 'power') {
  const c = P.power_grid, r = rng(P.seed + 2), rows = [];
  const thr = P.alpha / c.familySize;    // Bonferroni level = Holm's first step: a lower bound on Holm power
  for (const delta of c.delta) {
    const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta });
    for (const n of c.n) for (const K of c.K) {
      const prm = { ...cal, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K, piNS: D.piNS };
      let hit = 0;
      for (let rep = 0; rep < c.reps; rep++) {
        const d = caseDiffs(simComparison(r, prm, n));
        if (signFlipNormal(d) <= thr && mean(d) > 0) hit++;
      }
      const row = { delta, n, K, power: round(hit / c.reps, 3), mcSE: round(se(hit / c.reps, c.reps), 3),
        analyticPower: round(millerPower(cal, K, delta, n, thr), 3), millerNRequired: millerN(cal, K, delta, thr, P.power),
        omega2: round(cal.omega2, 4), sigmaA2: round(cal.sigmaA2, 4) };
      rows.push(row); log('power', JSON.stringify(row));
    }
  }
  results.parts.power = { alphaPerTest: thr, familySize: c.familySize, rows };
  // Sensitivity of the required n (K = 3, delta = 0.10) to the variance assumptions.
  const sens = [], rs = rng(P.seed + 22);
  for (const sigmaCase of P.sensitivity.sigmaCase) for (const sigmaInt of P.sensitivity.sigmaInt) for (const p0 of P.sensitivity.p0) {
    const cal = calibrate(rs, { p0, sigmaCase, sigmaInt, delta: 0.10 });
    sens.push({ sigmaCase, sigmaInt, p0, omega2: round(cal.omega2, 4), sigmaA2: round(cal.sigmaA2, 4), varXA: round(cal.varXA, 4),
      nK1: millerN(cal, 1, 0.10, thr, P.power), nK3: millerN(cal, 3, 0.10, thr, P.power), nK5: millerN(cal, 5, 0.10, thr, P.power) });
  }
  results.parts.sensitivity = sens; log('sensitivity', JSON.stringify(sens));
}

// ---------------- Part 3: exact sign-flip versus its normal approximation on the same data ----------------
if (part === 'all' || part === 'exact') {
  const c = P.exact_check, r = rng(P.seed + 3), rows = [];
  const thr = P.alpha / P.power_grid.familySize;
  for (const [n, K, delta] of c.configs) {
    const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta });
    const prm = { ...cal, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K, piNS: D.piNS };
    let he = 0, hn = 0, agree = 0;
    for (let rep = 0; rep < c.reps; rep++) {
      const d = caseDiffs(simComparison(r, prm, n));
      const e = signFlip(d, c.m, r) <= thr && mean(d) > 0, a = signFlipNormal(d) <= thr && mean(d) > 0;
      he += e; hn += a; agree += e === a;
    }
    const row = { n, K, delta, reps: c.reps, m: c.m, powerExact: round(he / c.reps, 3), powerNormal: round(hn / c.reps, 3), agreement: round(agree / c.reps, 3) };
    rows.push(row); log('exact', JSON.stringify(row));
  }
  results.parts.exact = rows;
}

// ---------------- Part 4: the S-d family (11 comparisons, Holm, four-outcome verdicts) ----------------
function runFamily(r, c, effectsOverride) {
  const comps = [];
  for (const [model, spec] of Object.entries(c.models)) for (const [level, delta] of Object.entries(spec.levels)) {
    const eff = effectsOverride ?? delta;
    comps.push({ model, level, delta: eff, cal: calibrate(r, { p0: spec.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: eff, N: 20000 }) });
  }
  const tally = comps.map(() => ({ BETTER: 0, WORSE: 0, EQUIVALENT: 0, INCONCLUSIVE: 0 }));
  let anyFalseDirectional = 0;
  for (let rep = 0; rep < c.reps; rep++) {
    const pd = [], pt = [], est = [];
    for (const cp of comps) {
      const d = caseDiffs(simComparison(r, { ...cp.cal, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K: c.K, piNS: D.piNS }, c.n));
      pd.push(signFlipNormal(d));
      const pLo = signFlipNormal(d, 'greater', -c.deltaEq);   // H0: Delta <= -deltaEq
      const pHi = signFlipNormal(d, 'less', c.deltaEq);       // H0: Delta >= +deltaEq
      pt.push(Math.max(pLo, pHi)); est.push(mean(d));
    }
    const ad = holm(pd), at = holm(pt);
    let falseDir = false;
    comps.forEach((cp, i) => {
      const v = verdict({ pDiffAdj: ad[i], pTostAdj: at[i], estimate: est[i], alpha: P.alpha });
      tally[i][v]++;
      if ((v === 'BETTER' && cp.delta <= 0) || (v === 'WORSE' && cp.delta >= 0)) falseDir = true;
    });
    if (falseDir) anyFalseDirectional++;
  }
  return { comps: comps.map((cp, i) => ({ model: cp.model, level: cp.level, trueDelta: cp.delta,
    ...Object.fromEntries(Object.entries(tally[i]).map(([k, v]) => [k, round(v / c.reps, 3)])) })), fwerDirectional: round(anyFalseDirectional / c.reps, 3) };
}
if (part === 'all' || part === 'family') {
  const c = P.family, r = rng(P.seed + 4);
  const scenario = runFamily(r, c);
  const globalNull = runFamily(r, c, 0);
  const alt = (c.alternatives ?? []).map(([n, K]) => ({ n, K, scenario: runFamily(r, { ...c, n, K }) }));
  results.parts.family = { n: c.n, K: c.K, deltaEq: c.deltaEq, reps: c.reps, scenario, globalNull, alternatives: alt };
  log('family', JSON.stringify(results.parts.family));
}

// ---------------- Part 5: optional stopping (unplanned interim looks) ----------------
if (part === 'all' || part === 'peek') {
  const c = P.peek, r = rng(P.seed + 5);
  const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: 0 });
  const nMax = c.looks[c.looks.length - 1];
  let peekRej = 0, fixedRej = 0;
  for (let rep = 0; rep < c.reps; rep++) {
    const cases = simComparison(r, { ...cal, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K: c.K, piNS: D.piNS }, nMax);
    let stopped = false;
    for (const L of c.looks) { if (!stopped && signFlipNormal(caseDiffs(cases.slice(0, L))) <= P.alpha) stopped = true; }
    if (stopped) peekRej++;
    if (signFlipNormal(caseDiffs(cases)) <= P.alpha) fixedRej++;
  }
  results.parts.peek = { looks: c.looks, K: c.K, reps: c.reps, typeIWithPeeking: round(peekRej / c.reps, 3), typeIFixedHorizon: round(fixedRej / c.reps, 3), mcSE: round(se(P.alpha, c.reps), 3) };
  log('peek', JSON.stringify(results.parts.peek));
}

// ---------------- Part 6: differential not-scorable outcomes under the null ----------------
if (part === 'all' || part === 'missing') {
  const c = P.missing, r = rng(P.seed + 6), rows = [];
  const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: 0 });
  const scen = c.piDiff.map((piDiff) => ({ piDiff, piExtraB: 0 })).concat((c.piExtraB ?? []).map((piExtraB) => ({ piDiff: 0, piExtraB })));
  for (const { piDiff, piExtraB } of scen) {
    let rej = 0, guard = 0, bias = 0, nsA = 0, nsB = 0, zeroFillRej = 0;
    for (let rep = 0; rep < c.reps; rep++) {
      const cases = simComparison(r, { ...cal, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K: c.K, piNS: D.piNS, piDiff, piExtraB }, c.n);
      const d = caseDiffs(cases); bias += mean(d);
      if (signFlip(d, c.m, r) <= P.alpha) rej++;
      const g = cases.map((cs) => (cs.nsB - cs.nsA) / cs.K);
      if (signFlip(g, c.m, r) <= P.alpha) guard++;
      for (const cs of cases) { nsA += cs.nsA; nsB += cs.nsB; }
      // Zero-filling: count not-scorable trials as failures (the anti-pattern E1 F14 records).
      const zf = cases.map((cs) => ({ a: cs.a.concat(new Array(cs.nsA).fill(0)), b: cs.b.concat(new Array(cs.nsB).fill(0)) }));
      if (signFlip(caseDiffs(zf), c.m, r) <= P.alpha) zeroFillRej++;
    }
    const tot = c.reps * c.n * c.K;
    const row = { piDiff, piExtraB, n: c.n, K: c.K, reps: c.reps, meanEstimate: round(bias / c.reps, 4), typeIExcludeMissing: round(rej / c.reps, 3),
      typeIZeroFill: round(zeroFillRej / c.reps, 3), guardDetects: round(guard / c.reps, 3), nsRateA: round(nsA / tot, 3), nsRateB: round(nsB / tot, 3) };
    rows.push(row); log('missing', JSON.stringify(row));
  }
  results.parts.missing = rows;
}

// ---------------- Part 7: cost model for the S-d worked example ----------------
const LEVELS = ['L0-summarize', 'L1-evict', 'L2-clear-then-summarize', 'L3-provider-native', 'L4-state-off'];
function perTrial(model, trialCfg, level, priceOverride) {
  const price = priceOverride ?? P.cost.prices[model];
  const t = trajectory({ ...trialCfg, level });
  const { usd, compactionUsd } = priceTrial(t, price);
  const bound = noCeilingBound(trajectory({ ...trialCfg, steps: trialCfg.stepsCap, level }), price, trialCfg.stepsCap, trialCfg.maxOutputPerCall);
  const noCacheUsd = priceTrial({ ...t, cacheRead: 0, cacheWrite: 0, uncached: 0, summaryIn: 0, summaryOut: 0, output: 0 }, price).usd
    + ((t.cacheRead + t.cacheWrite) * Math.max(price.input, price.cacheWrite) + t.output * price.output + t.summaryIn * price.input + t.summaryOut * price.output) / 1e6;
  return { usd, noCacheUsd, compactionUsd, compactions: t.compactions, maxPrompt: t.maxPrompt, inputTokens: t.cacheRead + t.cacheWrite + t.summaryIn, cacheRead: t.cacheRead,
    outputTokens: t.output + t.summaryOut, noCeilingBound: bound };
}
if (part === 'all' || part === 'cost' || part === 'obligations') {
  const tc = P.cost.trial, rows = [];
  for (const model of Object.keys(P.cost.prices)) for (const level of LEVELS) {
    if (model === 'deepseek-v4-flash' && level === 'L3-provider-native') continue;
    // L2 and L3 are priced like L0 (one summariser or provider call per compaction); L4 drops ~2k state tokens, ignored.
    const pl = level === 'L1-evict' ? 'L1-evict' : 'L0';
    const x = perTrial(model, tc, pl);
    rows.push({ model, level, usd: round(x.usd, 4), noCacheUsd: round(x.noCacheUsd, 4), compactionUsd: round(x.compactionUsd, 4), compactions: x.compactions, maxPrompt: x.maxPrompt,
      inputTokens: x.inputTokens, cacheRead: x.cacheRead, outputTokens: x.outputTokens, noCeilingBoundUsd: round(x.noCeilingBound, 3) });
  }
  const arms = rows.length; // 14 arms (5 + 5 + 4)
  const meanArm = (model) => mean(rows.filter((x) => x.model === model).map((x) => x.usd));
  const designs = [];
  for (const n of [60, 100, 150, 200]) for (const K of [3, 5]) {
    let trials = 0, usd = 0;
    for (const model of Object.keys(P.cost.prices)) { const a = rows.filter((x) => x.model === model).length; trials += n * K * a; usd += n * K * a * meanArm(model); }
    designs.push({ n, K, arms, trials, expectedUsd: round(usd, 2), ceilingUsd: round(trials * (P.cost.costCeilingUsd + P.cost.overshootUsd), 2) });
  }
  const mid = perTrial('claude-haiku-5-5', tc, 'L0', P.cost.midTierSensitivity['claude-sonnet-5-5']);
  results.parts.cost = { trial: tc, costCeilingUsd: P.cost.costCeilingUsd, overshootUsd: P.cost.overshootUsd, rows, designs,
    midTierPerTrialUsd: round(mid.usd, 4), midTierNoCeilingBoundUsd: round(mid.noCeilingBound, 3) };
  log('cost', JSON.stringify(results.parts.cost));
}

// ---------------- Part 8: obligation designs (analytic n via Miller eq. 9; costs from the trial model) ----------------
if (part === 'all' || part === 'obligations') {
  const r = rng(P.seed + 8), tc = P.cost.trial;
  const short = { ...tc, steps: 25, stepsCap: 60, declaredWindow: 200000 };   // coding case without compaction pressure
  const long = { ...tc, steps: 80, stepsCap: 100, declaredWindow: 32000 };    // >= 4 compactions
  const usd = (cfg, level = 'L0') => perTrial('claude-haiku-5-5', cfg, level).usd;
  const designs = [
    { id: 'OBS-K1-001', family: 6, delta: 0.10, K: 3, arms: 9, cls: 'short', note: '3 strategies x 3 budget levels; 2 challengers x 3 levels' },
    { id: 'OBS-K3-002', family: 6, delta: 0.10, K: 3, arms: 9, cls: 'short', note: '3 edit variants x 3 models; 2 challengers x 3 models' },
    { id: 'OBS-K3-001', family: 12, delta: 0.10, K: 3, arms: 24, cls: 'short', note: '4 tool counts x deferral on/off x 3 models' },
    { id: 'OBS-K2-001', family: 8, delta: 0.15, K: 3, arms: 4, cls: 'probe', note: '2 chains (summarize, evict) x state block on/off = 4 arms; 4 seed types x 2 chains = 8 comparisons; seeds share trials' },
    { id: 'OBS-K4-008', family: 1, delta: 0.10, K: 3, arms: 2, cls: 'short', oneSided: true, note: 'non-inferiority, margin 0.10 (retire-if-no-worse)' },
    { id: 'OBS-K4-008@0.05', family: 1, delta: 0.05, K: 3, arms: 2, cls: 'short', oneSided: true, note: 'same, margin 0.05' },
  ];
  const rows = [];
  const cal = calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: 0.10 });
  // Smallest n (step 5) whose simulated power (case-level sign-flip, normal approximation, 1000 reps) reaches P.power.
  const simPower = (calD, K, n, test) => { let h = 0; const prm = { ...calD, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, K, piNS: D.piNS };
    for (let rep = 0; rep < 1000; rep++) { if (test(caseDiffs(simComparison(r, prm, n)))) h++; } return h / 1000; };
  const simN = (d) => {
    const calD = d.oneSided ? calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: 0 })
                            : calibrate(r, { p0: D.p0, sigmaCase: D.sigmaCase, sigmaInt: D.sigmaInt, delta: d.delta });
    const test = d.oneSided ? (x) => signFlipNormal(x, 'greater', -d.delta) <= P.alpha / d.family
                            : (x) => signFlipNormal(x) <= P.alpha / d.family && mean(x) > 0;
    let lo = 5, hi = 1000;
    while (hi - lo > 5) { const mid = Math.round((lo + hi) / 10) * 5; if (simPower(calD, d.K, mid, test) >= P.power) hi = mid; else lo = mid; }
    return hi;
  };
  for (const d of designs) {
    const a = d.oneSided ? 2 * P.alpha / d.family : P.alpha / d.family;   // one-sided alpha expressed as a two-sided level
    const nMiller = millerN(cal, d.K, d.delta, a, P.power);
    const n = simN(d);
    const per = d.cls === 'short' ? usd(short) : d.cls === 'long' ? usd(long) : usd(tc);
    rows.push({ ...d, alphaPerTest: round(d.oneSided ? P.alpha / d.family : P.alpha / d.family, 5), nMiller, nCases: n, trials: n * d.K * d.arms, perTrialUsd: round(per, 4), expectedUsd: round(n * d.K * d.arms * per, 2) });
  }
  // Small fixed-size designs whose cost is simple arithmetic (sizes justified in the note, section 8).
  const fixed = [
    { id: 'OBS-K1-005', trials: 2 * 30 * 4, per: usd(long), note: 'code-mode vs tool-loop, 30 long-context cases x K=4 (>= 59 trials per arm for a p95 bound)' },
    { id: 'OBS-K2-003', trials: 10 * 3 * 2 * 3, per: usd(long), note: '10 cases x 3 templates x cap on/off x K=3, >= 4 compactions each' },
    { id: 'OBS-S3-003', trials: 2 * 20 * 3, per: usd(short), note: 'coding@1 with vs without readonly-commands@1, 20 tasks x K=3' },
    { id: 'OBS-P12-004', trials: 2 * 10 * 3, per: usd(short), note: 'native vs hosted (same model), 10 cases x K=3; hosted overhead not priced' },
    { id: 'OBS-H1-001-cheap', trials: 2 * 2 * 10 * 2, per: usd(short), note: '2 participants x 2 tasks x N=10 x 2 cheap models' },
    { id: 'OBS-H1-001-mid', trials: 2 * 2 * 10, per: perTrial('claude-haiku-5-5', short, 'L0', P.cost.midTierSensitivity['claude-sonnet-5-5']).usd, note: '2 participants x 2 tasks x N=10 on one mid-tier model' },
    { id: 'OBS-K4-009', trials: 2 * 2 * 40 * 2, per: (2048 * 0.10 + 16 * 0.50) / 1e6, note: '2 routes x key on/off x 40 pairs x 2 requests; 2,048-token prefix, 16 output tokens (calls, not trials)' },
    { id: 'OBS-E2-001-pilot', trials: 30 * 2 * 14, per: 0.656 / 14, note: 'S-d pilot: 30 cases x K=2 x 14 arms at the mean arm cost' },
  ].map((f) => ({ ...f, per: round(f.per, 5), expectedUsd: round(f.trials * f.per, 2) }));
  const longTrial = perTrial('claude-haiku-5-5', long, 'L0');
  const shortTrial = perTrial('claude-haiku-5-5', short, 'L0');
  const midShort = perTrial('claude-haiku-5-5', short, 'L0', P.cost.midTierSensitivity['claude-sonnet-5-5']);
  results.parts.obligations = { rows, fixed, perTrialUsd: { short: round(shortTrial.usd, 4), long: round(longTrial.usd, 4), longCompactions: longTrial.compactions, probe: round(usd(tc), 4), midTierShort: round(midShort.usd, 4) },
    // Distribution-free one-sided 95% upper confidence bound on a p95 needs N with 1 - 0.95^N >= 0.95.
    p95UpperBoundMinN: Math.ceil(Math.log(0.05) / Math.log(0.95)),
    // Zero events in N trials: the one-sided 95% upper bound on the event rate is 1 - 0.05^(1/N) (about 3/N).
    zeroEventUpper95: Object.fromEntries([3, 10, 30, 60].map((N) => [N, round(1 - 0.05 ** (1 / N), 3)])) };
  log('obligations', JSON.stringify(results.parts.obligations));
}

results.finishedAt = new Date().toISOString();
results.elapsedSeconds = round((Date.now() - t0) / 1000, 1);
writeFileSync(join(outDir, `results-${part}.json`), JSON.stringify(results, null, 2));
log('wrote', join('out', `results-${part}.json`), 'in', results.elapsedSeconds, 's');
