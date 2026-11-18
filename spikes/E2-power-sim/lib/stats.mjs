// THROWAWAY spike code (E2). Model-free statistics helpers. No dependencies.

// mulberry32: small seeded PRNG, deterministic across runs.
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare = null;
  next.normal = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0, v = 0;
    while (u === 0) u = next();
    v = next();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
  return next;
}

export const expit = (x) => 1 / (1 + Math.exp(-x));

// Standard normal CDF (Abramowitz-Stegun 26.2.17 style via erf approximation).
export function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp(-z * z / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
// Inverse normal CDF (Acklam's rational approximation).
export function qnorm(p) {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425, ph = 1 - pl;
  let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p <= ph) { q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

// ---- Tests on paired, clustered data ----
// cases: array of { a: number[] (scored outcomes arm A), b: number[] (scored outcomes arm B) }
// Cases lacking a scored trial in either arm are dropped (counted by the caller).
export function caseDiffs(cases) {
  const d = [];
  for (const c of cases) if (c.a.length > 0 && c.b.length > 0) d.push(mean(c.b) - mean(c.a));
  return d;
}

// Case-level (cluster) sign-flip permutation test, Monte Carlo with m flips.
// Returns p-values with the Phipson-Smyth (b+1)/(m+1) form.
// side: 'two' | 'greater' (H1: mean > shift) | 'less' (H1: mean < shift)
export function signFlip(d, m, r, side = 'two', shift = 0) {
  const x = d.map((v) => v - shift);
  const n = x.length;
  if (n === 0) return 1;
  let tobs = 0; for (const v of x) tobs += v;
  let b = 0;
  for (let j = 0; j < m; j++) {
    let t = 0;
    for (let i = 0; i < n; i++) t += r() < 0.5 ? x[i] : -x[i];
    if (side === 'two') { if (Math.abs(t) >= Math.abs(tobs) - 1e-12) b++; }
    else if (side === 'greater') { if (t >= tobs - 1e-12) b++; }
    else { if (t <= tobs + 1e-12) b++; }
  }
  return (b + 1) / (m + 1);
}
// Normal approximation to the sign-flip distribution: conditional variance of sum(+-x_i) is sum(x_i^2).
export function signFlipNormal(d, side = 'two', shift = 0) {
  const x = d.map((v) => v - shift);
  let s = 0, s2 = 0; for (const v of x) { s += v; s2 += v * v; }
  if (s2 === 0) return 1;
  const z = s / Math.sqrt(s2);
  if (side === 'two') return 2 * (1 - phi(Math.abs(z)));
  if (side === 'greater') return 1 - phi(z);
  return phi(z);
}

// Within-case (stratified) trial-label permutation: permute arm labels among the trials of each case.
// Statistic: sum over cases of (mean_b - mean_a). Tests the sharp null (labels exchangeable within case).
export function withinCasePerm(cases, m, r) {
  const used = cases.filter((c) => c.a.length > 0 && c.b.length > 0);
  const stat = (arr) => arr.reduce((s, c) => s + (mean(c.b) - mean(c.a)), 0);
  const tobs = stat(used);
  // Binary outcomes: permuting labels within a case is a hypergeometric draw of successes into arm B.
  const pools = used.map((c) => ({ na: c.a.length, nb: c.b.length, s: c.a.reduce((x, y) => x + y, 0) + c.b.reduce((x, y) => x + y, 0) }));
  let b = 0;
  for (let j = 0; j < m; j++) {
    let t = 0;
    for (const p of pools) {
      let rs = p.s, rn = p.na + p.nb, cnt = 0;
      for (let q = 0; q < p.nb; q++) { if (r() < rs / rn) { cnt++; rs--; } rn--; }
      t += cnt / p.nb - (p.s - cnt) / p.na;
    }
    if (Math.abs(t) >= Math.abs(tobs) - 1e-12) b++;
  }
  return (b + 1) / (m + 1);
}

// Pooled two-proportion z-test that treats every trial as independent (the naive analysis).
export function pooledZ(cases) {
  let na = 0, sa = 0, nb = 0, sb = 0;
  for (const c of cases) { na += c.a.length; sb += c.b.reduce((s, x) => s + x, 0); sa += c.a.reduce((s, x) => s + x, 0); nb += c.b.length; }
  const pa = sa / na, pb = sb / nb, p = (sa + sb) / (na + nb);
  const se = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb));
  if (se === 0) return 1;
  return 2 * (1 - phi(Math.abs((pb - pa) / se)));
}

// Paired CLT test on case means (Miller 2024 eq. 7), normal reference.
export function pairedCLT(d) {
  const n = d.length; if (n < 2) return 1;
  const m = mean(d); const v = d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1);
  if (v === 0) return m === 0 ? 1 : 0;
  return 2 * (1 - phi(Math.abs(m / Math.sqrt(v / n))));
}

// Holm step-down adjusted p-values (strong FWER control under arbitrary dependence).
export function holm(ps) {
  const idx = ps.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]);
  const m = ps.length; const adj = new Array(m); let run = 0;
  idx.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (m - k) * p)); adj[i] = run; });
  return adj;
}

// Four-outcome verdict from adjusted p-values (difference test two-sided; TOST = max of two one-sided).
export function verdict({ pDiffAdj, pTostAdj, estimate, alpha }) {
  if (pTostAdj <= alpha) return 'EQUIVALENT';
  if (pDiffAdj <= alpha) return estimate > 0 ? 'BETTER' : 'WORSE';
  return 'INCONCLUSIVE';
}
