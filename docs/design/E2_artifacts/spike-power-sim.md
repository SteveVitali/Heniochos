# Spike measurement sheet — E2 / power-sim

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `E2` / `power-sim` |
| Question answered (one sentence) | Under declared assumptions about paired, replicated agent trials, which tests keep their error rate, how much power does the experiment engine's analysis have, and what does the S-d compaction comparison across three models cost at list prices? |
| Claim type | mechanism (error rates of the analysis under a stated model) and cost (list-price arithmetic); no performance claim about any agent |
| Spike code | `spikes/E2-power-sim/` at commit: uncommitted WIP (file sha256 in §5) |
| Author / session | E2 worker (fresh context) |
| Started / finished | 2026-10-23T00:07:57Z (tree created) / 2026-10-23T00:34:26Z (canonical run completed) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | Linux 6.18.44-fc-v140 x86_64, Ubuntu 24.04.5 LTS (cloud container) |
| CPU / RAM | Intel Xeon @ 2.80 GHz, 4 cores; 16,872,808,448 bytes RAM |
| Runtime versions | Node v22.22.0 |
| Dependency versions | none (no `dependencies`; no lockfile) |
| Remote services | none |
| Credentials used | none (`provided`: not applicable) |
| Network conditions | not used |

## 3. Budget pre-flight

n/a (local only, $0; no model, provider or participant call).

## 4. Commands

```sh
# from the repo root
node spikes/E2-power-sim/run.mjs --part all   # canonical run: 2026-10-23T00:31:37Z – 00:34:26Z, 169.1 s
```

Run history (all with the same seeds):
1. 2026-10-23T00:12:50Z–00:15:04Z, `--part all`, first version of the code (no outcome-independent missingness scenario; cost ceiling USD 0.15). Kept as `out/results-all.first-run.json`; its type I and peeking figures are quoted as an independent random stream (the later code consumes one extra random draw per trial, so the streams differ).
2. 2026-10-23T00:15:56Z–00:18:44Z, `--part all`, final statistics code; superseded by run 4 (identical statistics; cost ceiling 0.15).
3. 2026-10-23T00:19:42Z–00:19:52Z, `--part family` with the n = 100, K = 6 alternative added.
4. **2026-10-23T00:31:37Z–00:34:26Z, `--part all`, canonical** (final code and parameters; cost ceiling USD 0.25). Every number in §6 and in the note comes from this run unless marked "first run". Runs 2 and 3 reproduced the same statistics figures exactly.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Parameters and list prices | `spikes/E2-power-sim/inputs/params.json` | `0784ed6671eb4937e79b2a287b8e949b327672c06889775dfa08d49b9d9ff3fc` | every assumption; seed 20261023 |
| Entry point | `spikes/E2-power-sim/run.mjs` | `5fabfab130e80b0492db0a010f0023f45ea391786a307c392effb5c3e013abc0` | |
| Statistics | `spikes/E2-power-sim/lib/stats.mjs` | `8880bb339db73358bae52856eb70cdd448cfe654894d828cee2e57ab4601af7e` | sign-flip with (b+1)/(m+1); hypergeometric trial-label permutation; Holm; verdict |
| Data-generating model | `spikes/E2-power-sim/lib/dgm.mjs` | `8d8c710fa7ce09f47c9a6767b92b4cfa3236953cb6fd7c6eb6e8021faa03ee2d` | logit-normal case difficulty and case-by-arm interaction; missingness |
| Cost model | `spikes/E2-power-sim/lib/cost.mjs` | `bd717aacc22a39800192df844edfd480161422bacde49ab554a6f5527a8e8e91` | per-step trajectory with compaction and caching |
| Price sources | Anthropic `pricing.md`, OpenAI pricing page, OpenRouter endpoints JSON, all fetched 2026-10-23T00:03:50Z | SRC-E2-009 … 011 | copies in `docs/planning/work/E2/fetched/` |

**Model.** For case i, arm g ∈ {A, B}, replicate k: y ~ Bernoulli(expit(β + a_i + τ·[g = B] + u_ig)), a_i ~ N(0, σ_case²), u_ig ~ N(0, σ_int²/2) independently (so the case-level arm difference has interaction variance σ_int² on the logit scale). β is calibrated so the incumbent's mean success is p₀; τ so the population difference is δ (40,000 Monte Carlo draws; 20,000 in the family part). Each trial is independently not-scorable with probability 0.05; variants add outcome-dependent or outcome-independent extra missingness in arm B. Defaults: p₀ = 0.5, σ_case = 1.5, σ_int = 0.5.

**Tests.** Case sign-flip on per-case mean differences (exact Monte Carlo with (b+1)/(m+1), or its normal reference z = Σd/√Σd²); paired CLT on case differences (Miller eq. 7); trial-label permutation within each case (hypergeometric for binary outcomes); pooled two-proportion z-test over all trials. Family: Holm on the difference p-values and separately on TOST p-values (max of two shifted one-sided sign-flips, margin 0.10); verdict as note §5.7 rules 1–3.

**Token model (per trial).** 45 steps; stable prefix 8,000 tokens; context growth 1,500 tokens per step; 500 output tokens per step; declared window 64,000 tokens, trigger 0.8 (51,200), target 0.45 (28,800); summariser input = covered context plus a 1,500-token template, output 2,000 tokens; caching: each request reads the previous request as a cached prefix and writes only the new tokens, and a compaction rewrites history (only the stable prefix stays cached). Eviction (L1) makes no summariser call. L2, L3 and L4 are priced like L0. Prices (USD per million tokens): Claude Haiku 5.5 input 0.10, cache write 0.125, cache read 0.01, output 0.50; `gpt-6-luna` input 0.10, cache write 0.125, cached input 0.01, output 0.50; DeepSeek V4 Flash at DeepInfra input 0.09, cache read 0.018, output 0.18 (write = input). Mid-tier sensitivity: Claude Sonnet 5.5 input 2.00, cache write 2.50, cache read 0.10, output 10.00. Cost ceiling USD 0.25 per trial plus USD 0.01 declared overshoot.

## 6. Raw results

Raw output: `spikes/E2-power-sim/out/results-all.json` sha256 `774f3827a8dec1611a7bdf7ba003e84e266dcf2ce405d27b7ff990c7bedaeea4`; log `out/run-all-final.log` sha256 `2832d31cdf0e479e3ac18b92fbc229c9955b0f58403ee48d3cda55621a40739a`; first run `out/results-all.first-run.json` sha256 `34120558fd07b30b5b63573decae70e293c36850e8edb3b817c8c4b13ba1b094`.

### 6.1 Type I (null, n = 60, 1,000 experiments per row, MC SE 0.007)

| Interaction spread σ_int | K | Case sign-flip (exact, m = 999) | Case sign-flip (normal ref.) | Paired CLT | Trial-label permutation within case (m = 999) | Pooled two-proportion z |
|---|---|---|---|---|---|---|
| 0 | 1 | 0.030 | 0.055 | 0.058 | 0.031 | 0.024 |
| 0 | 3 | 0.048 | 0.056 | 0.061 | 0.045 | 0.025 |
| 0 | 5 | 0.051 | 0.055 | 0.060 | 0.053 | 0.020 |
| 0.5 | 1 | 0.025 | 0.041 | 0.041 | 0.022 | 0.018 |
| 0.5 | 3 | 0.036 | 0.050 | 0.051 | 0.049 | 0.021 |
| 0.5 | 5 | 0.056 | 0.054 | 0.060 | 0.068 | 0.033 |
| 1 | 1 | 0.025 | 0.055 | 0.056 | 0.025 | 0.022 |
| 1 | 3 | 0.055 | 0.066 | 0.071 | 0.085 | 0.047 |
| 1 | 5 | 0.043 | 0.045 | 0.049 | 0.089 | 0.050 |

### 6.2 Power grid (one comparison at α/11 = 0.00455, normal-reference sign-flip, 2,000 experiments per row; analytic eq. 9 power and required n)

| δ | n | K | Simulated power | MC SE | Analytic power | Eq. 9 n for 0.8 | ω² | σ_A² |
|---|---|---|---|---|---|---|---|---|
| 0.05 | 30 | 1 | 0.002 | 0.001 | 0.008 | 2037 | 0.0091 | 0.175 |
| 0.05 | 30 | 2 | 0.007 | 0.002 | 0.013 | 1044 | 0.0091 | 0.175 |
| 0.05 | 30 | 3 | 0.012 | 0.002 | 0.019 | 712 | 0.0091 | 0.175 |
| 0.05 | 30 | 5 | 0.016 | 0.003 | 0.030 | 447 | 0.0091 | 0.175 |
| 0.05 | 60 | 1 | 0.009 | 0.002 | 0.014 | 2037 | 0.0091 | 0.175 |
| 0.05 | 60 | 2 | 0.020 | 0.003 | 0.025 | 1044 | 0.0091 | 0.175 |
| 0.05 | 60 | 3 | 0.026 | 0.004 | 0.038 | 712 | 0.0091 | 0.175 |
| 0.05 | 60 | 5 | 0.042 | 0.004 | 0.068 | 447 | 0.0091 | 0.175 |
| 0.05 | 100 | 1 | 0.020 | 0.003 | 0.022 | 2037 | 0.0091 | 0.175 |
| 0.05 | 100 | 2 | 0.037 | 0.004 | 0.045 | 1044 | 0.0091 | 0.175 |
| 0.05 | 100 | 3 | 0.061 | 0.005 | 0.072 | 712 | 0.0091 | 0.175 |
| 0.05 | 100 | 5 | 0.124 | 0.007 | 0.136 | 447 | 0.0091 | 0.175 |
| 0.05 | 150 | 1 | 0.020 | 0.003 | 0.033 | 2037 | 0.0091 | 0.175 |
| 0.05 | 150 | 2 | 0.066 | 0.006 | 0.075 | 1044 | 0.0091 | 0.175 |
| 0.05 | 150 | 3 | 0.112 | 0.007 | 0.125 | 712 | 0.0091 | 0.175 |
| 0.05 | 150 | 5 | 0.203 | 0.009 | 0.240 | 447 | 0.0091 | 0.175 |
| 0.05 | 200 | 1 | 0.030 | 0.004 | 0.046 | 2037 | 0.0091 | 0.175 |
| 0.05 | 200 | 2 | 0.096 | 0.007 | 0.110 | 1044 | 0.0091 | 0.175 |
| 0.05 | 200 | 3 | 0.162 | 0.008 | 0.187 | 712 | 0.0091 | 0.175 |
| 0.05 | 200 | 5 | 0.316 | 0.010 | 0.353 | 447 | 0.0091 | 0.175 |
| 0.1 | 30 | 1 | 0.014 | 0.003 | 0.026 | 503 | 0.0098 | 0.1744 |
| 0.1 | 30 | 2 | 0.031 | 0.004 | 0.057 | 258 | 0.0098 | 0.1744 |
| 0.1 | 30 | 3 | 0.045 | 0.005 | 0.093 | 177 | 0.0098 | 0.1744 |
| 0.1 | 30 | 5 | 0.114 | 0.007 | 0.177 | 112 | 0.0098 | 0.1744 |
| 0.1 | 60 | 1 | 0.047 | 0.005 | 0.059 | 503 | 0.0098 | 0.1744 |
| 0.1 | 60 | 2 | 0.112 | 0.007 | 0.144 | 258 | 0.0098 | 0.1744 |
| 0.1 | 60 | 3 | 0.184 | 0.009 | 0.245 | 177 | 0.0098 | 0.1744 |
| 0.1 | 60 | 5 | 0.379 | 0.011 | 0.447 | 112 | 0.0098 | 0.1744 |
| 0.1 | 100 | 1 | 0.094 | 0.007 | 0.116 | 503 | 0.0098 | 0.1744 |
| 0.1 | 100 | 2 | 0.245 | 0.010 | 0.293 | 258 | 0.0098 | 0.1744 |
| 0.1 | 100 | 3 | 0.415 | 0.011 | 0.474 | 177 | 0.0098 | 0.1744 |
| 0.1 | 100 | 5 | 0.700 | 0.010 | 0.743 | 112 | 0.0098 | 0.1744 |
| 0.1 | 150 | 1 | 0.176 | 0.009 | 0.204 | 503 | 0.0098 | 0.1744 |
| 0.1 | 150 | 2 | 0.434 | 0.011 | 0.488 | 258 | 0.0098 | 0.1744 |
| 0.1 | 150 | 3 | 0.643 | 0.011 | 0.711 | 177 | 0.0098 | 0.1744 |
| 0.1 | 150 | 5 | 0.913 | 0.006 | 0.925 | 112 | 0.0098 | 0.1744 |
| 0.1 | 200 | 1 | 0.281 | 0.010 | 0.303 | 503 | 0.0098 | 0.1744 |
| 0.1 | 200 | 2 | 0.605 | 0.011 | 0.657 | 258 | 0.0098 | 0.1744 |
| 0.1 | 200 | 3 | 0.836 | 0.008 | 0.860 | 177 | 0.0098 | 0.1744 |
| 0.1 | 200 | 5 | 0.976 | 0.003 | 0.982 | 112 | 0.0098 | 0.1744 |
| 0.15 | 30 | 1 | 0.039 | 0.004 | 0.070 | 220 | 0.0114 | 0.1743 |
| 0.15 | 30 | 2 | 0.095 | 0.007 | 0.173 | 113 | 0.0114 | 0.1743 |
| 0.15 | 30 | 3 | 0.186 | 0.009 | 0.291 | 78 | 0.0114 | 0.1743 |
| 0.15 | 30 | 5 | 0.384 | 0.011 | 0.513 | 50 | 0.0114 | 0.1743 |
| 0.15 | 60 | 1 | 0.129 | 0.007 | 0.181 | 220 | 0.0114 | 0.1743 |
| 0.15 | 60 | 2 | 0.337 | 0.011 | 0.438 | 113 | 0.0114 | 0.1743 |
| 0.15 | 60 | 3 | 0.560 | 0.011 | 0.655 | 78 | 0.0114 | 0.1743 |
| 0.15 | 60 | 5 | 0.840 | 0.008 | 0.889 | 50 | 0.0114 | 0.1743 |
| 0.15 | 100 | 1 | 0.308 | 0.010 | 0.362 | 220 | 0.0114 | 0.1743 |
| 0.15 | 100 | 2 | 0.681 | 0.010 | 0.734 | 113 | 0.0114 | 0.1743 |
| 0.15 | 100 | 3 | 0.878 | 0.007 | 0.910 | 78 | 0.0114 | 0.1743 |
| 0.15 | 100 | 5 | 0.991 | 0.002 | 0.992 | 50 | 0.0114 | 0.1743 |
| 0.15 | 150 | 1 | 0.497 | 0.011 | 0.582 | 220 | 0.0114 | 0.1743 |
| 0.15 | 150 | 2 | 0.888 | 0.007 | 0.920 | 113 | 0.0114 | 0.1743 |
| 0.15 | 150 | 3 | 0.983 | 0.003 | 0.989 | 78 | 0.0114 | 0.1743 |
| 0.15 | 150 | 5 | 1.000 | 0.000 | 1.000 | 50 | 0.0114 | 0.1743 |
| 0.15 | 200 | 1 | 0.712 | 0.010 | 0.751 | 220 | 0.0114 | 0.1743 |
| 0.15 | 200 | 2 | 0.973 | 0.004 | 0.980 | 113 | 0.0114 | 0.1743 |
| 0.15 | 200 | 3 | 0.998 | 0.001 | 0.999 | 78 | 0.0114 | 0.1743 |
| 0.15 | 200 | 5 | 1.000 | 0.000 | 1.000 | 50 | 0.0114 | 0.1743 |

### 6.2b Sensitivity of eq. 9 n (δ = 0.10, α/11, power 0.8)

| σ_case | σ_int | p₀ | ω² | σ_A² | Var(x_A) | n at K = 1 | K = 3 | K = 5 |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.25 | 0.3 | 0.0032 | 0.176 | 0.034 | 538 | 183 | 112 |
| 1 | 0.25 | 0.5 | 0.0033 | 0.2053 | 0.0447 | 580 | 196 | 120 |
| 1 | 0.5 | 0.3 | 0.0102 | 0.1737 | 0.0363 | 540 | 190 | 119 |
| 1 | 0.5 | 0.5 | 0.011 | 0.2029 | 0.0471 | 584 | 205 | 129 |
| 1 | 1 | 0.3 | 0.035 | 0.1654 | 0.0446 | 549 | 215 | 148 |
| 1 | 1 | 0.5 | 0.0393 | 0.193 | 0.057 | 593 | 234 | 162 |
| 1.5 | 0.25 | 0.3 | 0.0039 | 0.1518 | 0.0582 | 464 | 159 | 97 |
| 1.5 | 0.25 | 0.5 | 0.0036 | 0.1762 | 0.0738 | 499 | 170 | 104 |
| 1.5 | 0.5 | 0.3 | 0.0096 | 0.1513 | 0.0587 | 470 | 166 | 105 |
| 1.5 | 0.5 | 0.5 | 0.01 | 0.1746 | 0.0754 | 503 | 177 | 112 |
| 1.5 | 1 | 0.3 | 0.0301 | 0.1449 | 0.0651 | 479 | 187 | 129 |
| 1.5 | 1 | 0.5 | 0.0324 | 0.1684 | 0.0816 | 516 | 202 | 139 |
| 2 | 0.25 | 0.3 | 0.0049 | 0.1309 | 0.0791 | 402 | 139 | 86 |
| 2 | 0.25 | 0.5 | 0.0044 | 0.1506 | 0.0994 | 429 | 147 | 91 |
| 2 | 0.5 | 0.3 | 0.0096 | 0.1299 | 0.0801 | 405 | 144 | 92 |
| 2 | 0.5 | 0.5 | 0.0096 | 0.1494 | 0.1006 | 433 | 153 | 97 |
| 2 | 1 | 0.3 | 0.0265 | 0.1268 | 0.0832 | 418 | 164 | 113 |
| 2 | 1 | 0.5 | 0.0285 | 0.1455 | 0.1045 | 447 | 175 | 121 |

### 6.3 Exact versus normal reference (same simulated data)

| n | K | δ | Experiments | m | Power (exact) | Power (normal) | Same decision |
|---|---|---|---|---|---|---|---|
| 60 | 3 | 0.1 | 400 | 1999 | 0.205 | 0.195 | 0.975 |
| 100 | 3 | 0.1 | 400 | 1999 | 0.410 | 0.413 | 0.943 |
| 150 | 3 | 0.1 | 400 | 1999 | 0.698 | 0.695 | 0.978 |

### 6.4 Family: n = 150, K = 3 (scenario; any wrong-direction verdict in the family: 0.021)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.005 | 0.003 | 0.516 | 0.476 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.1 | 0.720 | 0.000 | 0.004 | 0.276 |
| claude-haiku-5-5 | L3-provider-native | -0.1 | 0.000 | 0.731 | 0.003 | 0.266 |
| claude-haiku-5-5 | L4-state-off | -0.05 | 0.000 | 0.135 | 0.155 | 0.710 |
| gpt-6-luna | L1-evict | 0 | 0.004 | 0.002 | 0.502 | 0.492 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.004 | 0.003 | 0.522 | 0.471 |
| gpt-6-luna | L3-provider-native | -0.1 | 0.000 | 0.761 | 0.003 | 0.236 |
| gpt-6-luna | L4-state-off | -0.1 | 0.000 | 0.706 | 0.008 | 0.286 |
| deepseek-v4-flash | L1-evict | 0.05 | 0.135 | 0.000 | 0.172 | 0.693 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.1 | 0.701 | 0.000 | 0.006 | 0.293 |
| deepseek-v4-flash | L4-state-off | -0.05 | 0.000 | 0.146 | 0.194 | 0.660 |

### 6.4 Family: global null, n = 150, K = 3 (any BETTER or WORSE in the family: 0.048)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.002 | 0.004 | 0.759 | 0.235 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0 | 0.005 | 0.001 | 0.734 | 0.260 |
| claude-haiku-5-5 | L3-provider-native | 0 | 0.001 | 0.001 | 0.735 | 0.263 |
| claude-haiku-5-5 | L4-state-off | 0 | 0.003 | 0.005 | 0.746 | 0.246 |
| gpt-6-luna | L1-evict | 0 | 0.001 | 0.001 | 0.721 | 0.277 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.001 | 0.002 | 0.722 | 0.275 |
| gpt-6-luna | L3-provider-native | 0 | 0.002 | 0.002 | 0.731 | 0.265 |
| gpt-6-luna | L4-state-off | 0 | 0.004 | 0.001 | 0.706 | 0.289 |
| deepseek-v4-flash | L1-evict | 0 | 0.001 | 0.003 | 0.733 | 0.263 |
| deepseek-v4-flash | L2-clear-then-summarize | 0 | 0.003 | 0.001 | 0.749 | 0.247 |
| deepseek-v4-flash | L4-state-off | 0 | 0.001 | 0.003 | 0.738 | 0.258 |

### 6.4 Family: n = 200, K = 3 (scenario; any wrong-direction verdict: 0.021)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.004 | 0.004 | 0.821 | 0.171 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.1 | 0.871 | 0.000 | 0.005 | 0.124 |
| claude-haiku-5-5 | L3-provider-native | -0.1 | 0.000 | 0.896 | 0.005 | 0.099 |
| claude-haiku-5-5 | L4-state-off | -0.05 | 0.000 | 0.255 | 0.254 | 0.491 |
| gpt-6-luna | L1-evict | 0 | 0.002 | 0.003 | 0.801 | 0.194 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.005 | 0.003 | 0.788 | 0.204 |
| gpt-6-luna | L3-provider-native | -0.1 | 0.000 | 0.868 | 0.009 | 0.123 |
| gpt-6-luna | L4-state-off | -0.1 | 0.000 | 0.873 | 0.005 | 0.122 |
| deepseek-v4-flash | L1-evict | 0.05 | 0.219 | 0.000 | 0.309 | 0.472 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.1 | 0.894 | 0.000 | 0.007 | 0.099 |
| deepseek-v4-flash | L4-state-off | -0.05 | 0.000 | 0.255 | 0.295 | 0.450 |

### 6.4 Family: n = 150, K = 5 (scenario; any wrong-direction verdict: 0.025)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.001 | 0.003 | 0.922 | 0.074 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.1 | 0.927 | 0.000 | 0.008 | 0.065 |
| claude-haiku-5-5 | L3-provider-native | -0.1 | 0.000 | 0.936 | 0.014 | 0.050 |
| claude-haiku-5-5 | L4-state-off | -0.05 | 0.000 | 0.304 | 0.362 | 0.334 |
| gpt-6-luna | L1-evict | 0 | 0.008 | 0.005 | 0.900 | 0.087 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.002 | 0.006 | 0.920 | 0.072 |
| gpt-6-luna | L3-provider-native | -0.1 | 0.000 | 0.945 | 0.003 | 0.052 |
| gpt-6-luna | L4-state-off | -0.1 | 0.000 | 0.940 | 0.014 | 0.046 |
| deepseek-v4-flash | L1-evict | 0.05 | 0.304 | 0.000 | 0.342 | 0.354 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.1 | 0.944 | 0.000 | 0.007 | 0.049 |
| deepseek-v4-flash | L4-state-off | -0.05 | 0.000 | 0.331 | 0.375 | 0.294 |

### 6.4 Family: n = 100, K = 3 (scenario; any wrong-direction verdict: 0.023)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.006 | 0.003 | 0.087 | 0.904 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.1 | 0.425 | 0.000 | 0.003 | 0.572 |
| claude-haiku-5-5 | L3-provider-native | -0.1 | 0.000 | 0.482 | 0.003 | 0.515 |
| claude-haiku-5-5 | L4-state-off | -0.05 | 0.000 | 0.080 | 0.053 | 0.867 |
| gpt-6-luna | L1-evict | 0 | 0.006 | 0.003 | 0.093 | 0.898 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.001 | 0.004 | 0.089 | 0.906 |
| gpt-6-luna | L3-provider-native | -0.1 | 0.000 | 0.449 | 0.001 | 0.550 |
| gpt-6-luna | L4-state-off | -0.1 | 0.000 | 0.466 | 0.002 | 0.532 |
| deepseek-v4-flash | L1-evict | 0.05 | 0.066 | 0.000 | 0.041 | 0.893 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.1 | 0.424 | 0.000 | 0.002 | 0.574 |
| deepseek-v4-flash | L4-state-off | -0.05 | 0.000 | 0.065 | 0.052 | 0.883 |

### 6.4 Family: n = 100, K = 6 (scenario; any wrong-direction verdict: 0.019)

| Model | Level | True Δ | BETTER | WORSE | EQUIVALENT | INCONCLUSIVE |
|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L1-evict | 0 | 0.004 | 0.006 | 0.756 | 0.234 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.1 | 0.826 | 0.000 | 0.008 | 0.166 |
| claude-haiku-5-5 | L3-provider-native | -0.1 | 0.000 | 0.853 | 0.007 | 0.140 |
| claude-haiku-5-5 | L4-state-off | -0.05 | 0.000 | 0.204 | 0.262 | 0.534 |
| gpt-6-luna | L1-evict | 0 | 0.004 | 0.000 | 0.750 | 0.246 |
| gpt-6-luna | L2-clear-then-summarize | 0 | 0.001 | 0.004 | 0.751 | 0.244 |
| gpt-6-luna | L3-provider-native | -0.1 | 0.000 | 0.844 | 0.011 | 0.145 |
| gpt-6-luna | L4-state-off | -0.1 | 0.000 | 0.850 | 0.006 | 0.144 |
| deepseek-v4-flash | L1-evict | 0.05 | 0.206 | 0.000 | 0.253 | 0.541 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.1 | 0.851 | 0.000 | 0.005 | 0.144 |
| deepseek-v4-flash | L4-state-off | -0.05 | 0.000 | 0.239 | 0.261 | 0.500 |

### 6.5 Optional stopping

Looks at [30, 60, 90, 120, 150] cases, K = 3, 4000 experiments: type I with peeking 0.13, fixed horizon 0.049 (MC SE 0.003).

### 6.6 Missingness (null, n = 150, K = 3, 2,000 experiments per row)

| Outcome-dependent extra not-scorable in arm B (share of failures) | Outcome-independent extra in arm B | Mean estimate | Type I, exclude | Type I, zero-fill | Guard detects | Not-scorable A | Not-scorable B |
|---|---|---|---|---|---|---|---|
| 0 | 0 | 0.0007 | 0.053 | 0.045 | 0.035 | 0.05 | 0.05 |
| 0.1 | 0 | 0.0182 | 0.091 | 0.039 | 0.740 | 0.05 | 0.098 |
| 0.2 | 0 | 0.0387 | 0.229 | 0.040 | 0.999 | 0.05 | 0.145 |
| 0 | 0.1 | -0.0005 | 0.048 | 0.335 | 0.997 | 0.05 | 0.145 |

### 6.7 Per-trial cost (token model; list prices)

| Model | Level | USD | USD without cache hits | Compaction USD | Compactions | Max prompt | Input tokens | Cache-read tokens | Output tokens | Bound with no cost ceiling (80 steps, all input at the dearest rate, 4,096 output per call) |
|---|---|---|---|---|---|---|---|---|---|---|
| claude-haiku-5-5 | L0-summarize | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| claude-haiku-5-5 | L1-evict | 0.0388 | 0.1937 | 0 | 2 | 50000 | 1459300 | 1346700 | 22500 | 0.523 |
| claude-haiku-5-5 | L2-clear-then-summarize | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| claude-haiku-5-5 | L3-provider-native | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| claude-haiku-5-5 | L4-state-off | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| gpt-6-luna | L0-summarize | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| gpt-6-luna | L1-evict | 0.0388 | 0.1937 | 0 | 2 | 50000 | 1459300 | 1346700 | 22500 | 0.523 |
| gpt-6-luna | L2-clear-then-summarize | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| gpt-6-luna | L3-provider-native | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| gpt-6-luna | L4-state-off | 0.0498 | 0.2046 | 0.011 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.545 |
| deepseek-v4-flash | L0-summarize | 0.0472 | 0.1442 | 0.0088 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.331 |
| deepseek-v4-flash | L1-evict | 0.0384 | 0.1354 | 0 | 2 | 50000 | 1459300 | 1346700 | 22500 | 0.314 |
| deepseek-v4-flash | L2-clear-then-summarize | 0.0472 | 0.1442 | 0.0088 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.331 |
| deepseek-v4-flash | L4-state-off | 0.0472 | 0.1442 | 0.0088 | 2 | 50000 | 1549100 | 1346700 | 26500 | 0.331 |

### 6.7b Designs (14 arms)

| n | K | Trials | Expected USD | Ceiling USD (trials × (0.25 + 0.01)) |
|---|---|---|---|---|
| 60 | 3 | 2520 | 118.08 | 655.2 |
| 60 | 5 | 4200 | 196.8 | 1092 |
| 100 | 3 | 4200 | 196.8 | 1092 |
| 100 | 5 | 7000 | 328 | 1820 |
| 150 | 3 | 6300 | 295.2 | 1638 |
| 150 | 5 | 10500 | 492 | 2730 |
| 200 | 3 | 8400 | 393.6 | 2184 |
| 200 | 5 | 14000 | 656 | 3640 |

Mid-tier sensitivity (Claude Sonnet 5.5 prices on the L0 trial): USD 0.8608 per trial; no-ceiling bound USD 10.901.

### 6.8 Obligation designs (simulated n: smallest multiple of 5 reaching power 0.8, 1,000 experiments per step)

| Obligation | Family | δ or margin | K | Arms | Eq. 9 n | Simulated n | Trials | USD per trial | Expected USD | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| OBS-K1-001 | 6 | 0.1 | 3 | 9 | 158 | 165 | 4455 | 0.0178 | 79.34 | 3 strategies x 3 budget levels; 2 challengers x 3 levels |
| OBS-K3-002 | 6 | 0.1 | 3 | 9 | 158 | 175 | 4725 | 0.0178 | 84.15 | 3 edit variants x 3 models; 2 challengers x 3 models |
| OBS-K3-001 | 12 | 0.1 | 3 | 24 | 179 | 195 | 14040 | 0.0178 | 250.05 | 4 tool counts x deferral on/off x 3 models |
| OBS-K2-001 | 8 | 0.15 | 3 | 4 | 75 | 85 | 1020 | 0.0498 | 50.77 | 2 chains (summarize, evict) x state block on/off = 4 arms; 4 seed types x 2 chains = 8 comparisons; seeds share trials |
| OBS-K4-008 | 1 | 0.1 | 3 | 2 | 81 | 85 | 510 | 0.0178 | 9.08 | non-inferiority, margin 0.10 (retire-if-no-worse) |
| OBS-K4-008@0.05 | 1 | 0.05 | 3 | 2 | 323 | 340 | 2040 | 0.0178 | 36.33 | same, margin 0.05 |

| Fixed-size design | Trials (or calls) | USD each | Expected USD | Note |
|---|---|---|---|---|
| OBS-K1-005 | 240 | 0.08168 | 19.6 | code-mode vs tool-loop, 30 long-context cases x K=4 (>= 59 trials per arm for a p95 bound) |
| OBS-K2-003 | 180 | 0.08168 | 14.7 | 10 cases x 3 templates x cap on/off x K=3, >= 4 compactions each |
| OBS-S3-003 | 120 | 0.01781 | 2.14 | coding@1 with vs without readonly-commands@1, 20 tasks x K=3 |
| OBS-P12-004 | 60 | 0.01781 | 1.07 | native vs hosted (same model), 10 cases x K=3; hosted overhead not priced |
| OBS-H1-001-cheap | 80 | 0.01781 | 1.42 | 2 participants x 2 tasks x N=10 x 2 cheap models |
| OBS-H1-001-mid | 40 | 0.2956 | 11.82 | 2 participants x 2 tasks x N=10 on one mid-tier model |
| OBS-K4-009 | 320 | 0.00021 | 0.07 | 2 routes x key on/off x 40 pairs x 2 requests; 2,048-token prefix, 16 output tokens (calls, not trials) |
| OBS-E2-001-pilot | 840 | 0.04686 | 39.36 | S-d pilot: 30 cases x K=2 x 14 arms at the mean arm cost |

Per-trial classes (Claude Haiku 5.5): short 0.0178, S-d 0.0498, long 0.0817 (9 compactions), short on Claude Sonnet 5.5 0.2956. Minimum N for a one-sided 95 % upper bound on a p95: 59. One-sided 95 % upper bound on an event rate after zero events in N trials: {'3': 0.632, '10': 0.259, '30': 0.095, '60': 0.049}.

## 7. Repetitions and variance

- Every simulated proportion carries its Monte Carlo standard error: √(p(1 − p)/R) for R simulated experiments (0.007 at p = 0.05 with R = 1,000; 0.003 with R = 4,000). Power rows carry their own SE in §6.2.
- The type I and peeking parts were run twice on different random streams (run 1 and the canonical run 4); the qualitative results agree: trial-label permutation within case 0.067 and 0.086 (run 1) and 0.085 and 0.089 (run 4) at σ_int = 1.0 with K = 3 and 5; case sign-flip 0.026–0.045 (run 1) and 0.025–0.056 (run 4); peeking 0.136 (run 1) and 0.130 (run 4) against fixed-horizon 0.048 and 0.049.
- Runs 2, 3 and 4 used the same seeds and code for the statistics parts and gave identical numbers.
- No not-scorable outcome exists in a model-free simulation except the simulated missingness, which is reported per row (§6.6).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| Interaction spread σ_int | 0, 0.5, 1.0 | yes: trial-label permutation level rises with σ_int at K ≥ 3; ω² rises | §6.1, §6.2b |
| Replicates K | 1, 2, 3, 5, 6 | yes: power rises; trial-label permutation level rises | §6.1, §6.2, §6.4 |
| Cases n | 30–200 | yes | §6.2, §6.4 |
| Effect δ | 0.05, 0.10, 0.15 | yes | §6.2 |
| Case spread σ_case, baseline p₀ | 1.0–2.0; 0.3, 0.5 | yes, modest: required n moves by up to about a quarter | §6.2b |
| Missingness (outcome-dependent, outcome-independent) | 0, 0.10, 0.20; 0, 0.10 | yes | §6.6 |
| Interim looks | 5 looks versus 1 | yes | §6.5 |
| Cost ceiling | 0.15, 0.25 | affects only the ceiling sums (by construction); not inert, but not an outcome parameter | §6.7b; run history |

No parameter was inert.

## 9. Cost per paid batch

n/a: no paid batch. Inference cost of the worker session itself is not metered (resource-log row with blank amount, `not-measured`).

## 10. Limitations and threats to validity

- **The model is an assumption.** Real agent outcomes may have heavier case-by-arm heterogeneity, correlated failures across cases (a provider incident), time drift, order effects through prompt caches, and non-binary partial credit. None is in the model. The pilot (note §7.6, OBS-E2-001) measures them.
- **Normal reference in large grids.** The power grid and family parts use the normal reference to the sign-flip distribution for speed; §6.3 shows it agrees with the exact Monte Carlo test on 94–98 % of experiments and within 0.01 in power at three design points, and §6.1 shows its level between 0.041 and 0.066.
- **TOST through shifted sign-flips** assumes case differences symmetric about Δ. The family runs show EQUIVALENT at the margin (true Δ = ±0.10) in at most 0.014 of experiments, but no asymmetric model was simulated.
- **Token model.** Linear context growth, a fixed step count, perfect prefix caching and L2/L3 priced like L0 are simplifications; without cache hits the cost is about four times higher (§6.7). Steps and growth per step were not measured on any agent.
- **Prices** are list prices at one fetch; billed amounts were not observed; OpenAI's long-context price was not extracted (the design stays below the tier break).
- **Family scenario effects** are illustrative, chosen to exercise every verdict, not predictions about compaction strategies.

## 11. Result and scope

- **Shows (mechanism, fixture-like):** under the stated model, the case-level sign-flip holds its level with replicates and case-by-arm heterogeneity where trial-label permutation within case does not; Holm plus the four-outcome rule keeps the directional familywise error at 0.048 for 11 comparisons; unplanned interim looks inflate the type I error about 2.6-fold; excluding not-scorable trials is safe only when missingness is outcome-independent, and zero-filling fails when arms differ in instrument failures; the missingness guard detects both kinds.
- **Shows (planning numbers):** the S-d comparison across three cheap models needs about 600 scored trials per arm (8,400 trials) for power about 0.87 at a 10-point effect, about USD 394 expected at list prices with caching.
- **Does not show:** anything about real compaction strategies, models or harnesses; the actual variance of agent trials; billed cost.
- **Acceptance layer:** engineered (planning) for the cost figures; the error-rate results are simulation evidence about the analysis method, to be re-checked by L7's regression test (note AC-E2-C2) and by the live A/A check (OBS-E2-002).

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` on the spike tree, the note and this sheet | see the note's final checks (run before return) |
| Raw captures redacted | n/a (no network traffic, no credentials) |
| Spike tree imports nothing from outside `spikes/E2-power-sim/` | yes (Node built-ins `node:fs`, `node:path`, `node:url` only) |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E2,sandbox_usd,0,USD,actual,"E2 spike power-sim: local Node simulation only, no model calls and no paid services; cost 0 local",2026-10-23T00:34:26Z
E2,inference_usd,,USD,not-measured,"E2 spike E2-power-sim: model-free local simulation; no provider calls; host compute not metered; blank is unknown never zero",2026-10-23T00:34:26Z
```
