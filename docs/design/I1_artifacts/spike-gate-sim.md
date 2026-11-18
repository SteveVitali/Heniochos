# Spike measurement sheet — I1 / gate-sim

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `I1` / `gate-sim` |
| Question answered (one sentence) | Under declared assumptions about paired, replicated agent trials, how often do five promotion gates promote a candidate that is no better, harmful or overfit to the development cases, and how often do they miss a real improvement? |
| Claim type | mechanism (a simulation of a declared statistical model; no agent was run) |
| Spike code | `spikes/I1-gate-sim/` (uncommitted WIP; `run.mjs` sha256 `70cbb2daadcd16ac06f38eea52c5d623aa8fa9f68e12bb9c8fe220d4b35d7f8c`) |
| Author / session | I1 worker (fresh context) |
| Started / finished | `2026-10-26T05:02:48Z` (smoke run) / `2026-10-26T05:03:56Z` (second canonical run) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 |
| CPU / RAM | Apple M3 Pro / 38,654,705,664 bytes |
| Runtime versions | Node v25.2.1 |
| Dependency versions | none (Node built-ins only; no lockfile) |
| Remote services | none |
| Credentials used | none |
| Network conditions | not used (no network call) |

## 3. Budget pre-flight

n/a (local only, $0).

## 4. Commands

```sh
node spikes/I1-gate-sim/run.mjs --reps 200                  # smoke run, not used for results
node spikes/I1-gate-sim/run.mjs --reps 2000                 # canonical run, seed 20261026
node spikes/I1-gate-sim/run.mjs --reps 2000 --seed 4242     # second random stream
```

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Parameters | `spikes/I1-gate-sim/inputs/params.json` | `71b19cc7f1b34b7bddc820f59623e3281b26e77561ca120711b0ca3a1d7f5f72` | every value a declared assumption |

**Data-generating model.** For case i and arm j (j = 0 the incumbent, j = 1…10 candidates), replicate k: y ~ Bernoulli(expit(β + a_i + τ_j + u_ij + boost_ij)), with β = 0, a_i ~ N(0, 1.5²) (case difficulty, removed by pairing), u_ij ~ N(0, 0.5²/2) fixed per case and arm so it persists across reruns on the same case (case-by-arm interaction; E2's sheet uses the same spreads), τ_j the arm's generalisable logit shift, boost_ij an overfit arm's extra shift on the development cases it was tuned on. Each trial is not-scorable with probability 0.05 and excluded. τ = 0.5797 gives an average probability difference of +0.100 and τ = −0.2878 gives −0.050 (calibrated by bisection over 400,000 draws).

**Scenarios.** `null`: ten candidates, all τ = 0. `improvement`: candidate 1 has +0.10, the other nine 0. `overfit`: candidate 1 has τ = 0 but a +1.5 logit boost on half of the 60 development cases (it learned those cases), 0 elsewhere. `harm`: all ten candidates −0.05.

**Gates.**
- `naive`: best of ten by mean on the 60 development cases with K = 1; promote if its mean exceeds the incumbent's (a mean-delta > 0 rule).
- `single`: candidate 1 only, one random development case, one trial per arm; promote if the candidate passed and the incumbent failed (single-sample keep).
- `devConfirm`: screen ten candidates on the 60 development cases with K = 2; confirm the screen's best on the same 60 cases with fresh trials and K = 3; promote on BETTER.
- `holdout` (the I1 gate): screen as above; confirm the screen's best on 100 fresh holdout cases with K = 3; promote on BETTER.
- `holdoutK1`: as `holdout` with K = 1.

BETTER is the case-level sign-flip permutation test on per-case mean differences (E2 REQ-EVAL-221), two-sided, m = 999 random flips, p = (b + 1)/(m + 1) ≤ 0.05, with a positive estimate.

## 6. Raw results

Raw output files: `spikes/I1-gate-sim/out/gate-sim-seed20261026-reps2000.json` sha256 `60f0e1eac2eb87cff474f36272ba43856a8ae6fe3b4e87e0153948ce8c2ae23a`; `spikes/I1-gate-sim/out/gate-sim-seed4242-reps2000.json` sha256 `4742aab6b5a12b7cb7a1240f2b5d94e8f33855efc359bbd48f2faa05b9580eb1`. Smoke run (200 replicates, not used) `d237039e5c4dba44eb23ed3d1d1389c92b5117ad6e5a5eaa02cca6a717154d39`.

Canonical run (seed 20261026, 2,000 simulated experiments per scenario; ± is the Monte Carlo standard error). "Promote any" is the probability that the gate promotes any candidate; "promote cand. 1" that it promotes candidate 1; "screen picks 1" is the probability that the development screen ranks candidate 1 first.

| Scenario | Gate | Promote any | Promote cand. 1 | Mean trials | Screen picks 1 |
|---|---|---|---|---|---|
| null | naive | 0.887 ± 0.007 | 0.101 ± 0.007 | 660 | 0.109 |
| null | single | 0.179 ± 0.009 | 0.179 ± 0.009 | 2 | 0.109 |
| null | devConfirm | 0.023 ± 0.003 | 0.003 ± 0.001 | 1,680 | 0.109 |
| null | holdout | 0.021 ± 0.003 | 0.003 ± 0.001 | 1,920 | 0.109 |
| null | holdoutK1 | 0.017 ± 0.003 | 0.003 ± 0.001 | 1,520 | 0.109 |
| improvement | naive | 0.955 ± 0.005 | 0.571 ± 0.011 | 660 | 0.805 |
| improvement | single | 0.243 ± 0.010 | 0.243 ± 0.010 | 2 | 0.805 |
| improvement | devConfirm | 0.434 ± 0.011 | 0.432 ± 0.011 | 1,680 | 0.805 |
| improvement | holdout | 0.600 ± 0.011 | 0.598 ± 0.011 | 1,920 | 0.805 |
| improvement | holdoutK1 | 0.253 ± 0.010 | 0.248 ± 0.010 | 1,520 | 0.805 |
| overfit | naive | 0.969 ± 0.004 | 0.699 ± 0.010 | 660 | 0.914 |
| overfit | single | 0.230 ± 0.009 | 0.230 ± 0.009 | 2 | 0.914 |
| overfit | devConfirm | 0.603 ± 0.011 | 0.599 ± 0.011 | 1,680 | 0.914 |
| overfit | holdout | 0.023 ± 0.003 | 0.021 ± 0.003 | 1,920 | 0.914 |
| overfit | holdoutK1 | 0.017 ± 0.003 | 0.015 ± 0.003 | 1,520 | 0.914 |
| harm | naive | 0.694 ± 0.010 | 0.077 ± 0.006 | 660 | 0.103 |
| harm | single | 0.151 ± 0.008 | 0.151 ± 0.008 | 2 | 0.103 |
| harm | devConfirm | 0.001 ± 0.001 | 0.000 ± 0.000 | 1,680 | 0.103 |
| harm | holdout | 0.000 ± 0.000 | 0.000 ± 0.000 | 1,920 | 0.103 |
| harm | holdoutK1 | 0.001 ± 0.001 | 0.000 ± 0.000 | 1,520 | 0.103 |

## 7. Repetitions and variance

The second random stream (seed 4242, 2,000 per scenario) agrees with the canonical run within about two Monte Carlo standard errors in every cell. Key cells, canonical / second stream: null `holdout` promote any 0.021 / 0.024; improvement `holdout` 0.600 / 0.628 and `holdoutK1` 0.253 / 0.231; overfit `devConfirm` 0.603 / 0.597 and `holdout` 0.023 / 0.021; null `single` 0.179 / 0.176; null `naive` 0.887 / 0.889; harm `naive` 0.694 / 0.678. Not-scorable trials (5 % at random) were excluded, never zero-filled; no count was reported per cell because the rate is an input.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| Confirmation cases: same development cases vs fresh holdout cases | `devConfirm` vs `holdout` | yes | overfit: 0.603 vs 0.023 promote any |
| Replicates on the holdout | K = 3 vs K = 1 | yes | improvement: 0.600 vs 0.253 promote cand. 1 (power); null: 0.021 vs 0.017 (both hold level) |
| Statistical test vs mean-delta rule | `holdout` vs `naive` | yes | null: 0.021 vs 0.887; harm: 0.000 vs 0.694 |

## 9. Cost per paid batch

n/a (no paid call; local only, $0).

## 10. Limitations and threats to validity

- The model is E2's family of paired Bernoulli trials with case difficulty and case-by-arm interaction; real agent tasks may have heavier-tailed interactions, correlated failures and drift, none simulated.
- The overfit scenario is one stylised mechanism (a candidate that learned half the development cases); real overfitting can be partial, and its size here was chosen to be visible, not measured.
- Only one comparison is confirmed per experiment (the screen's best), so Holm adjustment is not exercised; E2's sheet covers families.
- The `holdout` gate uses 100 confirmation cases and `devConfirm` 60 (the development set size), so their trial counts differ (1,920 vs 1,680); the overfit contrast does not depend on this, the power contrast in part does.
- Sign-flip p-values use 999 random flips; the exact test is slightly different at small n.
- Wall-clock times (about 20 to 25 seconds per 2,000-replicate run) are incidental, not a performance claim.

## 11. Result and scope

- **Shows (mechanism, under the declared model):** (a) a mean-delta rule promotes something in about 89 % of null experiments and some harmful candidate in about 69 % of harm experiments; (b) single-sample keep promotes a no-better candidate about 18 % of the time and a harmful one about 15 %; (c) confirming on the same development cases with fresh trials and a valid test still promotes a candidate overfit to those cases about 60 % of the time, while confirming on fresh holdout cases promotes it about 2 %; (d) the holdout gate holds the one-directional false-promotion rate near its nominal 0.025 (0.021–0.024 observed) and promotes a real 10-point improvement about 60–63 % of the time end to end (screen picks it about 81 %); (e) K = 1 on the holdout keeps the level but cuts that to about 23–25 %.
- **Does not show:** any property of a real agent, dataset, scorer or optimizer; the cost of a real promotion; canary behaviour; families of comparisons.
- Acceptance layer of the gate design it supports: `engineered` (simulation evidence for a design rule).

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | clean: 0 hits (run at 2026-10-26T05:26Z, after the sheet and spike tree were written) |
| Raw captures redacted | n/a (no network, no credentials) |
| Spike tree imports nothing from outside `spikes/I1-gate-sim/` except Node built-ins | yes |

## 13. Proposed resource-log rows

None separate from the unit's rows: the spike ran inside the I1 session (about 3 minutes of wall clock including the smoke run) and made no paid call.
