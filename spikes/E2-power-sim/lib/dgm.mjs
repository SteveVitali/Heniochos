// THROWAWAY spike code (E2). Data-generating model for paired, replicated, binary trial outcomes.
//
// For case i and arm g in {A (incumbent), B (challenger)}, replicate k:
//   y_igk ~ Bernoulli( expit( beta + a_i + tau*[g=B] + u_ig ) )
//   a_i  ~ N(0, sigmaCase^2)              case difficulty, shared by both arms (removed by pairing)
//   u_ig ~ N(0, sigmaInt^2 / 2) iid       case-by-arm interaction; Var(u_iB - u_iA) = sigmaInt^2
// Each trial is independently not-scorable with probability piNS (missing completely at random).
// Optional differential missingness: in arm B a failed trial (y = 0) is additionally not-scorable with
// probability piDiff (an instrument failure that depends on the outcome), and any trial in arm B is
// additionally not-scorable with probability piExtraB (more instrument failures in one arm, outcome-independent).
import { expit } from './stats.mjs';

function draws(r, N, sigmaCase, sigmaInt) {
  const out = new Array(N);
  const s = sigmaInt / Math.SQRT2;
  for (let j = 0; j < N; j++) out[j] = { a: r.normal() * sigmaCase, uA: r.normal() * s, uB: r.normal() * s };
  return out;
}
function bisect(f, lo, hi, it = 60) {
  for (let i = 0; i < it; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

// Calibrate beta (baseline p0 on the probability scale) and tau (absolute effect delta at the population level).
export function calibrate(r, { p0, sigmaCase, sigmaInt, delta, N = 40000 }) {
  const D = draws(r, N, sigmaCase, sigmaInt);
  const pA = (beta) => D.reduce((s, d) => s + expit(beta + d.a + d.uA), 0) / N;
  const beta = bisect((b) => pA(b) - p0, -10, 10);
  let tau = 0;
  if (delta !== 0) {
    const eff = (t) => D.reduce((s, d) => s + expit(beta + d.a + t + d.uB) - expit(beta + d.a + d.uA), 0) / N;
    tau = bisect((t) => eff(t) - delta, -10, 10);
  }
  // Variance components for Miller (2024) eq. 9: omega^2 = Var(x_B - x_A); sigma_g^2 = E[x_g (1 - x_g)].
  let sd = 0, sd2 = 0, sA = 0, sB = 0, vx = 0, mx = 0;
  for (const d of D) {
    const xA = expit(beta + d.a + d.uA), xB = expit(beta + d.a + tau + d.uB);
    const diff = xB - xA; sd += diff; sd2 += diff * diff; sA += xA * (1 - xA); sB += xB * (1 - xB); mx += xA; vx += xA * xA;
  }
  const md = sd / N;
  return {
    beta, tau,
    omega2: sd2 / N - md * md,
    sigmaA2: sA / N, sigmaB2: sB / N,
    varXA: vx / N - (mx / N) ** 2,
    realisedDelta: md,
  };
}

// One case: returns scored outcomes per arm and not-scorable counts.
export function simCase(r, { beta, tau, sigmaCase, sigmaInt, K, piNS = 0, piDiff = 0, piExtraB = 0 }) {
  const a = r.normal() * sigmaCase;
  const s = sigmaInt / Math.SQRT2;
  const xA = expit(beta + a + r.normal() * s);
  const xB = expit(beta + a + tau + r.normal() * s);
  const out = { a: [], b: [], nsA: 0, nsB: 0, K };
  for (let k = 0; k < K; k++) {
    const yA = r() < xA ? 1 : 0;
    if (r() < piNS) out.nsA++; else out.a.push(yA);
    const yB = r() < xB ? 1 : 0;
    if (r() < piNS || r() < piExtraB || (yB === 0 && r() < piDiff)) out.nsB++; else out.b.push(yB);
  }
  return out;
}

export function simComparison(r, params, n) {
  const cases = new Array(n);
  for (let i = 0; i < n; i++) cases[i] = simCase(r, params);
  return cases;
}
