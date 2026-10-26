// THROWAWAY spike code (I1). Model-free simulation of false-promotion and missed-improvement rates
// for five promotion gates. Node built-ins only; no network; no model calls; writes raw output to out/.
//
// Data-generating model (paired, replicated, binary trials; the same family E2's sheet uses, re-implemented here):
//   y_ijk ~ Bernoulli( expit( beta + a_i + tau_j + u_ij + boost_ij ) )
//   a_i   ~ N(0, sigmaCase^2)              case difficulty, shared by every arm on case i
//   u_ij  ~ N(0, sigmaInt^2 / 2)           case-by-arm interaction, FIXED per (case, arm): it persists across reruns
//   tau_j                                  the arm's generalisable logit shift (0 for the incumbent)
//   boost_ij                               an overfit arm's extra logit shift on the dev cases it was tuned on
// Each trial is not-scorable with probability notScorableRate (missing completely at random) and is excluded.
//
// Gates (the arm with index 1 is the "interesting" candidate in each scenario; index 0 is the incumbent):
//   naive      best of N by mean on dev (K = 1); promote if its mean exceeds the incumbent's (mean-delta > 0)
//   single     one candidate, one dev case, one trial per arm; promote if candidate passed and incumbent failed
//   devConfirm best of N screened on dev (K = 2); confirm on the SAME dev cases with fresh trials (K = 3); BETTER
//   holdout    best of N screened on dev (K = 2); confirm on FRESH holdout cases (K = 3); BETTER   (the I1 gate)
//   holdoutK1  as holdout with K = 1 on the holdout
// BETTER = case-level sign-flip permutation test, two-sided, p = (b + 1)/(m + 1) <= alpha, and a positive estimate.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(readFileSync(join(here, 'inputs', 'params.json'), 'utf8'));
const args = process.argv.slice(2);
const reps = Number(args[args.indexOf('--reps') + 1]) || P.reps;
const seedArg = args.includes('--seed') ? Number(args[args.indexOf('--seed') + 1]) : P.seed;

// ---- PRNG (mulberry32) with Box-Muller normals ----
function rng(seed) {
  let s = seed >>> 0, spare = null;
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = () => { if (spare !== null) { const v = spare; spare = null; return v; }
    let a = 0; while (a === 0) a = u(); const b = u(); const r = Math.sqrt(-2 * Math.log(a));
    spare = r * Math.sin(2 * Math.PI * b); return r * Math.cos(2 * Math.PI * b); };
  return { u, normal };
}
const expit = (x) => 1 / (1 + Math.exp(-x));

// ---- calibrate a logit shift tau to a target average probability difference ----
function avgDiff(tau, r, M) {
  const { baselineLogit: b, sigmaCase: sc, sigmaInt: si } = P.model; const s = si / Math.SQRT2;
  let acc = 0; for (let i = 0; i < M; i++) { const a = r.normal() * sc;
    acc += expit(b + a + tau + r.normal() * s) - expit(b + a + r.normal() * s); }
  return acc / M;
}
function calibrate(target) {
  if (target === 0) return 0;
  let lo = -4, hi = 4;
  for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; const d = avgDiff(mid, rng(12345), 400000);
    if (d < target) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

// ---- a case population with persistent per-(case, arm) interactions ----
function makeCases(r, n, arms) {
  const s = P.model.sigmaInt / Math.SQRT2;
  const cases = new Array(n);
  for (let i = 0; i < n; i++) { const u = new Float64Array(arms); for (let j = 0; j < arms; j++) u[j] = r.normal() * s;
    cases[i] = { a: r.normal() * P.model.sigmaCase, u, boost: new Float64Array(arms) }; }
  return cases;
}
// Per-case mean over scored replicates for one arm; NaN when no replicate is scored.
function caseMeans(r, cases, arm, tau, K) {
  const out = new Float64Array(cases.length);
  for (let i = 0; i < cases.length; i++) { const c = cases[i]; let sum = 0, n = 0;
    const p = expit(P.model.baselineLogit + c.a + tau + c.u[arm] + c.boost[arm]);
    for (let k = 0; k < K; k++) { if (r.u() < P.model.notScorableRate) continue; sum += r.u() < p ? 1 : 0; n++; }
    out[i] = n ? sum / n : NaN; }
  return out;
}
function pairedDiffs(mB, mA) { const d = []; for (let i = 0; i < mA.length; i++)
  if (!Number.isNaN(mA[i]) && !Number.isNaN(mB[i])) d.push(mB[i] - mA[i]); return d; }
function signFlip(r, d, m) {
  const tObs = Math.abs(d.reduce((x, y) => x + y, 0)); let b = 0;
  for (let p = 0; p < m; p++) { let t = 0; for (let i = 0; i < d.length; i++) t += r.u() < 0.5 ? d[i] : -d[i];
    if (Math.abs(t) >= tObs - 1e-12) b++; }
  return (b + 1) / (m + 1);
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const better = (r, d) => d.length > 0 && mean(d) > 0 && signFlip(r, d, P.permutations) <= P.alpha;

// ---- one replicate experiment of one scenario: returns the decision of every gate ----
function scenarioTaus(name, tauImp, tauHarm) {
  const N = P.candidates, taus = new Float64Array(N + 1);          // index 0 = incumbent
  if (name === 'improvement') taus[1] = tauImp;
  if (name === 'harm') for (let j = 1; j <= N; j++) taus[j] = tauHarm;
  return taus;
}
function screen(r, cases, taus, K) {     // best of N by mean paired difference against the incumbent
  const inc = caseMeans(r, cases, 0, taus[0], K); let best = -1, bestEst = -Infinity;
  for (let j = 1; j < taus.length; j++) { const d = pairedDiffs(caseMeans(r, cases, j, taus[j], K), inc);
    const e = d.length ? mean(d) : -Infinity; if (e > bestEst) { bestEst = e; best = j; } }
  return { best, bestEst };
}
function oneRep(r, name, tauImp, tauHarm) {
  const N = P.candidates, arms = N + 1, taus = scenarioTaus(name, tauImp, tauHarm);
  const dev = makeCases(r, P.dev.cases, arms);
  if (name === 'overfit') { const k = Math.round(P.effects.overfitDevShare * dev.length);   // tuned on half the dev cases
    for (let i = 0; i < k; i++) dev[i].boost[1] = P.effects.overfitDevLogit; }
  const res = {};
  // naive: best of N by mean on dev with K = 1, promote if mean > incumbent
  { const s = screen(r, dev, taus, P.naive.K); res.naive = { promoted: s.bestEst > 0 ? s.best : 0, trials: arms * dev.length * P.naive.K }; }
  // single: candidate 1 only, one random dev case, one trial per arm
  { const c = dev[Math.floor(r.u() * dev.length)];
    const yc = r.u() < expit(P.model.baselineLogit + c.a + taus[1] + c.u[1] + c.boost[1]) ? 1 : 0;
    const yi = r.u() < expit(P.model.baselineLogit + c.a + taus[0] + c.u[0]) ? 1 : 0;
    res.single = { promoted: yc > yi ? 1 : 0, trials: 2 }; }
  // screening shared by the three confirmatory gates
  const s = screen(r, dev, taus, P.dev.K); const screenTrials = arms * dev.length * P.dev.K;
  // devConfirm: same dev cases, fresh trials
  { const d = pairedDiffs(caseMeans(r, dev, s.best, taus[s.best], P.devConfirm.K), caseMeans(r, dev, 0, 0, P.devConfirm.K));
    res.devConfirm = { promoted: better(r, d) ? s.best : 0, trials: screenTrials + 2 * dev.length * P.devConfirm.K }; }
  // holdout (I1): fresh cases, the overfit boost does not exist there
  for (const [key, cfg] of [['holdout', P.holdout], ['holdoutK1', P.holdoutK1]]) {
    const hold = makeCases(r, cfg.cases, arms);
    const d = pairedDiffs(caseMeans(r, hold, s.best, taus[s.best], cfg.K), caseMeans(r, hold, 0, 0, cfg.K));
    res[key] = { promoted: better(r, d) ? s.best : 0, trials: screenTrials + 2 * hold.length * cfg.K }; }
  res.screenPick = s.best;
  return res;
}

// ---- run ----
const started = new Date().toISOString();
const tauImp = calibrate(P.effects.improvementDelta), tauHarm = calibrate(P.effects.harmDelta);
const gates = ['naive', 'single', 'devConfirm', 'holdout', 'holdoutK1'];
const rows = [];
let seedOffset = 0;
for (const name of P.scenarios) {
  const r = rng(seedArg + 7919 * (++seedOffset));
  const agg = Object.fromEntries(gates.map((g) => [g, { any: 0, target: 0, trials: 0 }])); let pick1 = 0;
  for (let rep = 0; rep < reps; rep++) { const res = oneRep(r, name, tauImp, tauHarm); if (res.screenPick === 1) pick1++;
    for (const g of gates) { const p = res[g].promoted; if (p) agg[g].any++; if (p === 1) agg[g].target++; agg[g].trials += res[g].trials; } }
  for (const g of gates) { const any = agg[g].any / reps, target = agg[g].target / reps;
    rows.push({ scenario: name, gate: g, reps, promoteAny: any, promoteAnySE: Math.sqrt(any * (1 - any) / reps),
      promoteCandidate1: target, promoteCandidate1SE: Math.sqrt(target * (1 - target) / reps), meanTrials: agg[g].trials / reps, screenPicksCandidate1: pick1 / reps }); }
}
const finished = new Date().toISOString();
const out = { spike: 'I1-gate-sim', started, finished, node: process.version, seed: seedArg, reps,
  calibration: { tauImprovement: tauImp, avgDiffImprovement: avgDiff(tauImp, rng(999), 400000), tauHarm, avgDiffHarm: avgDiff(tauHarm, rng(998), 400000) },
  params: P, rows };
mkdirSync(join(here, 'out'), { recursive: true });
const file = join(here, 'out', `gate-sim-seed${seedArg}-reps${reps}.json`);
writeFileSync(file, JSON.stringify(out, null, 2));
console.log(`started ${started} finished ${finished} node ${process.version} seed ${seedArg} reps ${reps}`);
console.log(`calibration: tau(+${P.effects.improvementDelta}) = ${tauImp.toFixed(4)} (avg diff ${out.calibration.avgDiffImprovement.toFixed(4)}); tau(${P.effects.harmDelta}) = ${tauHarm.toFixed(4)} (avg diff ${out.calibration.avgDiffHarm.toFixed(4)})`);
console.log('scenario      gate        P(promote any)   P(promote cand.1)   mean trials   P(screen picks cand.1)');
for (const r of rows) console.log(`${r.scenario.padEnd(13)} ${r.gate.padEnd(11)} ${r.promoteAny.toFixed(3)} ±${r.promoteAnySE.toFixed(3)}    ${r.promoteCandidate1.toFixed(3)} ±${r.promoteCandidate1SE.toFixed(3)}      ${r.meanTrials.toFixed(0)}        ${r.screenPicksCandidate1.toFixed(3)}`);
console.log(`raw: ${file}`);
