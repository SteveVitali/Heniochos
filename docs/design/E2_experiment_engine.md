# E2 — Experiment engine and statistics

**Stream:** E · **Kind:** design
**Researched:** 2026-10-22 to 2026-10-23
**Author:** E2 worker (wave 3, `synthesize-spec mode=run`, fresh context; no subagents)
**Ledger rows covered:** E2
**Allocated REQ range:** REQ-EVAL-200 … REQ-EVAL-299
**Pins:**
- No repository was read at code level; no audit clone was used. Every code-level fact about other parts comes from accepted notes, read at the anchors named in §0.
- Papers, read in full text where cited (versions and sha256 of the fetched copies in SRC-E2-001 … SRC-E2-007): Miller, *Adding Error Bars to Evals*, arXiv 2411.00640v1; Phipson and Smyth, *Permutation p-values should never be zero*, arXiv 1603.05766v1; Bowyer, Aitchison and Ivanova, *Position: Don't Use the CLT in LLM Evals With Fewer Than a Few Hundred Datapoints*, arXiv 2503.01747v3; Dwork et al., *Generalization in Adaptive Data Analysis and Holdout Reuse*, arXiv 1506.02629v2; Blum and Hardt, *The Ladder*, arXiv 1502.04585 (abstract page only); Yao et al., *τ-bench*, arXiv 2406.12045v1; Lakens, *Equivalence Tests: A Practical Primer for t Tests, Correlations, and Meta-Analyses*, Social Psychological and Personality Science 8(4), 2017 (PMC5502906, Europe PMC full-text XML).
- Documentation: R `stats::p.adjust` manual page (package stats version 4.6.0, R-devel manual).
- Price pages (single-point stamps in F14): Anthropic `https://platform.claude.com/docs/en/about-claude/pricing.md`; OpenAI `https://developers.openai.com/api/docs/pricing`; OpenRouter `https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints`.
- Spike: `spikes/E2-power-sim/` (model-free, local, $0); measurement sheet `docs/design/E2_artifacts/spike-power-sim.md`.
- Copies of every fetched page and paper: `docs/planning/work/E2/fetched/` (gitignored WIP), with sha256 in SRC rows.

**Confidence overall:** medium. The statistical methods rest on primary papers read in full and on a model-free simulation that checks their error rates under the conditions Heniochos experiments will meet (paired cases, replicates, case-by-arm heterogeneity, missing scores). The cell identity and refusal rules rest on accepted notes and are derivations. What is not grounded is every variance and effect-size input to the worked example: no agent trial was run, so the run counts and dollar figures are planning numbers under declared assumptions, not measurements.

## 0. Scope, method and how to read this

- **Unit.** E2 designs the `experiments` part (A3 Measurement plane; standalone-required per K7 F15 and `K7_artifacts/part-ownership.csv` row `experiments`, owner E2, co-owner E4). It answers the brief's three questions: how factorial experiments over model × harness configuration × environment × budget × seed are specified, expanded, scheduled and budgeted (§3, §4); which statistics ship and how verdicts are reached (§5); and how results tie to ledger runs and reproducible bundles (§6). §7 is the acceptance item, a power and cost worked example for a compaction-strategy comparison across three models. §8 gives an experiment design for every observation obligation addressed to E2. §9 answers the questions other notes addressed to E2.
- **Parts owned.** Four design parts of the one `experiments` package: **E2-A** the experiment specification and its expansion into cells (§3); **E2-B** the scheduler and budget controller (§4); **E2-C** the analysis (statistics plan and verdict rules, §5); **E2-D** the result record and the bundle manifest it hands to E4 (§6).
- **Not E2's.** Scorers, datasets and the score record (E1, E3); the plan digest and knob rules (K7); the run header, projections and digests (R2); budgets, guards and terminal outcomes (K1, T3); price and capability records (K4); hosted cell fields and fidelity (H1, H3); promotion decisions (I1); profile retirement lifecycle (I3); bundle format, signing and integrity (E4); trace export (T1). Each is named where E2's contracts touch it.
- **Method.** Reading of the accepted notes at the anchors the dispatch named (E1 §3–§6 and REQ-EVAL-100–124; K7 §3.3, §4.3, §5.6, §5.8, open question 12; K1 §5.3, §5.11, §6, §9, open question 9; R2 F1, §3.3–§3.5, §6, open question 11; K2 §3.3, §4.4–§4.9, §5, F16, open question 8; K4 §4.6, §3.6 price records, open question 6; K3 open question 11 and its obligations; H1 §5.1–§5.2, §6.3, open question 5; S3 §8 and OBS-S3-003; A4 F19–F20; P1 F13; P12 F1 and its overlap rows; the landscape §3.2–§3.3 and §5.5; the findings and obligation registers, last row per id). Primary statistical sources were fetched and read in full text (Pins). Price pages were fetched once each. A model-free simulation (`spikes/E2-power-sim/`, local, $0) checks error rates and power for the analysis the engine ships and computes the worked example. No paid call was made, no subagent was used, and no repository was read at code level.
- **Read windows (Q-30).** Note reads 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z (WIP heartbeats). Web fetches carry single-point stamps. Simulation runs carry their start and end stamps in the measurement sheet.
- **Vocabulary.** A3 §7.1 terms in normative text: *experiment*, *cell*, *trial*, *replicate*, *case*, *dataset*, *scorer*, *not-scorable*. New terms: **factor** (a named dimension of variation with declared levels), **comparison** (an ordered pair of cells, challenger against incumbent, within one comparison group), **comparison group** (cells that must share a matched envelope), **family** (the set of confirmatory comparisons whose error rate is controlled together), **verdict** (one of four outcomes for one comparison on one metric), **controller run** (the ledger run that records an experiment's own lifecycle, §6.2).
- **How to read.** §1 summarises. §2 holds the evidence (F1–F18). §3–§6 are the four parts at meta-plan §8 depth. §7 is the worked example. §8 and §9 discharge obligations and cross-unit questions. §10 records theses and outline obligations.
- **Confidentiality.** No proprietary prior-project material was used. A4's generic eval-correctness lessons are re-derived here from public papers and the simulation.

## 1. Summary

1. **Specification (brief question 1; §3).** An experiment is a versioned `ExperimentSpec` document: a base definition and one shared `RunSettings`, both pinned by digest; factors of closed kinds (overlay for harness configuration, participant, model with a pinned endpoint, profile, budget scale, environment, approval mode, and `declared` for standalone adopters); a dataset version and split; scorers; a replicate count; a pre-registered analysis plan; and a budget. Seed is not a factor: the replicate index is a blocking variable.
2. **Expansion and identity (§3.4–§3.5; F13).** A full factorial with declared holes, each cell compiled through `compose`. A cell's key is the digest of its plan digest, recorded-envelope digest, price-table and capability digests, adapter digest, pinned endpoint, approval mode and scorer versions. Expansion refuses cells by twelve typed codes: unidentified plans, dormant or untested knobs, `due` profile rules, component factors on hosted participants, mismatched envelopes and others. Structural holes are reported as not in the design, never as missing data.
3. **Scheduling and budget (§4; F18).** Trials run in blocks that hold every arm of one model for one case and replicate, so incumbent and challengers share a time window. Blocks run replicate-major in a recorded random order, so a truncated experiment stays balanced. Only infrastructure failures are re-run. An experiment-level meter on a single-writer controller run reserves each trial's cost ceiling before dispatch.
4. **Statistics (brief question 2; §5; F2–F12).** The case is the unit. The default test is a case-level sign-flip (case-swap) permutation test with p = (b + 1)/(m + 1), stratified by declared blocks; it keeps its level where a trial-label permutation within cases does not (0.085–0.089 against ≤ 0.056, measured). Holm controls each confirmatory family. Rates carry Wilson intervals and differences carry test-inversion intervals. Confirmatory designs need K ≥ 2, a planned power of at least 0.8 (Miller's formula, then simulation), a fixed horizon and a sealed, metered holdout. Not-scorable trials are excluded by cause, never zero-filled, and guarded against differential missingness.
5. **Verdicts (§5.7; F7).** Each comparison and metric gets exactly one of BETTER, WORSE, EQUIVALENT or INCONCLUSIVE, from a difference test and a TOST against a pre-declared margin (Lakens' four outcomes). Guard flags (truncation, missingness, drift, withdrawn effect tests) force INCONCLUSIVE. E2 records verdicts and never promotes.
6. **Ledger and bundles (brief question 3; §6).** Trials are ordinary runs carrying `correlate { experiment, cell, trial, case }` and a `causes` link to their dispatch event. The experiment's own lifecycle is a controller run with `experiments.*` kinds. Results rebuild from the ledger bit for bit. The bundle's experiment section lets a consumer re-expand and re-analyse exactly and check re-execution statistically (E4 owns the format).
7. **Worked example (acceptance; §7; F15).** A compaction comparison across Claude Haiku 5.5, `gpt-6-luna` and DeepSeek V4 Flash has 14 cells and 11 Holm-controlled comparisons. It needs about 200 cases × 3 replicates (8,400 trials) for power 0.87–0.90 at a 10-point effect, at about USD 394 expected at list prices with caching (USD 2,184 if every trial hit its ceiling). A pilot of 840 trials (about USD 39) comes first. 100 × 3 reaches only 0.42–0.48. A model-free simulation ran; no paid call was made.
8. **Obligations (§8).** All thirteen obligations naming E2 get a sized design (factors, levels, metric, replicates, power, cost) and stay `open` under the unit that runs them. Three new ones are proposed: OBS-E2-001 (S-d pilot), OBS-E2-002 (live A/A) and OBS-E2-003 (does the engine change decisions; thesis T3).
9. **Outputs.** 18 findings; 50 proposed requirements (REQ-EVAL-200–245 and 250–253); 12 sources; 16 register findings plus 2 superseding rows (FND-K7-017, FND-K7-018); 13 superseding obligation rows and 3 new ones. One operator decision is proposed (a build-round experiment budget of about USD 1,000; open question 1). It does not block this note.

## 2. Evidence findings

### F1 — No incumbent read ships factorial designs, matched budgets or inferential statistics, so the experiment engine is a part Heniochos owns

**Claim:** The only incumbent experiment runner read at code level (Mastra) compares two experiments by a per-scorer mean delta against a threshold of 0, with free-form grouping labels, no factor model, no matched budgets, no replicates with intervals and no multiple-comparison control, and P12's re-derived overlap matrix finds no incumbent with factorial experiments, matched budgets or inferential statistics.
**Status:** VERIFIED (as recorded in the cited accepted notes)
**Evidence class:** inspected-code (via notes); derivation
**Evidence:** `docs/research/P1_mastra_voltagent.md` F13 (`compareExperiments` computes `delta = statsB.avgScore - statsA.avgScore` with `DEFAULT_THRESHOLD` 0; grouping labels "Mastra does not enforce"; a grep for p-value, bootstrap, permutation, confidence interval, Holm and Bonferroni found nothing in the comparison path; the seven missing properties it lists are factors and levels, crossed designs, matched budgets, replicates with intervals and multiple-comparison control, not-scorable as missing, reproducible bundles, more than two arms). `docs/research/P12_positioning_and_g1_readout.md` F1 item 2 ("No incumbent read has factorial experiments, matched budgets or inferential statistics") and its T3 row ("No factorial designs, matched budgets or statistics anywhere"). `docs/design/K1_loop_control_envelope.md` F14 ("No incumbent read runs matched-budget experiments, so the match has to be enforced by the runtime"). Landscape §3.2 gap 6 names matched budgets, replicates, holdouts and multiple-comparison control as unclaimed.
**Retrieved:** 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z (note reads)
**Counter-evidence:** Statistics could exist in closed services that were not read (Mastra Cloud, LangSmith, VoltOps; P1 F13 counter-evidence; E1 §2.6). Letta's reflection arena and mod loop do some comparison (P12 T3 row), and promptfoo reports a 95 % pass-rate interval for repeat groups (E1 F7), so "no statistics anywhere" is strictly "no comparative inference over designed factors".
**Implication for the spec:** `experiments` is an owned part with its own contract (§3–§6), not an adapter over an incumbent's runner. Mastra's grouping names (`experimentSetId`, `comparisonId`, `variantId`, `trialIndex`) are reused as human labels only (P1 REQ-POS-111).
**Outline delta:** CONFIRMS landscape §3.2 gap 6 and OL-045; CONFIRMS meta-plan §5 row 17 as an owned target.

### F2 — Evals are experiments: the unit of inference is the case, comparisons should be paired by case, replicates reduce only the within-case variance, and the sample size has a closed form

**Claim:** Miller treats eval questions as draws from a super-population, decomposes the variance of a mean score into the variance of case means plus the mean within-case variance (so K resamples per case divide only the second term), recommends inference on case-level paired differences and clustered standard errors when cases come in groups, warns that pooling all K·n answers as independent is inconsistent, and gives the paired sample size n = (z_{α/2} + z_β)² (ω² + σ_A²/K_A + σ_B²/K_B) / δ², with ω² = Var(x_A) + Var(x_B) − 2 Cov(x_A, x_B).
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2411.00640v1 (SRC-E2-001), text copy L80 ("the questions in an eval … were drawn at random from a (hypothetical, infinite, unseen) super-population"), §3 ("Var(μ̂) = (Var(x) + E[σ_i²])/n"; §3.1 "Var(s_i) = σ_i²/K"; "computing a pooled standard error across all KN answers will be inconsistent"), §4.2 (paired standard error, eq. 7; "paired differences represent a 'free' reduction in estimator variance"; clustered paired standard error, eq. 8), §5 (eq. 9 and eq. 10; worked example: increasing K from 1 to 10 at n = 198 reduces the minimum detectable effect from 13.2 % to 7.5 %), §3.3 ("Don't touch the thermostat").
**Retrieved:** 2026-10-23T00:01:27Z
**Counter-evidence:** Miller's intervals and eq. 9 rely on the central limit theorem, which Bowyer et al. show under-covers on small benchmarks (F4). Eq. 9 also has no term for missing scores or for the multiplicity of a family; §5.6 adds both.
**Implication for the spec:** The case is the cluster for every Heniochos analysis: per-case means over scored replicates, then paired case-level differences (REQ-EVAL-220, REQ-EVAL-221). The power planner implements eq. 9 with an effective K = K × (1 − expected not-scorable rate) and a family-adjusted α, then confirms by simulation (REQ-EVAL-235). Sampling temperature is a factor level, never a variance-reduction device (REQ-EVAL-206).
**Outline delta:** CONFIRMS OL-113 (replicates; no single-sample decisions) with a primary source; EXTENDS A4 F19, which cited this paper for the claim but not its formulas.

### F3 — Pairing removes case difficulty, so in comparisons replicates substitute for cases until σ²/K approaches ω²

**Claim:** Because a paired comparison's variance is (ω² + σ_A²/K + σ_B²/K)/n and pairing removes Var(x) from ω², replicates and cases trade almost one for one in comparisons whenever 2σ²/K is large against ω², which is the regime the simulation's assumptions produce (σ_A² ≈ 0.17 against ω² ≈ 0.01 at a logit case spread of 1.5 and an interaction spread of 0.5): there, power depends mostly on the product n·K.
**Status:** PARTIALLY VERIFIED (the algebra is Miller's; the size of ω² for agent tasks is an assumption, not a measurement)
**Evidence class:** derivation; measured-spike
**Evidence:** Miller eq. 9 (F2). Spike sheet `docs/design/E2_artifacts/spike-power-sim.md` §6.2b: variance components across the 18-cell sensitivity grid (ω² from 0.003 to 0.039; σ_A² from 0.13 to 0.21). §6.2 and §6.4: power follows the trial count per arm n·K closely, with 100 × 5 (500 trials per arm) at 0.70, 200 × 3 (600) at 0.84 and 150 × 5 (750) at 0.91 for one comparison, and 100 × 6 and 200 × 3 (both 600) at 0.83–0.85 and 0.87–0.90 in the family simulation. The single-model case differs: there Miller's criterion compares σ²/K with Var(x) (§3.1), which is larger than ω².
**Retrieved:** 2026-10-23T00:01:27Z (paper); 2026-10-23T00:34:26Z (canonical simulation run completed)
**Counter-evidence:** If case-by-arm interactions are large (a strategy that helps some tasks and hurts others), ω² grows and extra replicates stop paying; the sensitivity grid shows the required n rising by up to a third at an interaction spread of 1.0. A small case set also limits the population the verdict speaks for, which no K can fix. τ-bench reports that running "a small set of high-quality tasks for multiple trials" reveals rich differences (SRC-E2-006 L156), consistent with the claim but not a measurement of ω².
**Implication for the spec:** The planner reports the variance components it assumed and lets an experiment trade K for n explicitly. When pilot or prior P-eval data exist, it estimates ω² and σ² from them (Miller: "may be estimated from previous eval data") and records the estimate with the plan (REQ-EVAL-235). A confirmatory experiment needs K ≥ 2, because σ² cannot be estimated, or replicate stability reported, from one trial per case and arm (REQ-EVAL-222).
**Outline delta:** EXTENDS OL-113 (how many replicates); EXTENDS K1 §9.2 ("at least 3 for paid cells … with power planned by E2").

### F4 — Central-limit intervals under-cover on benchmarks of tens to a few hundred cases; Wilson and Bayesian intervals hold their level

**Claim:** Bowyer, Aitchison and Ivanova show by simulation that CLT-based intervals, and bootstrap intervals, fall below nominal coverage on small evals (95 % CLT intervals covered 92.5 % at N = 100), including clustered and paired settings, and recommend Wilson score or Beta-Bernoulli Bayesian intervals for a single proportion and Bayesian intervals for paired differences; they found no readily available frequentist interval that holds coverage for small clustered data.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2503.01747v3 (SRC-E2-003), text copy L72 (abstract: "CLT-based methods … usually dramatically underestimating uncertainty"), L210–L213 ("in the N=100 column we see that 95% CLT-based intervals achieve a coverage of only 92.5%"), L216–L218 ("We would, therefore, recommend using WS or Bayesian intervals in practice"), L192 ("in a small-data regime, neither simple CLT nor clustered CLT intervals produce correct coverage"), L261 ("there are no readily available frequentist methods, tailored to such clustered data"), L285 and L330 (paired Bayes recommended for differences), L350 (bootstrap under-covers).
**Retrieved:** 2026-10-23T00:02:04Z
**Counter-evidence:** The paper is a position paper and did not evaluate permutation tests. Its coverage results come from its own simulation settings (Beta-distributed accuracies), not from agent tasks.
**Implication for the spec:** Per-cell rates are reported with Wilson intervals, never with the normal approximation. Comparison verdicts come from exact-by-construction permutation tests (F5, F6) rather than from CLT intervals. The paired interval reported beside a verdict is the inversion of that test; a Beta-Bernoulli posterior is an optional report, never a verdict input at C1 (REQ-EVAL-224).
**Outline delta:** EXTENDS OL-113 (which intervals); CORRECTS any reading of A4 F19 that Miller's CLT formulas alone suffice for small agent benchmarks.

### F5 — A permutation test is exact for the exchangeability null it permutes, and its Monte Carlo p-value must be (b + 1)/(m + 1)

**Claim:** Phipson and Smyth show that estimating a permutation p-value as b/m gives an invalid test, that the exact p-value for m random permutations drawn without replacement is (b + 1)/(m + 1) (slightly conservative when drawn with replacement), that the understatement matters most under multiple testing, and that the null a permutation test checks is that the observations are exchangeable across the permuted labels.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 1603.05766v1 (SRC-E2-002), text copy L280–L289 ("the exact Monte Carlo p-value is pu = P(B ≤ b) = (b+1)/(m+1)"), L321–L324 (the same for permutations drawn without replacement), L338–L341 (with replacement, the exact value is slightly below (b+1)/(m+1)), L304–L305 (the null "being tested is that the yi are independently and identically distributed"), abstract ("the implications can be serious in a multiple testing context").
**Retrieved:** 2026-10-23T00:02:04Z
**Counter-evidence:** None against the formula. Its scope is the exchangeable-units null; it does not say which units to permute when outcomes are clustered, which F6 measures.
**Implication for the spec:** Every permutation p-value Heniochos reports uses (b + 1)/(m + 1) with a recorded seed and m (default 10,000; exact enumeration when 2^n ≤ m), and the recorded permutation unit is part of the analysis plan (REQ-EVAL-221, REQ-EVAL-226).
**Outline delta:** EXTENDS OL-113 ("stratified permutation tests") with the p-value rule.

### F6 — Measured: the permutation unit decides validity; a case-level sign-flip holds its level with replicates and case-by-arm heterogeneity, while trial-level permutation within cases does not

**Claim:** In a model-free simulation of paired, replicated binary trials (60 cases, case difficulty spread 1.5 on the logit scale, 5 % not-scorable, 1,000 replicate experiments per condition, Monte Carlo SE 0.007 at the 0.05 level), under a null of zero average effect with case-by-arm interaction, the case-level sign-flip test rejected at 0.025–0.056, the paired CLT test at 0.041–0.071, the trial-label permutation stratified by case at 0.022–0.089 (0.085 and 0.089 at an interaction spread of 1.0 with K = 3 and 5), and a pooled two-proportion z-test that treats every trial as independent at 0.018–0.050.
**Status:** VERIFIED (as a measurement of the simulated model; the model's realism is an assumption)
**Evidence class:** measured-spike
**Evidence:** `docs/design/E2_artifacts/spike-power-sim.md` §6.1 (nine conditions: interaction spread 0, 0.5, 1.0 × K = 1, 3, 5; exact sign-flip with m = 999 and the Phipson-Smyth p-value). A first run on a different random stream gave the same pattern (trial-label permutation 0.067 and 0.086 at interaction 1.0 with K = 3 and 5; sign-flip 0.026–0.045), recorded in the same sheet. Mechanism (derivation): permuting trial labels within a case tests the sharp null that labels do not matter for any trial (F5); with replicates, the observed difference also carries the case-level interaction variance, which the within-case permutation distribution does not contain, so the test grows anti-conservative as K rises. Flipping the sign of whole case differences treats the case as the exchangeable unit and keeps that variance.
**Retrieved:** 2026-10-23T00:34:26Z (canonical run completed; the first run completed at 2026-10-23T00:15:04Z; sheet §4)
**Counter-evidence:** The exact sign-flip is conservative at K = 1 (0.025–0.030) because many case differences are exactly zero; a normal approximation to the same flip distribution sits nearer 0.05 but reached 0.066 in one cell. The pooled z-test holds level here only because ignoring the pairing over-states variance; it pays for it in power. The simulation has no time drift, no cache-order effects and no correlated failures across cases.
**Implication for the spec:** The default test for a comparison on one model is the case-level sign-flip permutation test on per-case mean differences (REQ-EVAL-221). "Stratified" means the flips are applied per case within declared strata (model, task family, time block), and pooled tests across models flip each case once across all its strata, so a case's correlated outcomes move together (REQ-EVAL-221). Trial-label permutation within cases is allowed only for sharp-null questions, such as a knob effect test or an A/A check (REQ-EVAL-223). The pooled trial-level test is never a verdict input.
**Outline delta:** EXTENDS OL-113 (defines "stratified permutation test" operationally and shows which version keeps its level); CONFIRMS Miller's warning against pooling K·n answers (F2).

### F7 — Equivalence testing against a declared smallest effect of interest gives four outcomes, which is the four-outcome verdict

**Claim:** Lakens describes the two one-sided tests (TOST) procedure, in which equivalence bounds are set from the smallest effect size of interest and both one-sided nulls (Δ ≤ −Δ_L and Δ ≥ Δ_U) must be rejected, and states that combining a difference test with an equivalence test gives four outcomes: equivalent and not different, different and not equivalent, different and equivalent, or undetermined.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** Lakens 2017, PMC5502906 (SRC-E2-007): abstract ("an upper and lower equivalence bound is specified based on the smallest effect size of interest"); the TOST section ("Two composite null hypotheses are tested: H0 1: Δ ≤ −Δ L and H0 2: Δ ≥ Δ U. When both these one-sided tests can be statistically rejected, we can conclude that −Δ L < Δ < Δ U"); the outcomes paragraph ("there are four possible outcomes of a study: The effect can be statistically equivalent … and not statistically different from zero, statistically different from zero but not statistically equivalent, statistically different from zero and statistically equivalent, or undetermined"); "both one-sided tests need to be significant to declare equivalence"; bounds should be prespecified.
**Retrieved:** 2026-10-23T00:03:14Z
**Counter-evidence:** The equivalence margin is a judgement; a margin chosen after seeing data makes EQUIVALENT meaningless. Lakens' examples are t tests on continuous outcomes; Heniochos applies TOST through shifted sign-flip tests on case differences (§5.4), a construction this unit derived rather than read.
**Implication for the spec:** Each comparison on each declared metric gets exactly one verdict from BETTER, WORSE, EQUIVALENT and INCONCLUSIVE, computed from a two-sided difference test and a TOST against a margin declared in the analysis plan before the first trial (REQ-EVAL-227). Lakens' third outcome (different and equivalent) maps to EQUIVALENT with a `detectableButBelowMargin` flag, because the effect is real but smaller than anyone declared they cared about. A one-sided non-inferiority reading (only Δ ≤ −margin rejected) is a derived flag for cost-motivated changes (REQ-EVAL-228).
**Outline delta:** Discharges the "four-outcome verdict" clause of OL-113 with a public source; CONFIRMS A4 F19's INCONCLUSIVE as a first-class result.

### F8 — Holm's step-down procedure controls the familywise error rate under arbitrary dependence and dominates Bonferroni; Benjamini-Hochberg controls the false discovery rate instead

**Claim:** R's `p.adjust` documentation states that Bonferroni, Holm, Hochberg and Hommel give strong familywise error control, that there "seems no reason to use the unmodified Bonferroni correction because it is dominated by Holm's method, which is also valid under arbitrary assumptions", that Hochberg and Hommel need independent or non-negatively associated tests, and that BH and BY control the false discovery rate, BY under any dependence.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html` (SRC-E2-008; package stats version 4.6.0), Details section, quoted above; references Holm (1979), Hochberg (1988), Benjamini and Hochberg (1995), Benjamini and Yekutieli (2001). The primary papers themselves were not read (JSTOR and publisher copies only).
**Retrieved:** 2026-10-23T00:03:06Z
**Counter-evidence:** The manual is an implementation's documentation, not the proofs. Holm is conservative when tests are positively correlated, as comparisons sharing one incumbent arm are; a closed-testing or resampling (max-statistic) procedure would be more powerful, but it was not read here.
**Implication for the spec:** Confirmatory families use Holm at FWER 0.05 by default, applied separately to the difference p-values and to the TOST p-values of the family (REQ-EVAL-229). Exploratory families may declare BH (FDR) and then produce no BETTER or WORSE verdict usable for promotion. The simulation's global-null run checks the familywise directional error of the full verdict rule (§7.4).
**Outline delta:** EXTENDS OL-113 and landscape gap 6 ("multiple-comparison control").

### F9 — Re-using a holdout adaptively overfits it; access that reveals only a verdict, and only a bounded number of times, keeps it valid

**Claim:** Dwork et al. show that a holdout reused for adaptively chosen hypotheses (hyperparameter tuning, competitions, analyst-in-the-loop decisions) stops being independent of the predictors it validates, and give two mechanisms that keep reuse valid: Thresholdout, which reveals only whether a hypothesis's training and holdout estimates agree (and a noisy value otherwise), and SparseValidate, whose guarantee rests on the interaction transcript being short; Blum and Hardt's Ladder applies the same idea to leaderboards, where repeated submission lets participants "overfit to the holdout data".
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 1506.02629v2 (SRC-E2-004), text copy L66–L77 (holdouts "rarely used only once"; adaptive reuse examples "hyperparameter tuning", "checking a stopping condition, and analyst-in-the-loop decisions"), L111–L119 (Thresholdout: "if φ does not overfit to the training set, then the analyst receives only the confirmation of closeness, that is, just a single bit"), L125–L129 (SparseValidate: "the transcript of the interaction between a data analyst and the holdout set can be described concisely"). arXiv 1502.04585 abstract (SRC-E2-005).
**Retrieved:** 2026-10-23T00:02:04Z (Dwork PDF); 2026-10-23T00:01:56Z (Blum-Hardt abstract)
**Counter-evidence:** The guarantees assume i.i.d. samples and quantify a number of queries that is large only for large holdouts; agent holdouts of 50–200 cases support few adaptive queries. Neither paper addresses LLM agents.
**Implication for the spec:** A dataset version's holdout split is sealed: an experiment may read it only through a holdout gate that returns the verdict (and its interval) for a pre-registered comparison, never per-case scores, and records each query against a per-holdout query budget; a spent holdout cannot back a promotion until a fresh split exists (REQ-EVAL-231). Tuning happens on a development split only (K1 §9.2).
**Outline delta:** Discharges the "holdouts" clause of OL-113 with public sources; EXTENDS X2 scenario S-k (optimizer overfit caught by holdout).

### F10 — Measured: five unplanned interim looks at the 0.05 level raise the type I error from 0.049 to 0.130

**Claim:** In the simulation (null effect, K = 3, looks after 30, 60, 90, 120 and 150 cases, stopping at the first p ≤ 0.05, 4,000 replicate experiments, Monte Carlo SE 0.003), the probability of a false rejection was 0.130 with peeking against 0.049 for a single test at 150 cases; a first run on another random stream gave 0.136 against 0.048.
**Status:** VERIFIED (simulation)
**Evidence class:** measured-spike; derivation
**Evidence:** `docs/design/E2_artifacts/spike-power-sim.md` §6.5. Derivation: each look is another chance for a null statistic to cross a fixed boundary, so the overall error is the probability that the running statistic crosses it at any look, which exceeds the single-look level unless the boundaries are widened; Dwork et al. list "checking a stopping condition" among the adaptive uses that break holdout validity (F9).
**Retrieved:** 2026-10-23T00:34:26Z (canonical run completed; the first run completed at 2026-10-23T00:15:04Z)
**Counter-evidence:** Group-sequential and always-valid designs can look repeatedly at a controlled level; none was read in this unit, so they are a C2 option, not a design.
**Implication for the spec:** Confirmatory experiments are fixed-horizon: the analysis plan fixes n and K, the verdict is computed once, on the complete planned set, and an interim result shown to a user or an optimiser is labelled `interim (no verdict)`. Early stopping is allowed only for futility or safety stops that cannot produce BETTER, and for budget exhaustion, which yields INCONCLUSIVE with a `truncated` flag (REQ-EVAL-230).
**Outline delta:** EXTENDS OL-113 (no single-sample promotion) to "no promotion from a peeked result".

### F12 — Replicates also measure reliability: pass^k is the chance that all k i.i.d. trials of a case succeed, with an unbiased estimator from n ≥ k trials

**Claim:** τ-bench defines pass^k as "the chance that all k i.i.d. task trials are successful, averaged across tasks", gives the unbiased estimate E_task[C(c, k)/C(n, k)] for c successes in n trials (and pass@k = 1 − E_task[C(n − c, k)/C(n, k)]), and reports large drops from pass^1 to pass^8.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2406.12045v1 (SRC-E2-006), text copy L126–L128 (definitions and estimators; "pass^1 = pass@1 = E[r]" is the default comparison metric); abstract ("pass^8 <25% in retail").
**Retrieved:** 2026-10-23T00:02:04Z
**Counter-evidence:** pass^k with k > K cannot be estimated from K replicates, and it is a tail-sensitive quantity whose variance grows with k; the paper reports it, it does not test differences in it.
**Implication for the spec:** Every cell reports pass^k for k ≤ K beside the success rate, computed per case and averaged with the case as the unit, and comparisons may name pass^k as a secondary metric with the same case-level sign-flip (REQ-EVAL-225). This also absorbs E1 REQ-EVAL-111 (per-case stability) into one estimator.
**Outline delta:** EXTENDS K1 §9.2 metric 7 ("reliability across replicates (pass^k, A4 F19)") with the estimator.

### F13 — The accepted notes converge on one cell identity: the plan digest, the digest of the recorded execution envelope, the binding digests and the adapter identity, with hosted fields from H1, and a closed list of refusals

**Claim:** Combining the accepted notes, a cell is attributable only if its key changes exactly when a behaviour-relevant input changes: K7's plan digest covers code, knobs, slots, order, bound policy, profile, sandbox configuration, workspace manifest, budget vector, model reference and overlays; K1's `effectiveEnvelope` on `ledger.run.created` adds the non-budget envelope knobs the plan digest cannot see (FND-K7-018); R2's `compose.plan.bound` carries the price-table and capability-snapshot digests; K4 requires adapter identity and refuses `due` profile rules; H1 adds participant package, agent profile, fidelity record and knob digests for hosted cells and excludes runs with version drift.
**Status:** VERIFIED (as a reconciliation of accepted notes; the key itself is a design choice)
**Evidence class:** derivation
**Evidence:** `docs/design/K7_composition_definitions.md` §4.3 rules 1–4, §5.6 rules 1–5, REQ-KRN-205, -206, -215, -229, -230 and open question 12; `docs/design/R2_ledger_design.md` F1, §3.3 (`PlanBinding.bindings: { priceTable, capabilities, profile, authorityPolicy, sandboxConfig, workspaceManifest }`), §3.5 (header order; `correlate { experiment, cell, trial, case }` on the run row), open question 11 ("cells are keyed by `planDigest` plus the digest of the recorded `effectiveEnvelope`"); `docs/design/K1_loop_control_envelope.md` §9.2 ("E2 refuses a comparison whose recorded vectors differ"), §9.5, REQ-KRN-128; `docs/planning/registers/findings.csv` FND-K7-018 (K7's `RunSettings` carries only a budget vector while K1's envelope also has guards, timeouts, retry, steering and validation, so the plan digest "cannot see non-budget envelope knobs"); `docs/design/K4_model_plane.md` F9 (adapters inject request content and become an unrecorded factor), §4.6 policy at bind, AC-K4-13, REQ-KRN-317, open question 6; `docs/design/H1_participant_abi.md` §6.3 rules 1–5 and open question 5; `docs/design/K2_context_compaction.md` §5.3 (`stateCarrier: 'off'` is `research-only`).
**Retrieved:** 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z
**Counter-evidence:** It is not settled in the notes whether the price table, capability snapshot and adapter identity are inside the plan digest (K7 §4.3 lists the model reference, not the adapter or prices; K4 §8 calls price and capability tables "plan bindings"). Hashing them separately into the cell key is harmless if they are already inside and necessary if they are not. A digest still cannot see provider-side model updates; the response model reported per call is checked for drift instead.
**Implication for the spec:** §3.4 defines `CellKey` and the trial identity, and §3.5 the closed refusal list (REQ-EVAL-204, REQ-EVAL-205, REQ-EVAL-207). This answers R2 open question 11 and K7 open question 12 (yes, with the envelope and binding digests added), K4 open question 6 and H1 open question 5 (confirmed, §9), and lands FND-K7-018 on the E2 side.
**Outline delta:** EXTENDS OL-032 (harness configuration as an identified factor) and OL-044 (cross-harness comparability: hosted cells comparable only at participant level).

### F14 — List prices for the three cheap-tier models differ less than their pricing rules: per-request length tiers and routed upstreams change cost by up to five times, so they belong in the cell's bindings

**Claim:** At fetch, Anthropic lists Claude Haiku 5.5 at USD 0.10 input, 0.125 five-minute cache write, 0.01 cache hit and 0.50 output per million tokens for prompts up to 100,000 tokens, and 0.50 / 0.625 / 0.05 / 2.50 above, priced per request by its whole prompt; OpenAI lists `gpt-6-luna` at 0.10 input, 0.01 cached input, 0.125 thirty-minute cache write and 0.50 output (standard tier, with a separate long-context price above 272K input tokens); OpenRouter lists 15 upstream endpoints for `deepseek/deepseek-v4-flash` at input prices from 0.05 to 0.70 and four quantisation labels, with DeepInfra (fp8) at 0.09 input, 0.018 cache read and 0.18 output.
**Status:** VERIFIED (list prices at fetch; billed amounts not observed)
**Evidence class:** official-docs
**Evidence:** `https://platform.claude.com/docs/en/about-claude/pricing.md` (SRC-E2-009) lines 34–35 (Haiku 5.5 rows) and 222 ("a request whose prompt is over 100,000 tokens pays higher prices … Each request is priced on its own"), line 150 (cache hit 0.1× base input); `https://developers.openai.com/api/docs/pricing` (SRC-E2-010; the standard table row for `gpt-6-luna`, the "Long: >272K input tokens" switch, and `gpt-5-nano` at 0.05 / 0.005 / 0.40); `https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints` (SRC-E2-011; 15 endpoints, quantisations fp4, fp8, mxfp4 and unknown). K4's spike pre-flight read the same Anthropic and OpenRouter pages at 2026-10-22T19:27Z with the same Haiku and DeepInfra figures (`docs/design/K4_artifacts/spike-adapter-probe.md` §3).
**Retrieved:** 2026-10-23T00:03:50Z (all three pages)
**Counter-evidence:** Prices change; K4 records price tables as dated, content-addressed data for that reason (K4 §3.6). OpenAI's long-context price for `gpt-6-luna` sits behind a page switch whose values were not extracted.
**Implication for the spec:** A cost plan prices each request by its own length tier, never by a per-trial average. The worked example declares a 64,000-token effective window for every model, which keeps every prompt below both tier breaks and makes the compaction trigger fire at the same absolute size across models (§7.2). Routed upstream and quantisation are endpoint facts recorded per call (K4 REQ-KRN-317), pinned for an experiment (`allow_fallbacks: false` style routing), and a call served by another upstream ends its trial as `not-scorable/cell_drift` (REQ-EVAL-205).
**Outline delta:** EXTENDS OL-044 (published numbers differ by models, budgets and retries; here also by price tier and upstream).

### F11 — Measured: excluding not-scorable trials keeps the level only when missingness does not depend on the outcome; zero-filling fails when one arm has more instrument failures; a missingness guard catches both

**Claim:** In the simulation (null effect, 150 cases, K = 3, 5 % baseline not-scorable, 2,000 replicate experiments), excluding not-scorable trials held the type I error at 0.053 under equal random missingness and at 0.048 when arm B had 10 points more outcome-independent instrument failures, while zero-filling them rose to 0.335 in the second case; when arm B's instrument failed on 10 % or 20 % of its failed trials, exclusion gave 0.091 and 0.229 (estimate biased by +0.018 and +0.039), and a case-level sign-flip test on the per-case difference in not-scorable fractions flagged the 10 % and 20 % outcome-dependent conditions in 74 % and 99.9 % of experiments and the outcome-independent one in 99.7 %, against 3.5 % under equal missingness.
**Status:** VERIFIED (simulation)
**Evidence class:** measured-spike; derivation
**Evidence:** `docs/design/E2_artifacts/spike-power-sim.md` §6.6 (four conditions). Derivation: excluding a trial is unbiased only if whether it is scored is independent of its outcome given the case and arm; zero-filling counts an instrument failure as a subject failure, so any arm difference in instrument failures becomes a fake effect, the pattern E1 found in Harbor's metrics and judge timeouts (E1 F14, F15, F19, F22).
**Retrieved:** 2026-10-23T00:34:26Z (canonical simulation run completed)
**Counter-evidence:** Outcome-dependent missingness that is equal in both arms biases levels but not the comparison, and the guard cannot see it; the guard also has only 74 % power at a 10 % outcome-dependent failure rate with 150 cases. When the missingness is caused by the challenger's behaviour (it produces outputs the verifier cannot parse), the failure is arguably a subject outcome, which is why the reason vocabulary matters (F16).
**Implication for the spec:** Not-scorable trials are excluded and counted, never zero-filled (E1 REQ-EVAL-103). Every comparison runs the missingness guard, and a guard rejection at 0.05, or a not-scorable rate above 20 % in either arm, turns the verdict into INCONCLUSIVE with the flag `differential_missingness` or `excess_missingness` (REQ-EVAL-232). Instrument failures are re-scored offline where the trial record allows it (E1 REQ-EVAL-120) before analysis.
**Outline delta:** Discharges the "unscorable is missing data" clause of OL-113 with a measured rule for when exclusion is safe; CONFIRMS E1 §6.1.

### F15 — Worked example: a compaction comparison across three cheap models that detects 10-point effects under familywise control needs about 600 scored trials per arm, about 8,400 trials and USD 390 at list prices with caching

**Claim:** Under the declared assumptions (baseline success 0.40–0.50, logit case spread 1.5, interaction spread 0.5, 5 % not-scorable, 11 confirmatory comparisons under Holm at FWER 0.05, equivalence margin 0.10), the simulated design with 200 cases × 3 replicates per arm across 14 arms (8,400 trials) reaches power 0.87–0.90 for |Δ| = 0.10, calls a true zero effect EQUIVALENT in 0.79–0.82 of experiments, and (simulated at 150 × 3) keeps the directional familywise error at 0.048 under the global null; its expected cost at list prices with prompt caching is USD 394 (USD 2,184 if every trial reached its USD 0.25 cost ceiling), whereas 100 cases × 3 replicates (USD 197) reaches only 0.42–0.48.
**Status:** PARTIALLY VERIFIED (simulation and list-price arithmetic verified; every input is an assumption awaiting a pilot)
**Evidence class:** measured-spike; official-docs (prices); derivation
**Evidence:** §7 and `docs/design/E2_artifacts/spike-power-sim.md` §6.2–§6.4 and §6.7. Prices from F14. The per-trial token model (45 steps, 8,000-token stable prefix, 1,500 tokens of growth per step, 500 output tokens per step, a 64,000-token declared window with trigger 0.8 and target 0.45, a 2,000-token summary) gives 1.55 M input tokens per trial, 87 % of them cache reads, and two compactions; USD 0.050 per trial on Claude Haiku 5.5 and `gpt-6-luna` and USD 0.047 on DeepSeek V4 Flash at DeepInfra, USD 0.039 for the model-free eviction level.
**Retrieved:** 2026-10-23T00:34:26Z (canonical simulation run completed); prices 2026-10-23T00:03:50Z
**Counter-evidence:** Without cache hits the same trial costs USD 0.205 on Claude Haiku 5.5 (4.1 times as much); a ceiling set below that would turn a caching failure into `budget_exhausted` outcomes, which is why the example sets the ceiling at USD 0.25; no agent trial was run to measure growth per step, steps per trial, case spread or interaction spread; K2 reports that clearing tool results busts the cache at the cleared item (K2 F12), which the token model prices only through the compaction rewrite. A mid-tier model (Claude Sonnet 5.5 at list price) would cost USD 0.86 per trial, 17 times as much.
**Implication for the spec:** The engine refuses to start a confirmatory experiment whose planned power for the declared minimum effect is below 0.8 unless it is declared `exploratory`, prints the run count and expected and ceiling cost before any spend, and runs a pilot stage (§7.6) whose measured variance and cost replace the assumptions before the confirmatory stage is sized (REQ-EVAL-235, REQ-EVAL-236). S-d's full crossing with K1's three budget levels (42 arms) is a second stage, not part of the confirmatory family (§7.5).
**Outline delta:** Discharges the unit's acceptance item; EXTENDS K2 §5.5(c) and AC-K2-15 with a sized design; CONFIRMS P12's T3 caveat that decision value is untested.

### F16 — Scorability follows the trial's cause class, the verifier's verdict is the outcome, and a "not applicable" exclusion is safe only when the precondition cannot depend on the arm

**Claim:** K1 records a cause class on every terminal outcome and proposes that subject endings are scored and infrastructure, instrument, policy and unknown endings are not-scorable while operator endings are excluded; E1 makes not-scorable missing data with a closed reason vocabulary; H1 found that a participant's terminal label can disagree with the task state, so the score must come from the verifier; and K2 asks that trials that never reach the compaction trigger be not-applicable for the compaction factor, which is unbiased only if reaching the trigger cannot be affected by the factor.
**Status:** VERIFIED (inputs, as read in the accepted notes); the exclusion condition is a derivation
**Evidence class:** derivation
**Evidence:** `docs/design/K1_loop_control_envelope.md` §6.1 (`Cause` and "Scorability guidance for E1 and E2 (E2 decides; K1 only records)"), §9.2 Scorability, open question 9; `docs/research/E1_eval_primitives.md` §6.1 and REQ-EVAL-102, -103, -118; `docs/design/H1_participant_abi.md` FND-H1-008 row ("a label can disagree with the task state … scoring must read the verifier"); `docs/design/K2_context_compaction.md` §5.5(c) precondition and open question 8. Derivation: the compaction chain cannot act before its trigger fires, so if every level shares the same trigger values, the pre-trigger trajectory has the same distribution in every arm and conditioning on "reached the trigger" selects comparable trials; if levels differ in their trigger (for example `clear-tool-results` with its own threshold), reaching it is a post-treatment event and excluding non-reachers biases the comparison.
**Retrieved:** 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z
**Counter-evidence:** A subject cause can still hide an instrument problem (a model refusal triggered by a broken tool description is a harness defect, which is still the subject under test); K1's `invariant_violated` takes its cause from the violator, so it can land on either side.
**Implication for the spec:** §5.2 fixes the scorability table E2 adopts (answers K1 open question 9 and E1 open question 3 for E2's side), and the not-applicable rule with its arm-invariance check (REQ-EVAL-211, REQ-EVAL-212). The S-d design forces compaction with a shared trigger, so non-reaching trials are rare and the rule holds (§7).
**Outline delta:** EXTENDS OL-113 (unscorable is missing data) to a cause-based rule; CONFIRMS K1 §6.1.

### F17 — Unattended trials must declare how approvals are answered, because an unanswered ask is a timed default deny that would dominate wall time and outcomes

**Claim:** In S3 an `ask` becomes a durable pending approval with a deadline whose expiry is the typed default deny, an `unattended` admission turns every ask into an immediate deny with basis `no-approver`, and automated approvers may answer only approval classes that admit them; K1's `default@1` sets the approval deadline at 15 minutes; so an experiment that leaves approvals to chance either stalls each ask for its deadline or varies by who happened to answer.
**Status:** VERIFIED (inputs); the rule is a derivation
**Evidence class:** derivation
**Evidence:** `docs/design/S3_authority_capabilities.md` §4 (`RunAdmission.mode: 'interactive' | 'unattended'` "unattended ⇒ asks are typed denies"; algorithm step "v_r = ask ∧ (¬ctx.channel ∨ ctx.mode = 'unattended') → v_r = deny{basis:'no-approver'}"; "automated approvals are admissible only for classes that allow them"; closed basis values), §8 (presets; OBS-S3-003); `docs/design/K1_loop_control_envelope.md` §5.11 (approval timeout 15 min) and §6.3 row 21.
**Retrieved:** 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z
**Counter-evidence:** An experiment about approvals themselves (OBS-S3-003) wants the asks; there the unattended deny basis still counts them, at the cost of changing what happens after a deny.
**Implication for the spec:** Every cell declares its approval mode (`unattended`, or an automated approver by identity for the classes it may answer), the mode is part of the cell key, and a trial in which a human answered an ask is excluded from confirmatory comparisons unless the approval channel is itself the factor (REQ-EVAL-208).
**Outline delta:** EXTENDS OL-031 (the UX half of enforced safety becomes measurable, §8).

### F18 — An experiment's own lifecycle fits the ledger as a controller run, and its spend fits the budget part's reserve-before-dispatch semantics

**Claim:** R2 allows a run whose header is only `[ledger.run.created, ledger.run.started]` (the hand-rolled-loop header), puts `correlate { experiment, cell, trial, case }` on every run row and gives cross-run causality through `causes`, and K1's guard reserves an estimate before dispatch, consumes actuals after, and refuses work the remainder cannot cover; so an experiment can be a single-writer controller run that schedules trials, each a separate top-level run, and an experiment-level budget can reserve each trial's ceiling before dispatch.
**Status:** VERIFIED (inputs); the mapping is a derivation
**Evidence class:** derivation
**Evidence:** `docs/design/R2_ledger_design.md` §3.3 (`RunHeader.correlate`, `causes`, `createRun`, fences), §3.5 ("A hand-rolled loop's header is `[created, started]`"; correlate keys on the run row), §6.3 (P-eval wide rows denormalize experiment, cell, trial and case), REQ-RUN-202, REQ-RUN-240; `docs/design/K1_loop_control_envelope.md` F6, §5.3 (`beforeModelCall` reserves, `afterResponse` consumes), REQ-KRN-113, REQ-KRN-124 (loop-agnostic guard); `docs/research/R1_ledger_prior_art.md` family 14 row (`experiments.trial.started`/`.ended`, "appended by Measurement only"); A3 glossary ("trial … Owns exactly one run"; REQ-ARCH-108).
**Retrieved:** 2026-10-22T23:55:45Z–2026-10-23T00:21:18Z
**Counter-evidence:** A controller run is not a participant execution, and R2's header requires a participant class; making trials child runs of the controller would reuse K1's carve-and-charge directly but would make every trial a child (A3 calls a child run started through `Spawner` a subagent) and put all trials in the controller's erasure scope (R2 REQ-RUN-221). This note therefore keeps trials as top-level runs linked by `causes` and correlate keys, and asks X1 to confirm the controller-run shape (open question 2).
**Implication for the spec:** §6.2 defines the controller run and its `experiments.*` kinds, §4.4 the experiment budget (reserve each trial's worst case at dispatch; refuse to schedule what the remainder cannot cover; stop cleanly at exhaustion) (REQ-EVAL-240, REQ-EVAL-214).
**Outline delta:** EXTENDS OL-046 (one record of a run, now including experiment cells) and thesis T1.

## 3. Part E2-A — the experiment specification and its expansion into cells

### 3.1 Responsibility and boundary

E2-A turns a declared design into an identified, checked set of cells, comparisons and planned trials before any money is spent. It owns the `ExperimentSpec` document, the factor vocabulary, expansion, cell identity (`CellKey`), the refusal list, comparison groups and the confirmatory family. It does not compile plans (it calls `compose.compile`, K7), does not define knobs or effect tests (K7, the owning parts), and does not define datasets, splits or scorers (E1, E3). It reads K4 price and capability tables and the K7 knob-effect index, and it never executes a trial.

### 3.2 Alternatives considered

| Option | Verdict | Reason |
|---|---|---|
| Free-form grouping labels on runs, analysed afterwards (Mastra `experimentSetId`, `variantId`, `trialIndex`) | Rejected as the design; kept as human labels | Labels are not validated, so a "cell" can mix configurations (P1 F13) |
| Cells as names of agent versions | Rejected | A name misses knobs, profile, envelope and price table (K7 F7, F13) |
| Cells keyed by plan digest alone | Rejected | Misses non-budget envelope knobs (FND-K7-018), binding digests and adapter identity (K4 F9) |
| **Cells keyed by a digest over the plan digest, envelope digest, binding digests, adapter and endpoint pin, and approval mode** | **Chosen** | F13, F14, F17 |
| One experiment per hypothesis, no families | Rejected | Eleven independent tests at 0.05 have a familywise error near 0.43 under the global null (1 − 0.95^11); F8 |
| Arbitrary factorial or fractional designs from a general design-of-experiments library | Deferred (C2) | Full factorial with declared exclusions covers every design in §7–§8; fractional designs confound interactions that H-K2-4 and H-K1-e need |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only (A3 REQ-ARCH-113). Implementation in @scope/experiments.
type ExperimentId = RunId                 // the controller run's id (§6.2)
type FactorId = string; type LevelId = string; type CaseId = string; type TrialId = string   // `${experiment}/${cellKey}/${case}/${k}`

interface ExperimentSpec {
  schema: 'heniochos/experiment@1'
  metadata: { name: string; version: SemVer; owner: PrincipalRef; description?: string }
  purpose: 'confirmatory' | 'exploratory' | 'research' | 'removal-test' | 'calibration'
  hypotheses?: { id: string; text: string; metric: MetricId; expected: 'greater' | 'less' | 'equivalent' }[]   // e.g. H-K2-2
  base: { ref: DefinitionRef; digest: Digest }            // the base AgentDefinition, pinned (K7 §5.5 overlay target digest)
  runSettings: { ref: RunSettingsRef; digest: Digest }    // the one shared RunSettings (K7 REQ-KRN-230)
  factors: Factor[]
  design: DesignSpec
  dataset: { version: Digest; split: SplitName; select?: CaseSelector; strata?: StratumKey[] }   // E1 REQ-EVAL-104, -105
  scorers: { primary: ScorerRef; secondary?: ScorerRef[]; diagnostic?: ScorerRef[] }           // E1 REQ-EVAL-100, -110
  replicates: { K: number }                               // confirmatory: K >= 2 (REQ-EVAL-222)
  analysis: AnalysisPlan                                  // §5.1; its digest is recorded before the first trial
  schedule?: SchedulePolicy                               // §4.3 defaults apply when absent
  budget: ExperimentBudget                                // §4.4
  approvals: ApprovalMode                                 // F17; a factor of kind 'approvals' overrides it per level
}

type Factor =
  | { id: FactorId; kind: 'overlay'; levels: { id: LevelId; overlay?: { ref: OverlayRef; digest: Digest } }[] }   // harness configuration (K7 Overlay); no overlay = base
  | { id: FactorId; kind: 'participant'; levels: { id: LevelId; definition: { ref: DefinitionRef; digest: Digest } }[] } // native vs hosted (H1)
  | { id: FactorId; kind: 'model'; levels: { id: LevelId; model: ModelRef; endpoint: EndpointPin }[] }            // K4 ModelRef plus a pinned route
  | { id: FactorId; kind: 'profile'; levels: { id: LevelId; profile: ProfileRef | 'auto' }[] }                    // K4 harness profiles
  | { id: FactorId; kind: 'budget'; levels: { id: LevelId; scale: number }[] }                                    // multiples of the RunSettings vector (K1 §9.2)
  | { id: FactorId; kind: 'environment'; levels: { id: LevelId; sandbox?: SandboxBindingRef; workspaceManifest?: Digest; generator?: { seed: number; version: string } }[] }
  | { id: FactorId; kind: 'approvals'; levels: { id: LevelId; mode: ApprovalMode }[] }
  | { id: FactorId; kind: 'declared'; levels: { id: LevelId; identity: Digest; describe: string }[] }             // standalone adopters (§3.7)
// "Seed" is not a factor: the replicate index k is a blocking variable (§4.3), provider sampling seeds are a model-binding
// knob with an effect test, and a generator seed for synthetic cases is an environment level.

interface EndpointPin { endpoint: EndpointId; upstream?: { provider: string; quantisation?: string }; allowFallbacks: false }   // F14
type ApprovalMode = { mode: 'unattended' } | { mode: 'automated'; approver: { id: string; digest: Digest }; classes: ApprovalClass[] }

interface DesignSpec {
  kind: 'full-factorial' | 'explicit'
  exclude?: { where: Record<FactorId, LevelId[]>; reason: string }[]     // declared holes, e.g. provider-native × deepseek
  include?: Record<FactorId, LevelId>[]                                  // 'explicit' only
  groups: ComparisonGroup[]
  family: { members: 'all-primary' | ComparisonId[]; control: 'holm-fwer' | 'bh-fdr'; alpha: number }   // §5.6
  stages?: { id: 'pilot' | 'confirmatory' | string; select: CellSelector; n: number | 'planned'; K: number }[]   // §7.6
}
interface ComparisonGroup {
  id: string
  vary: FactorId                     // the factor under test
  incumbent: LevelId                 // every challenger is compared with it, never with each other (§5.1)
  challengers: LevelId[] | 'all'
  within: FactorId[]                 // factors held fixed per comparison (e.g. model, budget level): one comparison per combination
}

interface CellKeyInputs {            // CellKey = sha256(JCS(CellKeyInputs)) with R2's digest primitive (REQ-RUN-208)
  planDigest: Digest                 // K7 §4.3 (hosted fields per H1 §6.3 inside it)
  envelopeDigest: Digest             // sha256(JCS(effectiveEnvelope)) as recorded on ledger.run.created (K1 §5.12)
  priceTable: Digest; capabilities: Digest   // R2 PlanBinding binding digests
  adapter: Digest                    // K4 AdapterIdentity.implDigest
  endpoint: EndpointPin
  approvals: ApprovalMode
  scorers: Digest                    // ids and versions of the primary and secondary scorers (E1 REQ-EVAL-100)
}
interface Cell {
  key: CellKey; levels: Record<FactorId, LevelId>; inputs: CellKeyInputs
  plan: { digest: Digest; artifact: ArtifactRef; identified: true }
  envelope: EnvelopeVector; participantClass: 'native' | 'hosted'
}
interface RefusedCell { levels: Record<FactorId, LevelId>; code: CellRefusal; detail: string; declared: boolean }
type CellRefusal =                                     // closed; `_`-prefixed extensions (A3 REQ-ARCH-121)
  | 'plan_unidentified'          // K7 REQ-KRN-206
  | 'knob_dormant'               // K7 REQ-KRN-215
  | 'knob_effect_untested'       // no passing effect test for the installed implDigest (K7 §5.6 rule 5; H1 §6.3 rule 3)
  | 'research_only_knob'         // e.g. stateCarrier: 'off' outside purpose 'research' (K2 §5.3)
  | 'profile_rule_due'           // unless purpose 'removal-test' for that rule (K4 §4.6)
  | 'hosted_component_factor'    // a component-level factor on an opaque participant (K7 §4.3 rule 4)
  | 'envelope_mismatch'          // envelopes differ inside a comparison beyond the declared budget factor (K1 REQ-KRN-128)
  | 'runsettings_mismatch'       // a cell's plan does not reference the experiment's RunSettings digest (K7 REQ-KRN-230)
  | 'unpriced'                   // a cost ceiling over an unpriced model (K1 REQ-KRN-114)
  | 'capability_unavailable'     // e.g. provider-native compaction on a model without it (K2 §4.5)
  | 'compile_failed'             // compose issues, carried verbatim
  | 'declared_exclusion'         // a DesignSpec.exclude entry

interface Comparison { id: ComparisonId; group: string; held: Record<FactorId, LevelId>; incumbent: CellKey; challenger: CellKey; confirmatory: boolean }
interface ExpandedDesign {
  specDigest: Digest; analysisPlanDigest: Digest
  cells: Cell[]; refused: RefusedCell[]; comparisons: Comparison[]
  trials: TrialPlan[]                                  // every case × cell × k, with its block and order (§4.3)
}
interface TrialPlan { trial: TrialId; cell: CellKey; case: CaseId; k: number; block: BlockId; order: number; stage: string }

interface Experiments {                                // @scope/experiments
  validate(spec: ExperimentSpec, ctx: ExpansionContext): Issue[]                       // pure; all issues, not first failure
  expand(spec: ExperimentSpec, ctx: ExpansionContext): Result<ExpandedDesign, Issue[]>   // compiles every cell through compose
  plan(design: ExpandedDesign, a?: VarianceAssumptions): PowerPlan                      // §5.9; pure
  start(design: ExpandedDesign, plan: PowerPlan, deps: ExperimentDeps): Promise<ExperimentHandle>   // §4
  resume(id: ExperimentId, deps: ExperimentDeps): Promise<ExperimentHandle>
  analyze(input: TrialRecords, plan: AnalysisPlan, seed: number): AnalysisResult        // §5; pure and deterministic
}
interface ExpansionContext {
  compose: Pick<Compose, 'compile'>; registry: ComponentRegistry       // K7 §3.3
  knobEffects: KnobEffectIndex                                         // passing effect tests per (kind, implDigest, knob), from conformance reports (K7 REQ-KRN-227)
  prices: PriceTable; capabilities: CapabilityTable                    // K4 §3.6, §3.7
  datasets: DatasetReader                                              // E1/E3
}
```

### 3.4 Cell identity and trial identity

- **CellKey** is the digest of `CellKeyInputs` (F13). It changes exactly when a behaviour-relevant input changes: the plan (code, knobs, slots, order, policy, profile, sandbox, workspace manifest, budget vector, model reference, overlays, hosted fields), the non-budget envelope (guards, timeouts, retry, steering, validation), the price and capability tables, the adapter, the pinned route, the approval mode and the scorers.
- **Not in the key:** the case, the replicate index, the task input (K7 §4.3 rule 1), the participant version a hosted participant reports (H1 §6.3: recorded, not hashed), and the response model a provider reports per call. The last two are drift checks (§3.5 rule 3).
- **Expected envelope.** Expansion computes the envelope a cell's runs will record from the plan and RunSettings, and the scheduler checks that each trial's recorded `effectiveEnvelope` hashes to the expected `envelopeDigest`. A mismatch ends the trial `not-scorable/cell_drift`.
- **Trial identity** is `(experiment, cellKey, case, k)`. A trial owns exactly one run (A3 REQ-ARCH-108). A re-run after an infrastructure failure is a new trial attempt with `rerunOf` (§4.5), and only the last scored attempt counts.

### 3.5 Expansion rules

1. **Cartesian product, then declared holes.** `full-factorial` crosses every factor's levels; `exclude` entries remove combinations with a stated reason (`declared_exclusion`). Every remaining combination is compiled through `compose.compile(base, registry, overlays)`. Overlays are layered in K7's order (REQ-KRN-214): profile overlays, then the experiment's factor overlays in factor order, then operator and user layers, then repository layers, then `Bindings` for model and endpoint.
2. **Every refusal is typed and reported, not dropped.** A refused combination becomes a `RefusedCell` with one `CellRefusal` code. A structural refusal (`capability_unavailable`, `declared_exclusion`) removes the cell from the design and from every comparison that would use it, and the result lists it as *not in the design*, never as missing data. Any other refusal fails `expand` for a confirmatory experiment and is a warning for an exploratory one.
3. **Drift is checked at run time.** A trial run whose recorded plan digest, envelope digest, binding digests, adapter, routed upstream or reported response model differs from its cell's, or a hosted run whose reported participant version differs from the declared package (H1 §6.3 rule 2), ends `not-scorable/cell_drift`. A drop in observed fidelity grade (a `hosting.fidelity.observed` defect, H1 rule 5) stops the cell, because later trials belong to a new cell.
4. **Comparison groups generate comparisons.** For each group and each combination of its `within` factors, each challenger level is compared with the incumbent level, giving `|challengers| × Π|within levels|` comparisons, minus those touching a structurally refused cell. Challengers are never compared with each other in the confirmatory family (§5.1).
5. **Matched envelopes inside a comparison.** The two cells of a comparison must have identical envelope digests unless the group's `vary` factor has kind `budget` (a `within` budget factor is held fixed per comparison, so it never excuses a mismatch); otherwise `envelope_mismatch` (K1 REQ-KRN-128).
6. **Participant-level only for hosted cells.** A comparison between a native and a hosted cell is allowed only when `vary` has kind `participant`, and its verdict carries H3's comparability annotations for every governance rule graded below **H** in either cell (H1 §6.3 rule 4). A factor of kind `overlay` on a hosted cell is refused `hosted_component_factor`.
7. **Purpose gates.** `research` may use `research-only` knobs (K2 §5.3) and produces no promotion-eligible verdict. `removal-test` names the one `due` profile rule under test, which is then allowed (K4 §4.6). `calibration` (default-profile calibration, OBS-K1-004) produces estimates and no verdicts.
8. **The trial plan.** `trials` lists every case × cell × k for each stage, with its block and order from §4.3, before anything runs. The spec, the expanded design and the trial plan are stored as artifacts and their digests recorded in `experiments.design.bound` (§6.2).

### 3.6 State transitions (experiment lifecycle)

```mermaid
stateDiagram-v2
  [*] --> Drafted: ExperimentSpec written (document, SDK or an optimiser proposal)
  Drafted --> Validated: validate() returns no blocking issue
  Drafted --> Rejected: schema, reference or purpose issues
  Validated --> Expanded: expand(): cells compiled, refusals typed, comparisons and trial plan fixed
  Validated --> Rejected: a non-structural refusal in a confirmatory design
  Expanded --> Planned: plan(): power, run count, expected and ceiling cost
  Planned --> Rejected: power below target (confirmatory) or ceiling above budget without allowTruncation
  Planned --> Running: start(): controller run header plus experiments.design.bound and experiments.power.planned
  Running --> Running: blocks dispatched and settled; reruns; pilot then confirmatory stage
  Running --> Suspended: driver stop (crash, eviction, fence lost)
  Suspended --> Running: resume() from the controller run
  Running --> Analysing: every planned trial settled, or budget exhausted, or cancelled
  Analysing --> Concluded: experiments.analysis.recorded plus one experiments.verdict.recorded per comparison and metric
  Concluded --> Sealed: experiments.bundle.sealed (E4 manifest digest)
  Rejected --> [*]
  Sealed --> [*]
```

### 3.7 Standalone-adoption story: a team that uses only the ledger and evals

A team with a hand-rolled loop already writes runs to the `ledger` (R2 §3.4) and scores them with `evals` (E1, E3). It adopts `experiments` without `compose`, the kernel or the `budget` part:

```ts
const ledger = await openLedger({ store: sqliteStore({ path: './runs.db' }) })
const evals = createEvals({ reader: ledger.reader(), scorers: [testsPass] })                  // E1/E3
const exp = createExperiments({ ledger, evals, runner: myRunner })                             // no compose, no kernel
// myRunner implements TrialRunner (§4.2): it starts the team's own loop with the level's configuration and
// creates the run with correlate { experiment, cell, trial, case } and causes [the dispatch event].
const spec: ExperimentSpec = {
  schema: 'heniochos/experiment@1', purpose: 'exploratory', /* metadata, dataset, scorers … */
  base: { ref: 'declared', digest: sha256(JCS(baseConfig)) }, runSettings: { ref: 'declared', digest: sha256(JCS(limits)) },
  factors: [{ id: 'prompt', kind: 'declared', levels: [
    { id: 'v1', identity: sha256(JCS(cfgV1)), describe: 'system prompt v1' },
    { id: 'v2', identity: sha256(JCS(cfgV2)), describe: 'system prompt v2' } ] }],
  design: { kind: 'full-factorial', groups: [{ id: 'g', vary: 'prompt', incumbent: 'v1', challengers: 'all', within: [] }],
            family: { members: 'all-primary', control: 'holm-fwer', alpha: 0.05 } },
  replicates: { K: 3 }, analysis: plan, budget: { costUsd: 20 }, approvals: { mode: 'unattended' },
}
const design = exp.expand(spec, ctxWithoutCompose).unwrap()      // 'declared' levels skip compose; identity is the team's digest
const h = await exp.start(design, exp.plan(design), { ledger, evals, runner: myRunner })
const result = await h.result()                                   // verdicts flagged identity: 'declared', budget: 'unverified'
// Or, with runs that already exist: exp.analyze(await recordsFromLedger(ledger.reader(), { experiment: 'x' }), plan, 7)
```

- **What the team gets:** blocks, randomised order and replicate-major scheduling; the controller run with resume; case-level tests, Holm control, four-outcome verdicts and missingness guards; the result record and bundle manifest; and the `analyze` entry point over runs it has already recorded.
- **What it gives up:** without `compose`, a `declared` identity is the team's own digest, which the engine cannot check for completeness, so every verdict carries `identity: 'declared'`. Without the `budget` part, a run's envelope is `'absent'` (R2 §3.3), so matched budgets cannot be verified and verdicts carry `budget: 'unverified'`. I1 decides whether such verdicts may back a promotion (open question 6).
- **Kit.** The `experiments` conformance kit (K7 REQ-KRN-221) runs this scenario at stage S2 against the bare loop with only `ledger` and `evals` loaded (REQ-EVAL-209, REQ-EVAL-210).

### 3.8 Producers and consumers

- **Produces:** `ExpandedDesign` and its artifacts; `CellKey` values written into trial runs' `correlate.cell`; `experiments.*` events (§6.2); factor overlays as K7 `Overlay` documents.
- **Consumes:** K7 `compose.compile` and the knob-effect index from conformance reports; K4 price and capability tables, endpoint and adapter identities; E1/E3 dataset versions, splits and scorer declarations; K1 envelope profiles; H1 hosted plan fields and fidelity records.
- **Consumers of E2-A:** E2-B (the trial plan), E2-C (comparisons and family), I1 (candidate definitions are factor levels), I3 (removal tests), E4 (spec and design digests in bundles), U3 (experiment views).

### 3.9 Failure and recovery

- *Compile failure of one cell:* `compile_failed` with compose's issues; confirmatory expansion fails whole.
- *Registry or price table changes between expansion and start:* `start` re-derives every `CellKey` and refuses if any changed (`design_stale`), so an experiment never runs cells it did not check.
- *A knob's effect test is withdrawn after expansion* (a quarantined test, K7 REQ-KRN-227): running cells keep their trials, the result flags `knob_effect_withdrawn`, and the verdict for affected comparisons is INCONCLUSIVE.

### 3.10 Authority and security obligations

- An `ExperimentSpec` requests nothing beyond what its cells' plans request; the experiment adds no grant. Every trial runs under its plan's authority policy reference and the declared approval mode (S3 `RunAdmission.mode`).
- Factor overlays are tighten-or-equal for authority, sandbox and budget unless the factor is itself the authority, sandbox or budget (K7 REQ-KRN-212); a widening overlay is refused by compose, not by E2.
- Specs written by an optimiser (I2) are data; they enter through `validate` like any other and take effect only in new runs (K7 REQ-KRN-233).
- Secrets appear only as names (K7 REQ-KRN-213); `CellKeyInputs` never contain a value.

### 3.11 Resource expectations

Expansion compiles one plan per cell (14 in §7, 42 for the full S-d crossing) and is pure; K7 gives no compile-cost measurement, so none is claimed here. The trial plan for §7 has 8,400 entries (about 1 MB as JSON), stored as one artifact.

### 3.12 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E2-A1 | The §7 spec expands to 14 cells and one `capability_unavailable` refusal (provider-native × DeepSeek), 11 comparisons in one Holm family and 8,400 planned trials, deterministically from the spec digest | fixture-verified | C1 · round 2 |
| AC-E2-A2 | Each refusal code in `CellRefusal` has a fixture that produces it, and a confirmatory spec with a non-structural refusal fails `expand` | fixture-verified | C1 · round 2 |
| AC-E2-A3 | Changing one knob value in an overlay, the RunSettings guard values, the price table, the adapter digest or the approval mode changes the `CellKey`; changing the case, k or a description does not | fixture-verified | C1 · round 2 |
| AC-E2-A4 | A trial whose run records a different envelope digest, response model or routed upstream ends `not-scorable/cell_drift` | fixture-verified | C1 · round 2 |
| AC-E2-A5 | The standalone scenario of §3.7 passes with only `ledger` and `evals` loaded, and its verdicts carry `identity: 'declared'` and `budget: 'unverified'` | fixture-verified | C1 · round 2 |

### 3.13 Tier hypothesis and build round

C1, build round 2, with the `experiments` part (meta-plan §5 row 17; K7 REQ-KRN-226). Nothing of E2-A is C0. C0 must already record what E2-A reads: plan digests and binding digests in the run header (K7 REQ-KRN-207, R2 REQ-RUN-202), `effectiveEnvelope` (K1 REQ-KRN-112), correlate keys (R2 §3.3), cause classes (K1 REQ-KRN-103) and purpose-tagged usage (K1 REQ-KRN-133).

Requirements: REQ-EVAL-200 to REQ-EVAL-210, REQ-EVAL-239 (hosted comparisons) and REQ-EVAL-253 (cost plans).

## 4. Part E2-B — scheduling, replicates and budgeting

### 4.1 Responsibility and boundary

E2-B executes a trial plan: it orders and dispatches trials, holds incumbent and challenger arms in the same time window, enforces the experiment budget, re-runs only what may be re-run, detects drift, and records all of it on the controller run so that a crash loses nothing. It does not run the agent (the `TrialRunner` does: the kernel through `compose.assemble`, a hosting adapter, or a team's own loop), does not meter tokens (the `budget` part and T3 do), and does not score (E1/E3 scorers do).

### 4.2 Interfaces

```ts
interface ExperimentDeps {
  ledger: Ledger                                  // R2: controller run writer, reader for trial runs
  evals: ScoreReader                              // E1/E3: score records by trial (and offline re-scoring, E1 REQ-EVAL-120)
  runner: TrialRunner
  meter: BudgetMeter                              // T3 meter bound to the controller run (§4.4); absent → budget 'unverified'
  clock: MonotonicClock; rng: SeededRng           // seeds recorded in experiments.design.bound
}
interface TrialRunner {                            // the default implementation assembles the cell's plan and runs the kernel
  run(req: TrialRequest, signal: AbortSignal): Promise<{ runId: RunId }>   // returns once the run's header is committed
}
interface TrialRequest {
  experiment: ExperimentId; trial: TrialId; attempt: number; cell: Cell; case: CaseRef; k: number
  correlate: { experiment: string; cell: CellKey; trial: TrialId; case: CaseId }   // written into the run header (R2 §3.3)
  causes: EventRef[]                               // the experiments.block.dispatched event
  approvals: ApprovalMode                          // passed to authority admission as RunAdmission.mode (S3)
  ceiling: { costUsd: number; overshootUsd: number }   // reserved at dispatch (§4.4)
}
interface SchedulePolicy {
  blockBy: ('case' | 'k' | FactorId)[]             // default ['case', 'k', <the model factor>]: one block holds every arm of one model for one case and replicate
  order: 'replicate-major-random'                  // the only C1 order (§4.3)
  concurrency: { global: number; perEndpoint: Record<EndpointId, { maxInFlight: number; tokensPerMinute?: number }> }
  maxRerunsPerTrial: number                        // default 2, infrastructure causes only (§4.5)
  wallClockLimit?: Duration
}
interface ExperimentBudget {
  costUsd: number                                  // subject spend ceiling for the whole experiment
  judgeCostUsd?: number                            // judge spend, a separate dimension (K1 REQ-KRN-133)
  trials?: number; wallClock?: Duration
  allowTruncation: boolean                         // may start when the ceiling sum exceeds costUsd (§4.4)
}
interface ExperimentHandle {
  readonly id: ExperimentId
  progress(): AsyncIterable<ExperimentProgress>    // settled counts per cell, spend, guards; never interim verdicts (§5.7 rule 6)
  cancel(reason: string): Promise<void>            // operator stop; in-flight trials cancelled bottom-up (K1 REQ-KRN-122)
  result(): Promise<ExperimentResult>              // §6.1
}
```

### 4.3 Blocks, concurrent arms and order

- **Blocks.** A block is one case × one replicate index × one value of the model factor, and it contains every arm (cell) of that model. Its trials are dispatched together, so the incumbent and every challenger meet the same provider state, rate limits, time of day and cache warmth (OL-113 "concurrent incumbent arms"). A block whose cells span endpoints dispatches them in parallel; when concurrency limits forbid that, the arms inside the block run in a seeded random order.
- **Replicate-major order.** Blocks run in passes: every case's k = 1 blocks first (in a seeded random order), then k = 2, and so on. If an experiment stops early, every case has the same number of replicates in every arm, so the truncated data stay balanced and paired (§4.4). Within a pass, model blocks are interleaved, so a provider outage does not remove one model's late replicates only.
- **Randomisation is recorded.** The scheduler's seed and the resulting order are part of the trial plan artifact. A resumed experiment continues the recorded order; it never re-draws.
- **Cache state.** Trials of one plan share the stable-tier prompt cache (K2 §3.3), so cost and latency depend on order. E2's answer to K2 open question 8 is both: randomise (the order above) and record each trial's cache-read ratio from K4 `UsageRecord` as a covariate in P-eval. The primary analysis does not adjust for it. A diagnostic reports the cost difference by cache-read quartile, and a large arm difference in cache-read ratio is flagged `cache_imbalance` (§5.8).
- **Time strata.** Each block records its dispatch hour as a stratum key, available to the analysis (§5.4) and to drift checks.

### 4.4 The experiment budget

- **Reserve before dispatch.** The controller run binds a `BudgetMeter` (T3) whose vector is the `ExperimentBudget`. Before dispatching a block, the scheduler reserves, for each trial, the cell's per-trial cost ceiling (from the RunSettings vector) plus the declared overshoot (K1 REQ-KRN-113: one call's estimate error). If the remainder cannot cover the block, the block is not dispatched and scheduling stops with `budget.limit.exhausted` on the controller run. This is K1's reserve-then-consume rule applied one level up (F18).
- **Consume after.** When a trial run ends, its `budget.usage.consumed` events (purpose-tagged, K1 REQ-KRN-133) are summed into the controller's meter and the unused reservation is released. Judge usage (purpose `judge`) is charged to `judgeCostUsd`, never to the subject budget.
- **Unpriced means refused.** A cell whose model has no price record cannot have a cost ceiling and is refused `unpriced` at expansion (K1 REQ-KRN-114). A trial whose usage arrives `unavailable` is charged its full reservation, never zero (K4 F5).
- **Pre-flight.** `plan()` prints the planned trials, the expected cost (from the token model or a pilot) and the ceiling cost (trials × (ceiling + overshoot)) before anything runs. `start` refuses when the ceiling cost exceeds `costUsd`, unless `allowTruncation` is set; in that case the replicate-major order guarantees balanced partial data.
- **Exhaustion.** In-flight trials finish under their own envelopes; nothing new is dispatched. The analysis runs on complete blocks only. If any arm has fewer scored trials than planned, every verdict is INCONCLUSIVE with the flag `truncated` unless the plan's power target is still met at the achieved counts (§5.7 rule 5).

### 4.5 Re-runs and exclusions by cause

| Trial ending (K1 cause; E1 reason) | Treatment | Re-run? |
|---|---|---|
| `subject` (any reason, including `budget_exhausted` and `refused/model_refusal`) | scored by the primary scorer | never (re-running on outcome would select) |
| `infrastructure` (provider error after retries, sandbox lost, ledger unavailable, enforcement unavailable) | not-scorable, reason class infrastructure | yes, up to `maxRerunsPerTrial`, as a new attempt with `rerunOf`, in the same block position |
| `instrument` (validator or scorer could not produce a verdict) | not-scorable, reason class instrument | no; offline re-scoring if the transcript is complete (E1 REQ-EVAL-120) |
| `policy` (definition invalid, unsupported requirement, unpriced, denied at admission) | not-scorable; if it recurs across a cell, the cell is stopped as a design error (`cell_policy_failure`) | no |
| `operator` (cancelled) | excluded from the comparison, counted | no (an experiment-level cancel truncates, §4.4) |
| `unknown` (`failed/internal`) | not-scorable, reason `unknown_cause`, counted by the guard | no |
| any, with drift (§3.5 rule 3) | not-scorable, reason `cell_drift` | yes, once, if the drift was a routed-upstream fallback; otherwise the cell stops |

A re-run is allowed for infrastructure causes because those trials produced no outcome, so re-running them cannot select on the outcome. Re-runs are capped so that an unreliable provider shows up as missingness, which the guard of §5.8 then sees.

### 4.6 State transitions (one trial)

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> Reserved: block reservation admitted by the experiment meter
  Planned --> Unrun: budget exhausted or experiment cancelled before dispatch
  Reserved --> Dispatched: runner.run() returned runId (header committed with correlate and causes)
  Dispatched --> Ended: trial run's terminal event (K1 TerminalOutcome with cause)
  Dispatched --> Lost: runner failed before a header (no run) → counted as infrastructure
  Ended --> Scored: cause subject and primary scorer scored
  Ended --> NotScorable: cause infrastructure, instrument, policy or unknown; or scorer not-scorable; or cell_drift
  Ended --> Excluded: cause operator
  NotScorable --> Planned: infrastructure (or upstream drift) and attempts < 1 + maxReruns → new attempt
  Lost --> Planned: attempts < 1 + maxReruns
  Scored --> [*]
  NotScorable --> [*]
  Excluded --> [*]
  Unrun --> [*]
```

### 4.7 Producers and consumers

- **Produces:** trial runs (through the runner), controller-run events (`experiments.block.*`, `experiments.trial.rerun`, `budget.*` on the controller run), progress views.
- **Consumes:** the trial plan (E2-A), each trial run's header and terminal events (R2 `LedgerReader`), score records (E1/E3), usage records (K4, T3), drift facts (K4 `responseModel`, gateway upstream; H1 reported version and fidelity observations).

### 4.8 Failure and recovery

- **Controller crash.** The controller run is fenced (R2 F2). On `resume`, E2-B folds the controller run, then lists trial runs by `correlate.experiment` (P-search). A block recorded as dispatched whose trial runs exist is not re-dispatched; a dispatched trial with no run header is `Lost` and follows the re-run rule; reservations without a settle are reconciled from the trial runs' usage (K1 `budget.reservation.released` semantics). Dispatch is idempotent because the trial id is in the run's correlate keys and the runner refuses a second live run for the same trial attempt.
- **Trial run suspended** (a driver stop inside the trial, K1 §6.2): the trial stays `Dispatched`; the runner's own resume (R4) continues it; a trial still suspended at the experiment's wall-clock limit is cancelled and counted as infrastructure.
- **Provider outage.** Blocks for that endpoint stall; other models' blocks continue within the pass; infrastructure failures re-run up to the cap; the guard then reports the missingness.
- **Budget meter unavailable.** Scheduling stops (fail closed); no trial is dispatched without a reservation.

### 4.9 Authority and security obligations

- The scheduler holds no authority over trials: each trial's run is admitted by its own authority policy and approval mode (S3). The controller run has no exec capability and makes no model calls.
- An `automated` approval mode names the approver by identity and digest, and S3 admits it only for approval classes that allow automated answers (S3 §4: "automated approvals are admissible only for classes that allow them").
- Trial runs receive credentials only through their plan's secret references (K7 REQ-KRN-213); the scheduler never sees them.

### 4.10 Resource expectations

The controller run appends about two events per block plus one per re-run and the analysis events: for §7, 1,800 blocks give about 3,600 events, under R2's proposed warn threshold of 10,000 events per run (REQ-RUN-248). Larger experiments roll over with `ledger.run.continued` (K1 §6.3 row 33). Scheduling overhead is negligible against trial wall time (minutes per trial); no measurement is claimed.

### 4.11 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E2-B1 | With a fixture runner, every block dispatches all its arms before the next block starts, k = 1 completes for all cases before any k = 2, and the order is reproduced bit-for-bit from the recorded seed | fixture-verified | C1 · round 2 |
| AC-E2-B2 | A budget that covers 40 % of the ceiling sum stops dispatch at a block boundary, leaves every arm with equal per-case replicate counts, and yields INCONCLUSIVE `truncated` | fixture-verified | C1 · round 2 |
| AC-E2-B3 | Killing the controller mid-experiment and resuming dispatches no trial twice and reconciles every reservation | fixture-verified | C1 · round 2 |
| AC-E2-B4 | Infrastructure endings are re-run at most twice; subject endings never; instrument endings are re-scored offline when the transcript is complete | fixture-verified | C1 · round 2 |
| AC-E2-B5 | A live pilot (§7.6) on three providers runs concurrent blocks under per-endpoint limits with a pinned OpenRouter upstream and records every call's routed upstream | live-executed | C1 · round 2 |

### 4.12 Tier hypothesis and build round

C1, build round 2. The C0 parts it needs are the ledger, the run header with correlate keys and plan digests, cause-typed terminal outcomes, purpose-tagged usage and the `budget` meter.

Requirements: REQ-EVAL-214 to REQ-EVAL-219 and REQ-EVAL-245.

## 5. Part E2-C — the statistics plan and verdict rules

### 5.1 Responsibility, estimand and boundary

E2-C is a pure function from trial records and a pre-registered analysis plan to estimates, intervals, verdicts and flags. It never schedules or scores.

- **Estimand.** For a comparison of challenger B with incumbent A on metric m, Δ is the case-average difference E_case[ E(m | case, B) − E(m | case, A) ] over the case population the dataset version and split represent (F2). Equal weight per case is the default; a declared stratum weighting is the only alternative.
- **Unit.** The case is the cluster and the exchangeable unit (F2, F6). Replicates are averaged within case and arm before anything else.
- **Concurrent incumbent.** Every comparison is against an incumbent arm run in the same blocks (§4.3). A comparison against a historical incumbent, or against a number from another experiment, is not a comparison and gets no verdict.

```ts
interface AnalysisPlan {
  schema: 'heniochos/analysis@1'
  primary: MetricSpec                                 // e.g. { id: 'success', scorer: 'verify#testsPass', statistic: 'mean' }
  secondary?: MetricSpec[]                            // e.g. cost per verified success, compaction spend, pass^k, p95 cost
  effect: { minimumDetectable: number; equivalenceMargin: number }   // declared before the first trial (F7)
  test: { kind: 'case-swap'; permutations: number; strata?: StratumKey[] }   // default permutations 10_000 (F5)
  multiplicity: { control: 'holm-fwer' | 'bh-fdr'; alpha: number }   // default holm-fwer, 0.05 (F8)
  power: { target: number; assumptions: VarianceAssumptions; source: 'declared' | { pilot: ExperimentId } }   // §5.9
  guards: { maxNotScorableRate: number; missingnessAlpha: number; minPairedCaseFraction: number }   // defaults 0.20, 0.05, 0.90
  holdout?: { split: SplitName; gate: HoldoutGateRef }                // §5.10
  interim: 'none' | { futility: { looks: number[] } }                 // §5.7 rule 6
  nonInferiority?: { metric: MetricId; margin: number }[]             // §5.7 rule 4
}
interface MetricSpec { id: MetricId; scorer?: ScorerRef; field?: P_EvalField; statistic: 'mean' | 'ratio' | 'pass^k' | `quantile:${number}`;
  direction: 'higher-better' | 'lower-better'; k?: number }
type Verdict = 'BETTER' | 'WORSE' | 'EQUIVALENT' | 'INCONCLUSIVE'
interface ComparisonResult {
  comparison: ComparisonId; metric: MetricId; verdict: Verdict
  estimate: number; interval: { level: number; lo: number; hi: number; method: 'test-inversion' }
  p: { difference: number; tostLower: number; tostUpper: number }; pAdjusted: { difference: number; tost: number }
  counts: { casesPaired: number; casesDropped: number; scored: [number, number]; notScorable: [number, number]; excluded: [number, number] }
  flags: VerdictFlag[]
  holdout?: { query: number; budgetLeft: number }
}
type VerdictFlag = 'detectableButBelowMargin' | 'nonInferior' | 'truncated' | 'differential_missingness' | 'excess_missingness'
  | 'cell_drift' | 'cache_imbalance' | 'identity_declared' | 'budget_unverified' | 'interim' | 'knob_effect_withdrawn' | 'comparability_annotated'
```

### 5.2 Scorability: what enters the analysis

E2 adopts K1's guidance (K1 §6.1; F16) and answers K1 open question 9 and E2's half of E1 open question 3:

| Trial | In the analysis as | Reason recorded |
|---|---|---|
| Run ended with cause `subject` and the primary scorer scored | the score | — |
| Cause `subject`, scorer `not-scorable` | missing | the scorer's E1 reason (instrument class) |
| Cause `infrastructure`, `instrument`, `policy` or `unknown` | missing | the cause and K1 reason (E1 REQ-EVAL-103 vocabulary) |
| Cause `operator` | excluded (neither score nor missing) | `operator_stop` |
| `cell_drift` (§3.5 rule 3) | missing | `cell_drift` |
| Precondition not met (`not-applicable`, for example no compaction happened) | excluded from this factor's comparisons only if the precondition is arm-invariant (rule below); otherwise scored as is | `not_applicable` |

- **The verifier is the outcome.** Every run that ended with a subject cause (`completed`, `budget_exhausted`, `refused/model_refusal`, subject `failed` reasons) is scored by the primary scorer, never by its own terminal label or in-loop verdict: a run stopped by a turn limit after the tests already passed scores as passed (H1 FND-H1-008), and a run whose in-loop validator was removed by an ablation is still scored by the offline scorer (K7 §5.8 A3).
- **Arm-invariant preconditions.** A trial may be dropped as `not-applicable` for a factor only if the factor cannot act before the precondition is decided and every level of the factor shares the precondition's knob values (for compaction, the same trigger values; F16). The engine checks this from the cells' resolved knobs: if the trigger knobs differ across levels, `not-applicable` is refused and those trials are analysed as ordinary trials (intention-to-treat).
- **Counts are always reported.** Every cell and comparison reports scored, not-scorable (by reason class) and excluded counts (E1 REQ-EVAL-103).

### 5.3 Per-case aggregation

1. For each comparison, case i and arm g, take the scored trials y_{i,g,1..K'} (K' ≤ K after missingness) and compute the per-case arm statistic: the mean for `mean` metrics, (Σ numerator, Σ denominator) for `ratio` metrics, the τ-bench estimator C(c, k)/C(K', k) for `pass^k` (F12).
2. A case enters the comparison if both arms have at least one scored trial; the per-case difference is d_i = s_{i,B} − s_{i,A}.
3. If fewer than `minPairedCaseFraction` of the planned cases enter, the verdict is INCONCLUSIVE with `excess_missingness`.
4. Trials are never pooled across cases as if independent (F2, F6).

### 5.4 Tests

- **Difference test (default).** A case-swap permutation test: under the null, swapping the arm labels of all of one case's trials leaves the joint distribution unchanged. For `mean` metrics this is the sign-flip of d_i with statistic T = Σ d_i; for `ratio` and `pass^k` metrics the swap is applied to the per-case arm statistics and the statistic recomputed. Two-sided p = (b + 1)/(m + 1) over m random swaps (default 10,000, seeded and recorded), or exact enumeration when 2^n ≤ m (F5). F6 measured that this keeps its level with replicates and case-by-arm heterogeneity.
- **Equivalence (TOST).** Two one-sided swap tests on the shifted differences, H₀: Δ ≤ −margin (test d_i + margin for "greater") and H₀: Δ ≥ +margin (test d_i − margin for "less"); p_tost = max of the two (F7). Shifting assumes the case differences are symmetric about Δ; this is a derivation, checked only in simulation (§7.4).
- **Non-inferiority.** The lower one-sided test alone, at a declared margin (§5.7 rule 4).
- **Strata.** With declared strata (task family, time stratum), swaps are still per case; the statistic is the sum over strata of stratum-weighted means. For a pooled comparison across a `within` factor (for example "eviction against summaries, averaged over the three models"), each case is swapped once in all its strata together, so its correlated outcomes on the three models move together (F6).
- **Sharp-null tests.** A trial-label permutation within case is allowed only for questions whose null really is "the label changes no trial" (an A/A check of the engine, a knob effect test on a stochastic observable). It is anti-conservative for average-effect questions (F6) and never produces a verdict.
- **Continuous and heavy-tailed metrics.** Cost, tokens and wall time use the same case-swap test on per-case means. Quantiles (p50, p90, p95 of per-trial cost) are reported per cell with distribution-free order-statistic intervals: a one-sided 95 % upper bound on a p95 needs at least 59 trials in the cell (1 − 0.95^59 ≥ 0.95; derivation). Quantile comparisons are secondary and use the case-swap test on per-case maxima only when declared.
- **Cost per verified success.** A `ratio` metric Σcost / Σsuccess per arm with the case-swap test on the ratio difference. Compaction spend (purpose `compaction`), validation, sub-call, retry and judge spend are separate columns (K1 REQ-KRN-133; K2 F16).

### 5.5 Intervals

- **Per-cell rates:** Wilson score intervals (F4); never the normal approximation.
- **Differences:** the 95 % interval by test inversion of the shifted swap test (the set of Δ₀ for which the two-sided test of d_i − Δ₀ does not reject), reported beside the verdict. The verdict itself comes from the tests in §5.4, not from the interval.
- **Optional:** a Beta-Bernoulli posterior for a single cell's rate (F4), reported as such and never used for a verdict at C1.
- **Not used:** CLT intervals on fewer than a few hundred cases, bootstrap intervals for verdicts, and any interval that pools K·n trials (F2, F4).

### 5.6 Multiplicity

- **The family** is declared in the spec: by default every confirmatory comparison on the primary metric. Holm's step-down procedure at FWER α (default 0.05) is applied separately to the family's difference p-values and to its TOST p-values (F8). The simulation measured a directional familywise error of 0.048 for the full verdict rule under the global null with 11 comparisons (§7.4).
- **Secondary metrics** form their own Holm family per metric, or are labelled descriptive. They never rescue a primary INCONCLUSIVE.
- **Exploratory experiments** may declare BH (FDR). Their BETTER and WORSE results are labelled `exploratory` and are not eligible for promotion (§6.4).
- **One family per experiment.** Two experiments on the same hypothesis do not share a family; a re-run of a failed confirmatory experiment is a new experiment whose spec records the earlier one, and I1 sees both (§6.4).

### 5.7 Verdict rules

For each comparison and declared metric, after adjustment:

1. **EQUIVALENT** if the adjusted TOST p ≤ α. If the adjusted difference p is also ≤ α, add `detectableButBelowMargin` (Lakens' "different and equivalent", F7).
2. Otherwise **BETTER** or **WORSE** if the adjusted difference p ≤ α, by the sign of the estimate in the metric's direction.
3. Otherwise **INCONCLUSIVE**.
4. **Non-inferiority** (declared per metric) adds `nonInferior` when the lower one-sided test rejects at the family-adjusted level; it never changes the verdict. A composite decision such as "promote if success is EQUIVALENT-or-BETTER or `nonInferior`, and cost is BETTER" is I1's rule, written over these verdicts (§6.4).
5. **Guards override.** Any of `truncated` (planned scored counts not reached and power target not met at the achieved counts), `differential_missingness`, `excess_missingness`, `cell_drift` above 5 % of a cell, or `knob_effect_withdrawn` turns BETTER, WORSE or EQUIVALENT into INCONCLUSIVE and keeps the flag (§5.8).
6. **Fixed horizon.** Verdicts are computed once, on the complete plan (F10). `progress()` exposes counts and spend only. A declared futility look may stop a confirmatory experiment, and its result is INCONCLUSIVE with `interim`; no look can produce BETTER.
7. **No single-sample verdicts.** A confirmatory comparison needs K ≥ 2 replicates and at least the planned number of paired cases; K = 1 designs are `exploratory` only (F3; A4 F19; OL-113).
8. **Hosted comparisons** carry `comparability_annotated` and H3's annotation list whenever either cell has a governance rule graded below **H** (H1 §6.3 rule 4).

### 5.8 Guards

| Guard | Test | Effect |
|---|---|---|
| Differential missingness | case-swap sign-flip on per-case differences in not-scorable fraction, two-sided at `missingnessAlpha` (F11) | INCONCLUSIVE, `differential_missingness` |
| Excess missingness | not-scorable rate above `maxNotScorableRate` in either arm, or paired cases below `minPairedCaseFraction` | INCONCLUSIVE, `excess_missingness` |
| Drift | `cell_drift` trials above 5 % of a cell | INCONCLUSIVE, `cell_drift` |
| Envelope | recorded envelope digest differs from the cell's | trial `not-scorable/cell_drift` (§3.4) |
| Cache imbalance | arm difference in mean cache-read ratio above 0.10 (diagnostic) | flag only, `cache_imbalance` |
| Truncation | scored counts below plan | INCONCLUSIVE, `truncated` (rule 5) |

### 5.9 Power analysis and planning

```ts
interface VarianceAssumptions { omega2: number; sigmaA2: number; sigmaB2: number; notScorableRate: number;
  source: 'declared' | { pilot: ExperimentId } | { prior: { query: PEvalQuery; at: Instant } } }
interface PowerPlan {
  perComparison: { comparison: ComparisonId; mde: number; power: number; method: 'miller-eq9' | 'simulation' }[]
  n: number; K: number; trials: number
  cost: { expectedUsd: number; ceilingUsd: number; basis: 'token-model' | 'pilot'; priceTable: Digest }
  family: { size: number; alphaPerTestLowerBound: number }        // α/m, Holm's first step
}
```

- **Analytic first.** Miller's eq. 9 with K replaced by K(1 − expected not-scorable rate) and α by α/m for a family of m (a lower bound on Holm's power) gives n for the declared minimum detectable effect and target power (F2).
- **Then simulation.** Because the swap test with its normal reference is slightly less powerful than eq. 9 predicts (simulated 0.84 against analytic 0.86 at n = 200, K = 3, δ = 0.10; §7.4), the planner confirms the chosen n by simulating the declared variance model with the actual test and Holm family, and reports the simulated power.
- **Variance from data when possible.** A pilot stage (§7.6) or prior P-eval rows on the same dataset and incumbent give ω² and σ², and the plan records which source it used (F3).
- **Refusal.** `plan()` marks a confirmatory design whose simulated power is below `power.target` (default 0.8) as `underpowered`, and `start` refuses it unless the spec is changed to `exploratory`.

### 5.10 Holdouts

- **Sealed split.** A dataset version's holdout split (E1 REQ-EVAL-105) is readable by experiments only through a holdout gate (F9). Tuning, pilots and exploratory experiments use the development split.
- **What the gate returns.** For a pre-registered confirmatory comparison, the gate returns the verdict, the estimate and its interval, and the counts; never per-case scores or trial transcripts, which stay in an erasure scope the experimenter cannot read until the holdout is retired (R2 REQ-RUN-221 dataset scopes).
- **Query budget.** Each holdout version carries a query budget (default 20 confirmatory comparisons, a declared number since the paper's bounds depend on holdout size). Each use appends `experiments.holdout.queried`. A spent holdout returns `holdout_spent` and cannot back a promotion until E5 or E4 supplies a fresh split.
- **Overfit check.** When a change was tuned on the development split, the gate also reports the development-split estimate; a holdout estimate below the development estimate by more than the planned MDE adds `holdout_gap` for I1 (Thresholdout's comparison of training and holdout means, F9).

### 5.11 Knob effect tests (OL-114, with K7)

K7's effect test is deterministic: a recorded fixture run twice with two knob values, asserting that a declared observable differs (K7 §5.6 rule 3). E2 adds the statistical version for observables that are stochastic (for example a summary-length cap whose effect shows only in live summaries): an A/B with the sharp-null within-case permutation test (§5.4), K ≥ 5 per case on at least 10 cases, where failing to reject is reported as *inert at this power*, never as "no effect". `expand` refuses a factor over a knob whose deterministic effect test has not passed for the installed `implDigest` (`knob_effect_untested`) or that is dormant in the plan (`knob_dormant`), as K7 REQ-KRN-215 requires.

### 5.12 Not shipped at C1

Group-sequential and always-valid designs, Bayesian verdicts, fractional factorial designs, response-adaptive allocation (bandits) and closed-testing or max-statistic multiplicity procedures are C2 candidates: each was either not read or would change what a verdict means. Response-adaptive allocation in particular conflicts with the concurrent-incumbent and fixed-horizon rules.

### 5.13 Producers and consumers, failure, authority, resources

- **Consumers:** I1 (verdicts and flags), I3 (removal-test verdicts), U3 (result views), E4 (analysis digest in bundles), X2 scenario S-k (holdout).
- **Failure:** the analysis is pure; a malformed trial record is reported with its trial id and excluded as `unknown_cause`, never silently dropped.
- **Authority:** none; the analysis reads only P-eval rows and score records. The holdout gate enforces the read restriction for holdout trials.
- **Resources:** for §7, 11 comparisons × (1 difference + 2 TOST) × 10,000 swaps × 200 cases is about 66 million additions, well under a second in a single Node process (the simulation ran 1,000 such families in about ten seconds with the normal reference).

### 5.14 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E2-C1 | On fixture trial records, `analyze` returns bit-identical results for the same plan and seed, and the p-values equal (b + 1)/(m + 1) of an independent reference implementation | fixture-verified | C1 · round 2 |
| AC-E2-C2 | On simulated nulls with K = 5 and interaction spread 1.0 (the spike's model), the case-swap test rejects at most 0.06 of 1,000 experiments while the trial-label permutation exceeds 0.07 (the regression guard for F6) | fixture-verified | C1 · round 2 |
| AC-E2-C3 | The four verdicts and every guard flag of §5.7–§5.8 are produced by fixtures; zero-filled not-scorable trials are impossible to request | fixture-verified | C1 · round 2 |
| AC-E2-C4 | An A/A experiment (identical incumbent and challenger cells) on a live cheap model yields no BETTER or WORSE across its family, and EQUIVALENT or INCONCLUSIVE otherwise | live-executed | C1 · round 2 |
| AC-E2-C5 | The holdout gate never returns per-case data, counts each query, and refuses a spent holdout | fixture-verified | C1 · round 2 |

### 5.15 Tier hypothesis and build round

C1, build round 2 (with E2-A and E2-B). The holdout gate is C1 for its read restriction and query counting; holdout refresh is E5's (C2).

Requirements: REQ-EVAL-211 to REQ-EVAL-213 and REQ-EVAL-220 to REQ-EVAL-238.

## 6. Part E2-D — results, the ledger and reproducible bundles

### 6.1 Responsibility and the result record

E2-D ties an experiment's results to ledger runs and hands E4 what a reproducible bundle must contain. It owns the controller run and its event kinds, the `ExperimentResult` record, the P-eval columns experiments add, and the bundle manifest's experiment section. E4 owns the bundle format, signing, environment capture and integrity checks; I1 owns what is done with a verdict.

```ts
interface ExperimentResult {
  schema: 'heniochos/experiment-result@1'
  experiment: ExperimentId; specDigest: Digest; designDigest: Digest; analysisPlanDigest: Digest; trialPlanDigest: Digest
  engine: { package: string; version: SemVer; implDigest: Digest }
  seeds: { schedule: number; analysis: number }
  cells: { key: CellKey; levels: Record<FactorId, LevelId>; planDigest: Digest; counts: Counts; metrics: Record<MetricId, CellStat> }[]
  comparisons: ComparisonResult[]                       // §5.1
  family: { control: 'holm-fwer' | 'bh-fdr'; alpha: number; size: number }
  spend: { subjectUsd: number; judgeUsd: number; byPurpose: Record<UsagePurpose, number>; provenance: 'reported' | 'estimated' | 'mixed' }
  holdout?: { version: Digest; queries: number; budgetLeft: number }
  trials: { table: ArtifactRef; digest: Digest }        // one row per trial attempt: trial id, run id, head hash, outcome class, score, cost
  truncated: boolean; status: 'concluded' | 'truncated' | 'cancelled'
}
interface CellStat { n: number; mean?: number; wilson95?: [number, number]; passAtK?: Record<number, number>; quantiles?: Record<string, { value: number; upper95?: number }> }
```

### 6.2 Ledger events

**The controller run.** `start` creates one run per experiment, written only by the scheduler (single fenced writer, R2 F2). Its header is the hand-rolled-loop header `[ledger.run.created, ledger.run.started]` (R2 §3.5), with `correlate.experiment` set to its own run id, `participantClass: 'native'` and an `effectiveEnvelope` equal to the experiment budget (open question 2 asks X1 to confirm this shape). Its events, owned by the part `experiments` (A3 REQ-ARCH-121; R1 family 14):

| Kind | When | Body (metadata; artifacts by reference) | Retention |
|---|---|---|---|
| `experiments.design.bound` | after the header | spec, expanded design and trial plan artifacts with digests; analysis-plan digest; seeds; refused cells with codes | audit |
| `experiments.power.planned` | before the first dispatch | `PowerPlan` (n, K, power per comparison, expected and ceiling cost, variance source, price table digest) | audit |
| `budget.reservation.made` / `budget.usage.consumed` / `budget.limit.exhausted` | per block (owner `budget`, K1 §5.12) | reservation per trial; consumption by purpose; exhaustion | as K1 §7.1 declares |
| `experiments.block.dispatched` | per block | block id, stage, trial ids with run ids, dispatch hour | eval |
| `experiments.block.settled` | per block | per trial: outcome class (scored, not-scorable with reason class, excluded), primary score, cost, drift facts | eval |
| `experiments.trial.rerun` | per re-run | trial, attempt, `rerunOf`, cause | eval |
| `experiments.holdout.queried` | per holdout use | holdout version, comparison, verdict, budget left | audit |
| `experiments.analysis.recorded` | once (or per stage) | `ExperimentResult` artifact and digest; guard results | audit |
| `experiments.verdict.recorded` | per comparison × metric | `ComparisonResult` (verdict, estimate, interval, adjusted p, flags) | audit |
| `experiments.bundle.sealed` | after E4 seals | bundle manifest digest and E4's signature reference | audit |
| terminal lifecycle event | end | `completed` with the extension reason `_experiments.concluded`, `budget_exhausted` (truncated), `cancelled`, or `failed` with cause (K1 §6.1 types and extension rule) | — |

**Trial runs.** Each trial is an ordinary top-level run (not a child run; F18 counter-evidence). Its header carries `correlate { experiment, cell: CellKey, trial: TrialId, case: CaseId }` and `causes: [the experiments.block.dispatched event]` (R2 §3.3), then the usual `compose.plan.bound` with the cell's plan digest and binding digests (R2 REQ-RUN-202), and `kernel.strategy.bound` for native kernel runs. E2 adds no event inside trial runs.

**Scores.** E2 reads score records by trial id through `ScoreReader` and P-eval. Where E1/E3 append score events relative to the trial's closed run (the terminal event is the run's last, R2 REQ-RUN-214) is E3's to fix (open question 4).

**P-eval columns (R2 §6.3, owner E1/E2/E5).** Experiments add to the per-trial wide row: experiment, cell key, trial, case, k, attempt, block, stage, dispatch hour, outcome class, primary score, cause and reason, cost by purpose, cache-read ratio, compactions, drift flags. P-eval is a projection: `analyze` can be re-run from the ledger at any time, and the ledger, not P-eval, is the source of truth (R2 §6.1).

### 6.3 Reproducible bundles (the hand-off to E4)

A bundle reproduces an experiment's *analysis* exactly and its *execution* statistically. Model sampling and provider-side updates make bit-identical re-execution impossible (K7 F7 counter-evidence (b)), so the bundle promises what can be checked:

| Bundle content (experiment section) | Why | Owner of the bytes |
|---|---|---|
| `ExperimentSpec`, `ExpandedDesign`, trial plan, analysis plan (digests and artifacts) | re-expansion and re-analysis | E2 |
| Every cell's resolved plan artifact and `CellKeyInputs`; the RunSettings document; profile, price and capability tables by digest | identifies what ran; the plan digests rebind | K7, K4 |
| Dataset version digest, split assignment rule, case digests (E1 REQ-EVAL-104, -105) | the case population | E1/E3 |
| Scorer declarations and versions; judge pins (E1 REQ-EVAL-100, -112) | the measurement instrument | E1/E4 |
| Trial table (run id, head hash, outcome class, score, cost per attempt) | binds results to ledger runs; each run's chain verifies to its head (R2 REQ-RUN-230) | E2, R2 |
| Signed run-head statements for the controller run and every trial run (R2 REQ-RUN-231, C1) | tamper evidence | R2/E4 |
| `ExperimentResult` and the analysis seed | re-analysis must reproduce it bit for bit | E2 |
| Engine package identity and digest; Heniochos versions | the analysis code | U1/E4 |
| Optional: an export of the trial runs (JSONL with head hashes, R2 REQ-RUN-247) under an export profile with no captured content by default (R2 REQ-RUN-227) | offline re-analysis and re-scoring | R2/E4 |

Checks a bundle consumer can run: re-expansion of the spec reproduces every `CellKey`; re-analysis from the trial table and seed reproduces `ExperimentResult` byte for byte; every trial run's chain verifies against its signed head; re-execution of a sample of trials yields outcomes whose distribution the original verdict's interval covers (a statistical check, labelled as such).

### 6.4 What a verdict is allowed to mean downstream

- E2 never promotes, retires or rolls back anything. It records verdicts. I1 decides, and I3 decides for profile rules.
- A verdict is **promotion-eligible** only if the experiment is `confirmatory`, the comparison is in the declared family, K ≥ 2, the verdict has none of `truncated`, `differential_missingness`, `excess_missingness`, `cell_drift`, `interim`, `identity_declared` or `budget_unverified`, and, where the promotion rule requires one, a holdout verdict exists. I1 may add rules; it may not relax these (OL-113: "no single-sample promotion or rollback").
- A rollback is also a comparison: reverting a promoted change needs a verdict of WORSE for the promoted cell against the restored one, not one bad production run.

### 6.5 Failure and recovery, authority, resources

- **Failure:** a lost artifact referenced by `experiments.design.bound` makes the experiment unresumable: the controller run ends `failed` with cause `infrastructure` and the extension reason `_experiments.artifact_missing` (K1 §6.1 extension rule); the trial runs stay valid and analysable by a new experiment record that points at them (analysis-only mode, §3.7).
- **Authority:** reading trial content for re-scoring is an authority decision (R2 open question 9, owned by S3/S4/L6); the result record and bundle carry no captured content by default.
- **Resources:** the trial table for §7 is 8,400 rows (well under 2 MB); bundle size is dominated by optional run exports, which E4 sizes.

### 6.6 Acceptance criteria

| # | Criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E2-D1 | A finished fixture experiment's controller run contains, in order, the header, `design.bound`, `power.planned`, block events, `analysis.recorded`, one `verdict.recorded` per comparison and metric, and its terminal event; every trial run's header carries the correlate keys and a `causes` link to its dispatch event | fixture-verified | C1 · round 2 |
| AC-E2-D2 | Deleting P-eval and rebuilding it from the ledger reproduces `ExperimentResult` bit for bit | fixture-verified | C1 · round 2 |
| AC-E2-D3 | A bundle built from the §7 pilot re-expands to the same cell keys, re-analyses to the same result, and verifies every run chain | fixture-verified (live data from the pilot) | C1 · round 2 |
| AC-E2-D4 | A verdict carrying any blocking flag of §6.4 is reported as not promotion-eligible | fixture-verified | C1 · round 2 |

### 6.7 Tier hypothesis and build round

C1, build round 2. Signed heads are R2's C1 work (REQ-RUN-231). The bundle format is E4's (C1).

Requirements: REQ-EVAL-240 to REQ-EVAL-244.

## 7. Worked example: a compaction-strategy comparison across three models (scenario S-d)

This section is the unit's acceptance item. It sizes K2's S-d design (K2 §5.5(c), AC-K2-15) with the engine of §3–§6. Every number comes from `spikes/E2-power-sim/` (model-free, local, $0) or from the price pages of F14; the measurement sheet `docs/design/E2_artifacts/spike-power-sim.md` records commands, inputs, raw tables and limitations. **No trial was run.** The variance and token inputs are declared assumptions that the pilot stage (§7.6) replaces with measurements.

### 7.1 Question and hypotheses

At matched budgets, does the compaction chain change verified task success on coding cases that force compaction, per model, and does the ranking change across models? K2's hypotheses: H-K2-1 (the state carrier lowers post-compaction regressions at equal success), H-K2-2 (eviction mode is not worse than model summaries and is cheaper), H-K2-3 (provider-native is cheapest per compaction and regresses most), H-K2-4 (the ranking changes across the three models).

### 7.2 Design

| Element | Choice | Source |
|---|---|---|
| Factor `compaction` (kind `overlay`) | L0 `summarize-oldest` (incumbent, the C0 strategy); L1 `summarize-oldest` in model-free eviction mode; L2 `clear-tool-results` then `summarize-oldest`; L3 `provider-native`; L4 `summarize-oldest` with `stateCarrier: 'off'` | K2 §4.4, §5.3, §5.5(c) |
| Factor `model` (kind `model`) | `claude-haiku-5-5` (Anthropic); `gpt-6-luna` (OpenAI, standard tier); `deepseek/deepseek-v4-flash` via OpenRouter pinned to DeepInfra fp8 with fallbacks off | cheapest tier per provider (CONVENTIONS §9.4); F14 |
| Structural hole | L3 × DeepSeek: `capability_unavailable` (no native compaction capability on that route) | K2 §4.5 |
| Cells | 5 + 5 + 4 = 14 | §3.5 |
| Purpose | `research` (L4 uses a research-only knob; K2 §5.3). A confirmatory run without L4 has 11 cells and 8 comparisons | §3.5 rule 7 |
| Comparison group | vary `compaction`, incumbent L0, within `model` | §3.5 rule 4 |
| Family | 4 + 4 + 3 = 11 comparisons on the primary metric, Holm at FWER 0.05 | F8 |
| Primary metric | verified success by the sandboxed test-command scorer (E1 REQ-EVAL-117) | F16 |
| Effect sizes | minimum detectable effect δ = 0.10 (absolute); equivalence margin 0.10 | F7 |
| Shared RunSettings | steps 80; a declared effective window of 64,000 tokens for every model (trigger 0.8, target 0.45, so compaction fires at 51,200 tokens and every prompt stays below Haiku 5.5's 100,000-token tier and OpenAI's 272K tier); cost ceiling USD 0.25 per trial, above the no-cache cost so a caching failure cannot become `budget_exhausted`; `approvals: unattended` | K2 §4.5 (`windowProvenance: 'declared'`); F14; F17 |
| Precondition | the forced trigger is shared by every level, so trials that never compact are rare and the not-applicable rule holds (F16); L2's `clear-tool-results` must share the trigger values, or it is analysed intention-to-treat | §5.2 |
| Cases | compaction-forcing coding cases from the C0 domain (Harbor/Terminal-Bench style through E3), development split for the pilot, holdout split for any promotion | E3; §5.10 |

### 7.3 Assumptions and variance sources

| Source of variance | How the design handles it | Assumed size |
|---|---|---|
| Case difficulty (some cases always pass, some never) | removed by pairing arms on the same case (F2) | logit spread σ_case = 1.5 |
| Within-case trial randomness (sampling, tool timing) | reduced by K replicates (F2, F3) | from the Bernoulli model: σ_A² ≈ 0.175 at p₀ = 0.5 |
| Case-by-arm interaction (a level helps some cases, hurts others) | not reducible by K; only more cases help | logit spread σ_int = 0.5, giving ω² ≈ 0.010 |
| Instrument failures (verifier flake, sandbox loss) | not-scorable, excluded and counted; guard (F11) | 5 % of trials, at random |
| Provider state and time of day | concurrent arms in blocks; time strata (§4.3) | not modelled |
| Prompt-cache order effects | randomised order; cache-read ratio as covariate (§4.3) | not modelled |
| Routed upstream and quantisation (OpenRouter) | pinned route; drift ends the trial `cell_drift` (§3.5) | not modelled |
| Model snapshot updates | response model checked per call (§3.5) | not modelled |
| Baseline success per model | 0.45 (Haiku), 0.50 (luna), 0.40 (DeepSeek) in the family run; 0.5 (the variance-maximising value) in the power grid | assumption |

The sensitivity grid (sheet §6.2) varies σ_case over 1.0–2.0, σ_int over 0.25–1.0 and p₀ over 0.3–0.5: Miller's eq. 9 then asks for n = 139–234 cases at K = 3 (n = 86–162 at K = 5) for δ = 0.10 at α = 0.05/11 and power 0.8.

### 7.4 Power, verdicts and error rates (simulated)

**Power of one comparison at Holm's first-step level α/11 = 0.0045** (a lower bound on Holm's power; case-level sign-flip with its normal reference, 2,000 simulated experiments per row; analytic eq. 9 in brackets):

| Cases n | K = 2 | K = 3 | K = 5 |
|---|---|---|---|
| 60 | 0.11 (0.14) | 0.18 (0.25) | 0.38 (0.45) |
| 100 | 0.25 (0.29) | 0.42 (0.47) | 0.70 (0.74) |
| 150 | 0.43 (0.49) | 0.64 (0.71) | 0.91 (0.93) |
| 200 | 0.61 (0.66) | 0.84 (0.86) | 0.98 (0.98) |

At δ = 0.15 the same grid reaches 0.88 at n = 100, K = 3. An exact sign-flip with 1,999 permutations agreed with the normal reference on 94–98 % of simulated experiments, with power within 0.01 (sheet §6.3).

**The full family** (11 comparisons, Holm on the difference and TOST p-values, four-outcome rule; 1,000 simulated experiments; true effects: L2 +0.10 on Haiku and DeepSeek, L3 −0.10 on Haiku and luna, L4 −0.10 on luna and −0.05 elsewhere, L1 +0.05 on DeepSeek, others 0):

| Design (per arm) | Trials | True Δ = ±0.10: correct BETTER/WORSE | True Δ = 0: EQUIVALENT | True Δ = ±0.05: correct direction / EQUIVALENT / INCONCLUSIVE | Wrong-direction verdicts |
|---|---|---|---|---|---|
| n = 100, K = 3 | 4,200 | 0.42–0.48 | 0.09 | 0.07–0.08 / 0.04–0.05 / 0.87–0.89 | ≤ 0.006 per comparison |
| n = 150, K = 3 | 6,300 | 0.70–0.76 | 0.50–0.52 | 0.14–0.15 / 0.16–0.19 / 0.66–0.71 | ≤ 0.005 |
| **n = 200, K = 3** | **8,400** | **0.87–0.90** | **0.79–0.82** | 0.22–0.26 / 0.25–0.31 / 0.45–0.49 | ≤ 0.005 |
| n = 100, K = 6 | 8,400 | 0.83–0.85 | 0.75–0.76 | 0.20–0.24 / 0.25–0.26 / 0.50–0.54 | ≤ 0.006 |
| n = 150, K = 5 | 10,500 | 0.93–0.95 | 0.90–0.92 | 0.30–0.33 / 0.34–0.38 / 0.29–0.35 | ≤ 0.008 |

Under the global null (all 11 true effects zero, n = 150, K = 3) the probability that the family contains any BETTER or WORSE verdict was 0.048 (Monte Carlo SE 0.007). A true effect of 0.05 lies inside the 0.10 margin, so EQUIVALENT is a correct verdict for it by declaration. The table shows the trade-off of F3: 100 cases × 6 replicates and 200 × 3 have the same trial count and nearly the same power, so a small curated case set can be compensated by replicates, at some loss.

### 7.5 Run count and cost

**Per trial** (token model of F15: 45 steps, 1.55 M input tokens of which 1.35 M cache reads, two compactions, 26,500 output tokens including summaries; list prices of F14):

| Model | L0, L2, L3, L4 | L1 (eviction, no summariser call) | Compaction spend in L0 | Without cache hits (L0) |
|---|---|---|---|---|
| `claude-haiku-5-5` | USD 0.0498 | USD 0.0388 | USD 0.011 | USD 0.205 |
| `gpt-6-luna` | USD 0.0498 | USD 0.0388 | USD 0.011 | USD 0.205 |
| `deepseek-v4-flash` (DeepInfra) | USD 0.0472 | USD 0.0384 | USD 0.009 | USD 0.144 |

L2 and L3 are priced like L0, which ignores L2's batched cache busts and L3's provider-side billing; both are what the pilot measures.

**Designs** (14 arms; expected cost with caching; ceiling = trials × (USD 0.25 + USD 0.01 overshoot)):

| n × K | Trials | Expected USD | Ceiling USD | Power at Δ = 0.10 (family) |
|---|---|---|---|---|
| 60 × 3 | 2,520 | 118 | 655 | about 0.2 |
| 100 × 3 | 4,200 | 197 | 1,092 | 0.42–0.48 |
| 150 × 3 | 6,300 | 295 | 1,638 | 0.70–0.76 |
| **200 × 3** | **8,400** | **394** | **2,184** | **0.87–0.90** |
| 100 × 6 | 8,400 | 394 | 2,184 | 0.83–0.85 |
| 150 × 5 | 10,500 | 492 | 2,730 | 0.93–0.95 |

**The recommended confirmatory design** is 200 cases × 3 replicates (or 100 × 6 if only about 100 good cases exist): 8,400 trials, power about 0.87 for a 10-point effect on each of 11 comparisons with familywise control, about USD 394 at list prices with caching, run with `allowTruncation` and an experiment budget of about USD 500 (the ceiling sum is a reservation bound, not an expectation). Sensitivities: without prompt-cache hits the same design costs about USD 1,550; with one mid-tier model in place of a cheap one (Claude Sonnet 5.5 at USD 0.86 per trial in place of Claude Haiku 5.5) that model's 3,000 trials alone cost about USD 2,580.

**Stage 2 (budget levels).** K1's three budget levels crossed with every cell would make 42 arms. The engine runs them as a separate experiment after stage 1: for each model, L0 and the stage-1 winner at 0.5× and 2× of the RunSettings vector (12 new arms). At 100 cases × 3 replicates that is 3,600 trials, about USD 170 if trials consume as at 1× (an assumption: at 2× the longer trials cost more, at 0.5× the cost ceiling halves).

**Against the program's own cap.** The confirmatory design is a build-round cost (C1, round 2), not a research spike: it is more than twice the whole Q-17 program cap of about USD 150. Nothing in this unit spent money.

### 7.6 Staging: pilot, then confirmatory

1. **Pilot** (`purpose: 'exploratory'`, development split): 30 cases × K = 2 on all 14 arms, 840 trials, about USD 39 expected (USD 218 ceiling). It measures what §7.3 assumes: per-case success rates (σ_case), per-case arm differences (ω²), not-scorable rates, steps, tokens and cache-read ratio per trial (the token model), compactions per trial and the share of trials that never compact. It produces estimates and no verdicts.
2. **Re-plan.** `plan()` re-runs eq. 9 and the simulation with the pilot's variance components and per-trial costs (`source: { pilot }`), and the confirmatory n and K are fixed before the first confirmatory trial.
3. **Confirmatory** (`purpose: 'research'` with L4, or `'confirmatory'` without it, holdout split): the sized design; one analysis; verdicts recorded once.
4. **H-K2-1 to H-K2-4** are read from the verdicts: H-K2-2 is "L1 EQUIVALENT-or-BETTER (or `nonInferior`) on success and BETTER on cost per verified success"; H-K2-3 is "L3 BETTER on compaction cost and WORSE on post-compaction regression rate"; H-K2-1 compares L0 with L4 on the K2 regression sensors (OBS-K2-006, §8); H-K2-4 is a model × level interaction, tested as a secondary comparison of the per-model differences (a case-swap test on the difference of differences between two models, its own Holm family).

### 7.7 What the example shows

- Detecting 10-point effects on 11 comparisons with familywise control needs about 600 scored trials per arm. With 3 replicates, 60 cases reach power 0.8 only for effects of roughly 18 points and 30 cases only for roughly 25 points under the same control (eq. 10 scaled from the grid's δ = 0.15 row, where 60 × 3 reaches 0.56; a derivation, not simulated at those effect sizes).
- The money is small per trial (about five cents) and large per experiment (hundreds of dollars), so the engine must print the run count and cost before spending (REQ-EVAL-218), and the pilot is the cheapest way to make the numbers real.
- Caching is the dominant cost sensitivity (a factor of 4), more than the choice among the three cheap models, so cache-read ratio is recorded per trial and the ceiling is set above the no-cache cost.

Requirements: REQ-EVAL-250 (the S-d reference experiment), REQ-EVAL-236 (pilot), REQ-EVAL-253 (per-request price tiers and a declared window); §8's designs ship as templates (REQ-EVAL-251) and the engine's first live step is the A/A check (REQ-EVAL-252).

## 8. Observation obligations: a design for each, none run

Nothing is run in this unit, so every obligation below stays `open`, under the unit that will run it, with this section as its design reference (superseding rows in the register block). Sizes come from the simulation's obligation part (sheet §6.8): n is the smallest number of cases, in steps of 5, whose simulated power for the stated effect reaches 0.8 under the default variance model of §7.3 at α/(family size); costs use the token model with Claude Haiku 5.5 list prices for three trial classes (a short coding trial with no compaction pressure, USD 0.0178; the S-d trial, USD 0.0498; a long trial with nine compactions, USD 0.0817). Each cost is an expectation with caching and assumes the incumbent's trial length; a pilot replaces both.

| Obligation | Runs it (earliest) | Factors and levels | Metric | Replicates and size | Power | Expected cost |
|---|---|---|---|---|---|---|
| **OBS-K1-001** strategy comparison | E2 with E3, build round 2 (C1) | strategy {tool-loop (incumbent), verify-retry, plan-execute} × budget level {0.5×, 1×, 2× of `default@1`}; one cheap model, then a second at C1 (H-K1-e) | verified success; secondary: cost per verified success, p50/p90/p95 cost, terminal-cause distribution, overshoot | 6 comparisons (2 challengers × 3 levels, each vs tool-loop at the same level); K = 3; n = 165 cases; 4,455 trials | 0.8 for Δ = 0.10 at α/6 (simulated) | about USD 80 at the short-trial price; verify-retry trials are longer, so the pilot re-prices |
| **OBS-K1-004** `default@1` calibration | E2 with U2, build round 2 | none new: the 1× tool-loop trials of OBS-K1-001 (495 trials) plus their 2× arm to see censoring | per budget dimension, the distribution of consumed budget among successful trials; share of failures that hit each ceiling | purpose `calibration` (no verdicts); a distribution-free one-sided 95 % bound on a p99 needs at least 299 trials, which 495 meet | n/a (estimation) | USD 0 beyond OBS-K1-001 |
| **OBS-K1-005** code-mode cost tail | E2 with K3, C1 after the isolate | strategy {tool-loop, code-mode with recursion depth 1} on long-context cases | p50/p90/p95 cost and tokens per trial; overshoot beyond the declared bound (count) | 30 cases × K = 4 = 120 trials per arm (≥ 59 per arm for a p95 upper bound); 0 overshoot events in 120 trials bounds the rate at 2.5 % (one-sided 95 %) | tails descriptive; per-case mean cost by case swap | about USD 20 at the long-trial price |
| **OBS-K3-001** deferral threshold | E2 with K3, C1 after `tool_search` | tool count {10, 25, 50, 200} × deferral {off, on} × model {three families} | verified success; cost per verified success; hydration events | 12 comparisons (on vs off per count per model); K = 3; n = 195; 14,040 trials. Staged per model family: 4 comparisons and about 4,700 trials each | 0.8 for Δ = 0.10 at α/12 | about USD 250 (underestimates the 200-tool loaded arm, whose declarations add tokens to every request) |
| **OBS-K3-002** edit variants | E2 with K3, C1 | edit {exact-unique (incumbent), drift-tolerant-cascade, apply-patch} × model {three families} | verified success; edit-error rate; cascade winning stage | 6 comparisons; K = 3; n = 175; 4,725 trials | 0.8 for Δ = 0.10 at α/6 | about USD 84 |
| **OBS-K4-008** retiring a profile rule | E2 at a C2 build round, with I3 (the rule's debt owner) | rule {present (incumbent), removed} on the rule's declared metric | the rule's metric | `removal-test` purpose; non-inferiority at margin 0.10: n = 85, K = 3, 510 trials; at margin 0.05: n = 340, 2,040 trials | 0.8 that a truly harmless removal is shown non-inferior (one-sided α = 0.05) | USD 9 (margin 0.10) or USD 36 (margin 0.05) |
| **OBS-K4-009** automatic cache hits | E2 with K4, build round 2, before any caching-rule experiment | route {OpenAI `gpt-6-luna`; OpenRouter implicit-cache route} × cache key {absent, present} | share of request pairs whose second request reports cached tokens; cached-token fraction | 40 request pairs per condition (the obligation asks ≥ 20), interleaved and spaced; Wilson intervals per condition | about 0.89 to detect a 30-point difference in hit rate (0.6 against 0.9) at α = 0.05 (two-proportion approximation) | USD 0.07 (320 calls) |
| **OBS-K2-001** probe kit | E2 with E3, C1 | chain {summarize-oldest, evict mode} × state block {on, off}; four seed types per case (constraint, fact, handle, progress) | per-seed adherence by deterministic checkers | 8 comparisons (on vs off per chain per seed type); K = 3; n = 85; 1,020 trials | 0.8 for Δ = 0.15 at α/8 | about USD 51 |
| **OBS-K2-003** summary growth | E2, C1 | template {three} × cap-and-replace {off, on} | summary tokens per update across ≥ 4 compactions; per-trial slope | 10 cases × K = 3 per cell, 180 long trials; comparison per template by case swap on per-case mean slope (3 comparisons, Holm) | not sized (no variance model for summary length); the obligation's N ≥ 3 is met | about USD 15 |
| **OBS-K2-006** regression sensors | E2, after the S-d experiment | none new: S-d trials | association between per-epoch sensor rates (a pre-registered sum of standardised rates) and trial failure, as an AUC | development-split S-d trials to fix the score, holdout-split trials to test it; within-case permutation of outcome labels (the null here is "no association at all", a sharp null, §5.4) | high with about 8,400 trials | USD 0 beyond S-d |
| **OBS-S3-003** approval rates | E2 with S7, build round 1 live runs, counted from the ledger (the engine itself is C1) | preset `heniochos/preset/coding@1` with vs without `readonly-commands@1`; approvals answered by a declared automated approver for `routine` classes so that runs continue and every ask is counted (F17) | asks per run by approval class and basis (`authority.*` events); share of runs with no ask | 20 tasks × K = 3 per arm (the obligation asks ≥ 5 × 3); Wilson intervals; per-case mean asks by case swap | descriptive (a UX measurement, no promotion) | about USD 2 |
| **OBS-P12-004** four-leg demonstration (shared) | X4 with E2, build round 2 | participant {native reference agent, hosted Claude Agent SDK on the same model}, one RunSettings, one sandbox and decision point, one scorer | verified success; ledger completeness | one matched comparison; 10 cases × K = 3 per arm | not powered: a mechanism demonstration whose verdict is expected to be INCONCLUSIVE, with H3's comparability annotations | about USD 1 plus hosted overhead (not priced) |
| **OBS-H1-001** fidelity at higher tiers (shared) | E3 with E2, first hosted trial batch | participant {Claude Agent SDK, Codex app-server} × model tier {cheap, mid} × task {H1 toy, one Harbor task}; frontier only with coordinator approval | deny-block rate; overshoot per run (USD); interrupt latency (ms); alternate-route attempts after a deny | N = 10 per cell (the obligation asks ≥ 3); zero failures in 10 bound the failure rate at 26 % (one-sided 95 %), in 30 at 9.5 % | descriptive bounds, not comparisons | about USD 13 (USD 12 of it the mid tier) |

**Rules shared by all of them.** Every design uses the engine of §3–§6: cells keyed by `CellKey`, a concurrent incumbent, replicate-major blocks, the case-swap test, Holm families and four-outcome verdicts, missingness guards, fixed horizons and the cause-based scorability table. Each paid design starts with a pilot of about 10 % of its trials (as in §7.6) to replace the variance and cost assumptions. Their summed expected cost at cheap-tier list prices (about USD 540, plus the S-d experiment's USD 394 and its pilot's USD 39) belongs to the build rounds, not to the research program's Q-17 cap.

**New obligations (proposed rows OBS-E2-001 … 003).**
- OBS-E2-001: the S-d pilot (30 cases × K = 2 × 14 arms, 840 trials, about USD 39) measures the variance components, not-scorable rates, per-trial tokens, cache-read ratio and compactions per trial that §7.3 assumed, and re-plans the confirmatory stage (E2, build round 2).
- OBS-E2-002: the live A/A check AC-E2-C4 (identical incumbent and challenger cells on a cheap model; no BETTER or WORSE across the family) (E2, build round 2).
- OBS-E2-003: thesis T3's value claim: on S-d and OBS-K1-001 data, how often does a naive mean-delta rule (Mastra's, P1 F13) choose differently from E2's verdicts, and how often does a single replicate per case reverse a verdict computed on all K? (E2 with X4, after the first confirmatory experiment; zero extra cost).

## 9. Answers to questions addressed to E2

| Question | Answer | Where |
|---|---|---|
| **K7 open question 12** (with H1): key cells by plan digest; refuse unidentified plans, dormant knobs and knobs with no passing effect test | **Yes**, with the plan digest extended by the envelope digest, binding digests, adapter, endpoint pin, approval mode and scorers into `CellKey`; the refusals are `plan_unidentified`, `knob_dormant`, `knob_effect_untested` | F13; §3.4–§3.5 |
| **H1 open question 5**: confirm §6.3's hosted cell identity and the participant-level comparability rule | **Confirmed.** Participant package, agent profile, fidelity record and knob digests sit inside the plan digest; reported-version drift ends the trial `cell_drift`; an observed fidelity drop stops the cell; native-against-hosted comparisons are allowed only when the varied factor is `participant` and carry H3's annotations | §3.5 rules 3 and 6; §5.7 rule 8 |
| **R2 open question 11**: cells keyed by `planDigest` plus the digest of the recorded `effectiveEnvelope` | **Confirmed**, plus the binding digests R2 puts on `compose.plan.bound` (price table, capability snapshot), because a cost ceiling fires against prices and thresholds read capabilities | F13; §3.3 `CellKeyInputs` |
| **FND-K7-018** (E2 side): the plan digest cannot see non-budget envelope knobs | Landed for E2: the envelope digest is in the key, so guards, timeouts and retry are attributable whatever shape U1 gives `RunSettings`. The body reconciliation remains U1's | §3.4; superseding row proposed |
| **K1 open question 9**: scorability by cause; refuse mismatched envelopes; set the budget levels | **Adopted** as §5.2's table (subject scored, infrastructure, instrument, policy and unknown not-scorable, operator excluded); `envelope_mismatch` refusal; budget levels 0.5×, 1×, 2× as a factor of kind `budget`, run as a second stage after the 1× comparison | §5.2; §3.5 rule 5; §7.5 |
| **K2 open question 8**: adopt S-d; not-applicable trials; shared prefix cache; H-K2-1 to H-K2-4; sensors in P-eval | **Adopted and sized** (§7). Not-applicable exclusion only for arm-invariant triggers. Cache: both randomise and record the cache-read ratio as a covariate. Hypotheses mapped to verdicts in §7.6. Sensors in P-eval and OBS-K2-006 | §5.2; §4.3; §7; §8 |
| **K4 open question 6**: adapter identity, request digest and profile digest in cell keys or attributes; refuse `due` rules | Adapter implementation digest **in the key**; profile digest in the key through the plan digest; request digest **an attribute** per call in P-eval (it varies with every case, so it cannot key a cell); `profile_rule_due` refused except in that rule's `removal-test` | §3.3; §3.5 rule 7 |
| **K3 open question 11**: deferral threshold, edit variant, value of schema repair, code-mode tail | Designs in §8 (OBS-K3-001, OBS-K3-002, OBS-K1-005). Schema repair: an overlay removing `args.repair` (the K7 §5.8 pattern), per model, with "valid as proposed", "valid after repair" and verified success as metrics, 3 comparisons at K = 3 and about 165 cases (the OBS-K1-001 sizing) | §8 |
| **S3 open question 16**: approval rates (OBS-S3-003) | Design in §8 with a declared automated approver so that every ask is counted without stalling runs (F17) | §8 |
| **E1 open question 3** (E2's half): the not-scorable reason vocabulary and which subject causes count as scored failures | E2 needs one reason class per not-scorable reason (subject, instrument, infrastructure, plus K1's policy, operator and unknown) and treats **every** subject ending as scored, with the verifier's verdict as the outcome (a budget-exhausted run whose tests pass scores as passed). K6 confirms the validator side | §5.2 |

## 10. Theses touched and outline obligations

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | **supports (structural)** | Experiments add a controller run, correlate keys and P-eval columns, and no store: results rebuild from the ledger (§6.2, AC-E2-D2). Volume is about two events per block (§4.10); not measured |
| T3 harness as an experimental factor | **supports the design; weakens "cheap enough to run routinely"** | Identified plans plus `CellKey` and the refusal list make every factor attributable (F13). But detecting 10-point effects on 11 comparisons costs about 8,400 trials and USD 400 at cheap-tier list prices (F15): routine for large effects or small families, not for fine-grained harness tuning. Whether verdicts change decisions is OBS-E2-003 |
| T4 hosted participants | **supports at participant level only** | Hosted cells are identified and comparable with natives only as whole participants, with annotations (§3.5 rule 6; H1 §6.3) |
| T5 profiles and assumption debt | **supports (design)** | A removal test is a sized non-inferiority experiment (OBS-K4-008: 510 trials at margin 0.10), and `due` rules are refused as factor levels |
| T6 verification as runtime | **supports (weak)** | The verifier's verdict, not the terminal label, is the outcome (§5.2), which keeps "exit 0" from being scored as success |
| T7 library of parts | **supports, conditionally** | `experiments` is adoptable with only `ledger` and `evals` (§3.7), at the price of declared identities and unverified budgets, which the verdicts say |
| T8 integration as moat | **supports (weak)** | No incumbent read ships the statistics (F1); the value of the conjunction is untested |
| T9 TS-first viability | **supports (weak)** | The whole analysis is plain TypeScript-shaped arithmetic; the model-free simulation (about 190,000 simulated experiments in all) ran in plain Node in under three minutes with no dependency |
| T2, T10 | **neutral** | E2 is C1 and adds nothing to C0; it gives T2's UX half a measurement design (OBS-S3-003) |

| Outline obligation | Disposition |
|---|---|
| OL-007 (evaluation and experimentation) | E2 share discharged: §3–§6 |
| OL-032 (harness configuration as a cheap, decision-changing factor) | **Partly**: attributable factors discharged (F13); "cheap" qualified by F15; "decision-changing" is OBS-E2-003 |
| OL-044 (gap 5, cross-harness comparability) | E2 share: participant-level comparison rule and pinned, identified cells (§3.5); annotations are H3's |
| OL-045 (gap 6, statistically sound governed self-improvement) | Statistics discharged (§5); governance is I1's, with §6.4's eligibility floor |
| OL-055 (prior-program lessons) | Eval-correctness and inert-knob lessons re-derived from public sources and measured (F2–F11) |
| OL-068 (factorial experiments, statistics, governed promotion) | Factorial specification, expansion, scheduling and statistics discharged; promotion to I1 |
| OL-113 (unscorable as missing; no single-sample promotion; concurrent incumbents, replicates, stratified permutation tests, holdouts, four-outcome verdict) | **Discharged** with public and measured support: F2, F5–F11, §5 |
| OL-114 (effect tests; inert knobs rejected) | E2 share: refusal of dormant and untested knobs; statistical effect tests for stochastic observables (§5.11); the kit is K7's and L7's |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How do factorial experiments over model × harness configuration × environment × budget × seed get specified, expanded, scheduled and budgeted? | §3 (spec schema, factor kinds incl. why seed is a blocking variable, expansion, `CellKey`, refusals, comparisons, standalone story), §4 (blocks, concurrent arms, replicate-major order, re-runs, experiment budget, recovery) | answered (design; nothing implemented or run against a model) |
| 2 | Which statistics ship (matched budgets, K replicates, stratified permutation tests, holdouts, multiple-comparison control, power analysis, a four-outcome verdict, not-scorable as missing)? | §5 (estimand, scorability, per-case aggregation, case-swap tests with strata, intervals, Holm, verdict rules, guards, power planner, holdout gate, effect tests); F2–F12 | answered; group-sequential, Bayesian and adaptive designs deferred to C2 (§5.12) |
| 3 | How do results tie to ledger runs and reproducible bundles (E4)? | §6 (controller run and `experiments.*` kinds, trial-run correlate keys and causes, P-eval columns, `ExperimentResult`, bundle experiment section and checks, promotion eligibility) | answered for E2's side; bundle format and signing are E4's (open question 5) |
| D | Deliverable: design note with an experiment spec schema, a statistics plan and verdict rules | §3.3, §5.1–§5.7 | answered |
| A | Acceptance: power and cost worked example for a compaction-strategy comparison across 3 models | §7 (design, assumptions and variance sources, effect size, replicates, Holm correction, run count, list-price cost, staging); simulation in `spikes/E2-power-sim/` | answered as planning numbers under declared assumptions; no trial was run |
| O | Observation obligations naming E2 (13) | §8 (a design per obligation, all kept `open`), register block | answered as designs; none satisfied |
| X | Questions addressed to E2 by K7, H1, R2, K1, K2, K4, K3, S3, E1 and FND-K7-018 | §9 | answered |

## What I did not examine

- **Any agent trial, model call or real benchmark case.** Every variance component, effect size, step count and token count in §7–§8 is an assumption. Disposition: observation obligation OBS-E2-001 (the S-d pilot) and the per-obligation pilots of §8.
- **Primary papers for Holm (1979), Hochberg (1988), Benjamini-Hochberg (1995) and Schuirmann (1987).** Only R's documentation and Lakens' primer were read. Disposition: out of scope for a design unit (behaviour of the procedures is documented and standard); O2's evaluation-science review lens may ask for them.
- **Closed-testing and max-statistic (Westfall-Young) multiplicity procedures, group-sequential and always-valid designs, Bayesian hierarchical models for clustered data** (the paper by Bowyer et al. recommends the last; F4). Disposition: deferred as C2 candidates (§5.12).
- **The validity of TOST through shifted sign-flips under asymmetric case differences.** The family simulation shows EQUIVALENT at the margin in only 0.003–0.014 of experiments (§7.4, true Δ = ±0.10), but no asymmetric-difference model was simulated. Disposition: L7 adds a simulation-based regression test (open question 11).
- **Time drift, cache-order effects, correlated failures across cases and provider outages** in the simulation. Disposition: measured by the pilot (OBS-E2-001).
- **The OpenAI long-context price of `gpt-6-luna`** behind the page's "Long" switch, and billed amounts on any provider. Disposition: out of scope (the example stays below both tier breaks by design; K4 owns price tables).
- **Audit clones and code.** No repository was read at code level; incumbent behaviour comes from accepted notes (P1 F13, E1). Disposition: none needed for a design unit.
- **Mastra and LangSmith experiment services, Braintrust's platform** (closed). Disposition: out of scope (closed services; E1 §2.6, P1 F13 counter-evidence).

## Open questions

No question blocks this note. One operator decision is proposed (question 1) because the designs here create spend that the research program's cap does not cover; it is needed before X4 fixes C1 live acceptance, not before E2 is accepted.

1. **Operator (proposed §Q row, next free id): a build-round budget for C1 experiments.** The S-d confirmatory experiment (USD 394 expected, plus a USD 39 pilot) and the §8 designs (about USD 540) total about USD 1,000 at cheap-tier list prices, outside the Q-17 research cap. Options: (A) authorise a C1 build-round experiment budget of about USD 1,000, released per experiment after its pilot re-plans it; (B) cap C1 live experiments at a smaller figure (for example USD 200) and accept larger minimum detectable effects (about 15 points instead of 10, §7.4) or fewer comparisons; (C) run only the pilots at C1 and defer confirmatory experiments to C2. Recommendation: (A), with the engine's pre-flight print and pilot re-plan as the per-experiment check. Consequences: (A) lets AC-K2-15, OBS-K1-001 and the T3 readout (OBS-E2-003) land at C1; (B) and (C) leave T3's value claim untested longer. Resolver: **operator**, via X4.
2. **X1: the controller-run shape.** Is an experiment's own record a run with the hand-rolled header `[created, started]` and `participantClass: 'native'` (§6.2), or does the ontology need a non-participant run class? Resolver: **X1** (R2 is accepted; U1 carries the `RunHeader` type).
3. **T3: an experiment-level budget meter.** Can the `budget` meter hold a vector for a run that reserves on behalf of other runs (one reservation per trial, consumption summed from the trial runs' `budget.usage.consumed`) without making trials child runs (§4.4; F18)? Resolver: **T3**.
4. **E3: where score events go.** A trial run's terminal event is its last (R2 REQ-RUN-214), but scorers run after it. Are score events appended to a scoring run linked by `causes`, to the system stream, or elsewhere? E2 reads scores by trial id either way. Resolver: **E3** (with E1's REQ-EVAL-115 judge-run link).
5. **E4: the bundle's experiment section.** Format, signing of the trial table, and how the statistical re-execution check is reported (§6.3). Resolver: **E4**.
6. **I1: eligibility and composite rules.** Confirm §6.4's floor (no promotion from `identity_declared`, `budget_unverified`, `truncated`, `interim` or missingness-flagged verdicts) and write the composite decision rules over verdicts (for example H-K2-2's "non-inferior on success and better on cost"). Resolver: **I1**.
7. **H3: machine-readable comparability annotations** on native-against-hosted verdicts (§5.7 rule 8). Resolver: **H3**.
8. **E5: holdout refresh.** Supplying a fresh holdout split when the gate reports `holdout_spent`, and the dataset erasure scope that keeps holdout transcripts unreadable (§5.10). Resolver: **E5**.
9. **U1: what is inside the plan digest.** Are the price table, capability snapshot and adapter implementation digest part of `ResolvedPlan` and so of the plan digest (K7 §4.3 lists the model reference only)? E2 hashes them separately into `CellKey` either way; U1 also reconciles the `RunSettings` body with K1's full envelope (FND-K7-018). Resolver: **U1**.
10. **K6: validator and scorer on one trial.** Confirm that a trial whose in-loop validator ended not-scorable still receives an offline primary score from the shared record (E1 REQ-EVAL-106), so that §5.2's "the verifier is the outcome" holds with K6's policies. Resolver: **K6**.
11. **L7: verification of the statistics.** An independent reference implementation for AC-E2-C1's p-values, the AC-E2-C2 simulation regression guard (case-swap level held, trial-label permutation inflated), and a TOST check under asymmetric case differences. Resolver: **L7**.
12. **S7: the automated approver for experiments.** The approver identity and the approval classes it may answer in unattended experiments and in OBS-S3-003 (F17). Resolver: **S7**.
13. **X4: tier placement.** Confirm that no part of `experiments` is C0 and that C0 records E2's inputs (plan and binding digests, `effectiveEnvelope`, correlate keys, cause classes, purpose-tagged usage) (§3.13). Resolver: **X4**.

## Spec requirements emitted

Proposed, within REQ-EVAL-200 … REQ-EVAL-299. The ids used are 200–245 and 250–253 (50 in all); 246–249 and 254–299 are unused. Each id cited in §§2–10 keeps the meaning it has there.

**Specification and expansion (E2-A)**
- REQ-EVAL-200 — An experiment is a versioned `ExperimentSpec` document (`heniochos/experiment@1`) naming its purpose, a base definition and one shared `RunSettings` pinned by digest, its factors, design, dataset version and split, scorers, replicate count, analysis plan, schedule, budget and approval mode; unknown keys are refused, and the spec's digest is recorded before any trial. · fixture-verified · C1 · F1, F13
- REQ-EVAL-201 — Factors have a closed set of kinds (overlay, participant, model with a pinned endpoint, profile, budget scale, environment, approvals, declared); seed is not a factor: the replicate index is a blocking variable, provider sampling seeds are model-binding knobs and generator seeds are environment levels. · fixture-verified · C1 · F2, F13
- REQ-EVAL-202 — Expansion is a full factorial with declared exclusions; every cell is compiled through `compose`, and a structurally unavailable combination is reported as not in the design with a typed reason, never counted as missing data. · fixture-verified · C1 · F13
- REQ-EVAL-203 — Every comparison group names one incumbent level; challengers are compared only with that incumbent, run concurrently in the same blocks, and never with a historical incumbent or a number from another experiment. · fixture-verified · C1 · F1, F2
- REQ-EVAL-204 — A cell is keyed by `CellKey`, the digest over its plan digest, the digest of its recorded execution envelope, its price-table and capability-snapshot digests, the adapter implementation digest, the pinned endpoint and upstream, the approval mode and the scorer versions; case, replicate, task input and reported participant version are not in the key. · fixture-verified · C1 · F13, F14, F17
- REQ-EVAL-205 — A trial whose recorded plan, envelope or binding digests, adapter, routed upstream, reported response model or reported participant version differ from its cell's ends `not-scorable/cell_drift`, and an observed fidelity-grade drop stops the cell. · fixture-verified · C1 · F13, F14
- REQ-EVAL-206 — Sampling parameters (temperature and the like) are knob levels of the model binding, never a variance-reduction device, and a provider sampling seed is a knob with an effect test, never a claim of determinism. · engineered · C1 · F2
- REQ-EVAL-207 — Expansion refuses cells with a closed set of typed codes (unidentified plan, dormant knob, knob without a passing effect test for the installed implementation, research-only knob outside a research experiment, `due` profile rule outside its removal test, component factor on a hosted participant, envelope or RunSettings mismatch, unpriced cost ceiling, unavailable capability, compile failure, declared exclusion), and a confirmatory expansion with any non-structural refusal fails whole. · fixture-verified · C1 · F13
- REQ-EVAL-208 — Every cell declares its approval mode (unattended, or an automated approver by identity and digest for the approval classes it may answer), the mode is part of the cell key, and a trial in which a human answered an ask is excluded from confirmatory comparisons unless the approval channel is the factor. · fixture-verified · C1 · F17
- REQ-EVAL-209 — A team using only `ledger` and `evals` can adopt `experiments` through declared factor identities, a `TrialRunner` seam and an analysis-only entry point over runs it already recorded, and the resulting verdicts carry `identity_declared` and, without the `budget` part, `budget_unverified`. · fixture-verified · C1 · F13, F18
- REQ-EVAL-210 — `experiments` ships a conformance kit with stages S0–S4 whose S2 scenario runs §3.7's standalone adoption against the shared bare loop with only `ledger` and `evals` loaded. · fixture-verified · C1 · F13

**Scorability**
- REQ-EVAL-211 — A trial enters the analysis by cause: subject endings are scored, infrastructure, instrument, policy, unknown and drift endings are missing data with their reason class, and operator endings are excluded; all three counts are reported per cell and comparison. · fixture-verified · C1 · F16
- REQ-EVAL-212 — A trial may be excluded as not-applicable for a factor only if the factor cannot act before the precondition is decided and every level shares the precondition's knob values; otherwise it is analysed as an ordinary trial. · fixture-verified · C1 · F16
- REQ-EVAL-213 — A trial's outcome is its primary scorer's verdict, never its terminal label or in-loop validator verdict. · fixture-verified · C1 · F16

**Scheduling and budgeting (E2-B)**
- REQ-EVAL-214 — The experiment budget is a meter on the controller run that reserves each trial's cost ceiling plus declared overshoot before dispatch, consumes the trial's purpose-tagged usage after it, charges judge usage to a separate dimension, refuses unpriced cells, and stops dispatch when the remainder cannot cover a block or the meter is unavailable. · fixture-verified · C1 · F18
- REQ-EVAL-215 — Trials run in blocks holding every arm of one model for one case and replicate, dispatched together; blocks run replicate-major in a seeded random order recorded in the trial plan, and a resumed experiment continues the recorded order. · fixture-verified · C1 · F2, F10
- REQ-EVAL-216 — Infrastructure endings (and routed-upstream drift) are re-run as new attempts up to a declared cap; subject endings are never re-run; instrument endings are re-scored offline when the transcript allows; policy endings that recur across a cell stop the cell. · fixture-verified · C1 · F11, F16
- REQ-EVAL-217 — The scheduler enforces per-endpoint concurrency and token-rate limits, dispatches only on pinned endpoints with fallbacks off, and records every call's routed upstream. · live-executed · C1 · F14
- REQ-EVAL-218 — Before any spend, the engine prints the planned trial count, the expected cost and the ceiling cost, and refuses to start when the ceiling sum exceeds the experiment budget unless truncation is explicitly allowed. · fixture-verified · C1 · F15
- REQ-EVAL-219 — Trial order is randomised and each trial's cache-read ratio is recorded as a covariate; an arm difference in mean cache-read ratio above 0.10 is flagged `cache_imbalance`. · fixture-verified · C1 · F15

**Statistics and verdicts (E2-C)**
- REQ-EVAL-220 — The unit of analysis is the case: scored replicates are averaged within case and arm, comparisons use paired per-case differences, and no verdict is computed from a test that treats a case's trials as independent. · fixture-verified · C1 · F2, F6
- REQ-EVAL-221 — The default test is the case-swap permutation test (the sign-flip of per-case differences for means), with flips per case inside declared strata and one shared flip per case for pooled comparisons; p-values are (b + 1)/(m + 1) with m = 10,000 seeded swaps by default, or exact enumeration when 2^n ≤ m. · fixture-verified · C1 · F5, F6
- REQ-EVAL-222 — A confirmatory comparison needs at least two replicates per case and arm and the planned number of paired cases; K = 1 designs are exploratory only, and no verdict comes from a single sample. · fixture-verified · C1 · F2, F3
- REQ-EVAL-223 — Trial-label permutation within cases is used only for sharp-null questions (knob effect tests on stochastic observables, A/A checks) and never yields a verdict. · fixture-verified · C1 · F6
- REQ-EVAL-224 — Per-cell rates carry Wilson intervals, comparison intervals come from inverting the shifted case-swap test, and neither CLT nor bootstrap intervals are verdict inputs. · fixture-verified · C1 · F4
- REQ-EVAL-225 — Every cell reports pass^k for each k ≤ K with the unbiased per-case estimator C(c, k)/C(n, k) averaged over cases, which also carries E1's per-case stability report (REQ-EVAL-111). · fixture-verified · C1 · F12
- REQ-EVAL-226 — `analyze` is a pure, seeded function of the trial records and the analysis plan, it reproduces its result bit for bit, and the analysis plan's digest is recorded before the first trial. · fixture-verified · C1 · F5
- REQ-EVAL-227 — Each comparison on each declared metric gets exactly one verdict, BETTER, WORSE, EQUIVALENT or INCONCLUSIVE, from a two-sided difference test and a TOST against an equivalence margin declared before the first trial; a significant effect inside the margin is EQUIVALENT with `detectableButBelowMargin`. · fixture-verified · C1 · F7
- REQ-EVAL-228 — A declared non-inferiority margin adds the `nonInferior` flag when its one-sided test rejects at the family-adjusted level and never changes the verdict; composite decisions over several verdicts belong to their consumer (I1, I3). · fixture-verified · C1 · F7
- REQ-EVAL-229 — Confirmatory families use Holm's step-down procedure at FWER 0.05 by default, applied separately to the difference and the TOST p-values; FDR control is allowed only for exploratory experiments, whose directional results are not promotion-eligible. · fixture-verified · C1 · F8
- REQ-EVAL-230 — Confirmatory experiments are fixed-horizon: verdicts are computed once on the complete plan, progress views show counts and spend only, and a declared futility look can end an experiment only as INCONCLUSIVE with `interim`. · fixture-verified · C1 · F10
- REQ-EVAL-231 — A dataset version's holdout split is readable by experiments only through a holdout gate that returns verdict, estimate, interval and counts for pre-registered comparisons (never per-case data), counts each query against a per-holdout budget, refuses a spent holdout, and reports the development-to-holdout gap. · fixture-verified · C1 · F9
- REQ-EVAL-232 — Not-scorable trials are excluded and counted, never zero-filled; every comparison runs a missingness guard (a case-swap test on per-case not-scorable fractions) and an excess-missingness check, and either turns the verdict INCONCLUSIVE with its flag. · fixture-verified · C1 · F11
- REQ-EVAL-233 — The two cells of a comparison must record identical execution envelopes except for a declared budget factor, all subject spend purposes are charged to the subject's vector, and judge spend is excluded and reported separately. · fixture-verified · C1 · F13
- REQ-EVAL-234 — Secondary metrics include cost per verified success as a ratio metric under the case-swap test, compaction, validation, sub-call and retry spend as separate columns, terminal-cause distributions, and per-cell p50, p90 and p95 of cost with distribution-free bounds (at least 59 trials for a one-sided 95 % bound on a p95). · fixture-verified · C1 · F12, F15
- REQ-EVAL-235 — The planner computes n from Miller's paired formula with an effective replicate count K(1 − expected not-scorable rate) and α divided by the family size, confirms it by simulating the declared variance model with the actual test and family, records the variance source (declared, pilot or prior P-eval data), and marks a confirmatory design below its power target (default 0.8) as underpowered, which `start` refuses. · fixture-verified · C1 · F2, F3, F15
- REQ-EVAL-236 — A paid confirmatory experiment is preceded by a pilot stage of about 10 % of its trials on the development split that produces estimates and no verdicts, and the confirmatory n and K are re-planned from the pilot's measured variance and cost before the first confirmatory trial. · live-executed · C1 · F15
- REQ-EVAL-237 — Verdict flags form a closed list (`detectableButBelowMargin`, `nonInferior`, `truncated`, `differential_missingness`, `excess_missingness`, `cell_drift`, `cache_imbalance`, `identity_declared`, `budget_unverified`, `interim`, `knob_effect_withdrawn`, `comparability_annotated`, `holdout_gap`), and truncation, missingness, drift above 5 % of a cell and a withdrawn effect test turn any verdict into INCONCLUSIVE. · fixture-verified · C1 · F10, F11, F13
- REQ-EVAL-238 — Knobs whose effect shows only in a stochastic observable get a statistical effect test (sharp-null permutation within case, K ≥ 5 on at least 10 cases), whose non-rejection is reported as inert at that power. · fixture-verified · C1 · F6
- REQ-EVAL-239 — A comparison between a native and a hosted cell is allowed only when the varied factor is the participant, and its verdict carries the comparability annotations for every governance rule graded below host-enforced in either cell. · fixture-verified · C1 · F13

**Results, ledger and bundles (E2-D)**
- REQ-EVAL-240 — Each experiment records its lifecycle on its own single-writer controller run (`experiments.design.bound`, `.power.planned`, `.block.dispatched`, `.block.settled`, `.trial.rerun`, `.holdout.queried`, `.analysis.recorded`, `.verdict.recorded`, `.bundle.sealed`, the `budget.*` kinds and a terminal outcome). · fixture-verified · C1 · F18
- REQ-EVAL-241 — Every trial is an ordinary top-level run whose header carries `correlate { experiment, cell, trial, case }` and a `causes` link to its dispatch event; E2 appends nothing inside trial runs and adds its columns to the P-eval wide rows. · fixture-verified · C1 · F18
- REQ-EVAL-242 — An experiment's result is an `ExperimentResult` record (digests of spec, design, trial plan and analysis plan; engine identity; seeds; per-cell statistics; comparison results; spend by purpose; the trial table), and rebuilding P-eval from the ledger and re-analysing reproduces it bit for bit. · fixture-verified · C1 · F18
- REQ-EVAL-243 — The bundle's experiment section carries the spec, design, trial and analysis plans, every cell's plan and key inputs, dataset, split, scorer and judge pins, the trial table with run ids and head hashes, the result with its seed and the engine identity, so that re-expansion and re-analysis reproduce exactly and re-execution is checked statistically. · fixture-verified · C1 · F13, F18
- REQ-EVAL-244 — E2 never promotes, retires or rolls back; a verdict is promotion-eligible only from a confirmatory experiment with K ≥ 2 and without the blocking flags of §6.4, and a rollback needs its own WORSE verdict. · engineered · C1 · F9, F10, F11
- REQ-EVAL-245 — A resumed controller run never dispatches a trial twice (dispatch is idempotent on the trial id in the run's correlate keys), treats a dispatched trial without a run header as lost infrastructure, and reconciles every open reservation from the trial runs' usage. · fixture-verified · C1 · F18

**Reference experiments**
- REQ-EVAL-250 — The S-d compaction comparison across three models ships as a published `ExperimentSpec` (§7.2) and runs live at C1 as a pilot followed by a re-planned confirmatory stage. · live-executed · C1 · F15
- REQ-EVAL-251 — The designs of §8 ship as `ExperimentSpec` templates with their sizing assumptions, for the units that run them. · engineered · C1 · F15
- REQ-EVAL-252 — Before its first confirmatory experiment the engine passes a live A/A check: identical incumbent and challenger cells on a cheap model yield no BETTER or WORSE verdict across the family. · live-executed · C1 · F6, F8
- REQ-EVAL-253 — Cost plans price each request at its own prompt-length tier from the recorded price table, and a cross-model comparison whose behaviour depends on the context window declares one effective window for every model. · fixture-verified · C1 · F14

## Proposed register entries

CSV fragments for the coordinator to merge (header rows match the register files). Obligation rows supersede the last row per id; their `status` stays `open` and the design reference is in `landing`.

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-E2-001,https://arxiv.org/html/2411.00640v1,Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations,arXiv (Evan Miller; Anthropic),2026-10-23T00:01:27Z,"arXiv 2411.00640v1 (1 Nov 2024); HTML sha256 a621e31708bc1acc5be9d683c8a6a88e11a1d78a43ef124efdf755be99cfd71e; text copy docs/planning/work/E2/fetched/miller-2411.00640v1.txt sha256 33330cc6ef64da6182f851891ea6fdf0a32dbb62c68c96bf620949a2c88a6c24",paper,"Read in full; CLT-based formulas (see SRC-E2-003 for small-N limits); no multiplicity or missing-data terms; author's employer is a model vendor"
SRC-E2-002,https://arxiv.org/pdf/1603.05766v1,Permutation p-values should never be zero: calculating exact p-values when permutations are randomly drawn,arXiv (Phipson; Smyth),2026-10-23T00:02:04Z,"arXiv 1603.05766v1 (18 Mar 2016; published Stat Appl Genet Mol Biol 2010); PDF sha256 127e1c2433e0ac0c310858254bc5b5de7dac2fef8fb28f17a5458d2235649973; text copy sha256 1384149fdf603449485def85c70b70f2332cf22dd00e7324cc56303ab8dbf8ad",paper,"Read in full where cited (§4-§7); genomics framing; does not address clustered data"
SRC-E2-003,https://arxiv.org/html/2503.01747v3,Position: Don't Use the CLT in LLM Evals With Fewer Than a Few Hundred Datapoints,arXiv (Bowyer; Aitchison; Ivanova),2026-10-23T00:02:04Z,"arXiv 2503.01747v3 (28 May 2025); HTML sha256 c7ad1cc61f368accfd0f3faf504e87298cf5990df5b336e7fba66d11064de188; text copy sha256 a6c96e8a745128f1f888d390ef6e04709f961810815ebd833043561d51383f01",paper,"Position paper; coverage from its own simulations; permutation tests not evaluated"
SRC-E2-004,https://arxiv.org/pdf/1506.02629v2,Generalization in Adaptive Data Analysis and Holdout Reuse,arXiv (Dwork; Feldman; Hardt; Pitassi; Reingold; Roth),2026-10-23T00:02:04Z,"arXiv 1506.02629v2 (25 Sep 2015); PDF sha256 dcfbb9aa401c62949123be2d74787c4f9cca48597f18860760ef1580ddb4bc71; text copy sha256 e9d4749ee2e73ba8c2421630f589b9cffb0f512c7d531abeb779d986b5125da7",paper,"Introduction and §1.1 read (mechanisms and guarantees as stated); proofs not read; i.i.d. assumptions"
SRC-E2-005,https://arxiv.org/abs/1502.04585,The Ladder: A Reliable Leaderboard for Machine Learning Competitions,arXiv (Blum; Hardt),2026-10-23T00:01:56Z,"arXiv 1502.04585 (16 Feb 2015); abstract page sha256 2fe184ffc65634261ae93c2192f98c41593fbea0b23675fdc858676a5b054a38",paper,Abstract only; supporting citation for holdout overfitting
SRC-E2-006,https://arxiv.org/html/2406.12045v1,τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains,arXiv (Yao; Shinn; Razavi; Narasimhan),2026-10-23T00:02:04Z,"arXiv 2406.12045v1 (17 Jun 2024); HTML sha256 7ca7c78f3b2694d05170c6ef02a3b2fb4cffc0f3094b72376ea55557b7a0bca8; text copy sha256 b509cff7d572eff02742f894995712c850ec162ad2ea449efea601b261c8da4a",paper,"Metric definitions (pass^k) and §5 claims used; benchmark results not relied on"
SRC-E2-007,https://www.ebi.ac.uk/europepmc/webservices/rest/PMC5502906/fullTextXML,"Equivalence Tests: A Practical Primer for t Tests, Correlations, and Meta-Analyses","Social Psychological and Personality Science 8(4) 355-362 (Daniël Lakens; CC BY 4.0)",2026-10-23T00:03:14Z,"PMC5502906; DOI 10.1177/1948550617697177; Europe PMC full-text XML sha256 13b10764c494385e99f54096032ca81d329cf9fd629f73ca5f77958955b5d1aa",paper,"t-test framing; Heniochos applies TOST through shifted sign-flip tests (a derivation); the PMC HTML page returned a stub, so the Europe PMC XML was read"
SRC-E2-008,https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html,R documentation: p.adjust (Adjust P-values for Multiple Comparisons),R Core Team (R manual),2026-10-23T00:03:06Z,"package stats version 4.6.0 (R-devel manual); HTML sha256 6f94e1865b7ffdea6a8018cf6a84b6891798ecc568cea661e97ebaae533059b6",official-docs,"Implementation documentation, not the primary papers (Holm 1979, Hochberg 1988, Benjamini-Hochberg 1995 not read)"
SRC-E2-009,https://platform.claude.com/docs/en/about-claude/pricing.md,Pricing (Claude API),Anthropic,2026-10-23T00:03:50Z,"undated page; sha256 62c66784feffbbbf1ee0c00641e82bb6320f425ec9ef602c6d082448dac1d131",official-docs,List prices at fetch; billed amounts not observed; same page K4 read at 2026-10-22T19:27:07Z
SRC-E2-010,https://developers.openai.com/api/docs/pricing,API pricing,OpenAI,2026-10-23T00:03:50Z,"undated page; sha256 f6bdcd25e5710bd389fd06293337e25019a7300943fe8b0ad40104f92d95009c",official-docs,Standard-tier short-context rows read from the page's embedded table data; the long-context (>272K) values behind the page switch not extracted
SRC-E2-011,https://openrouter.ai/api/v1/models/deepseek/deepseek-v4-flash/endpoints,DeepSeek V4 Flash endpoints (OpenRouter API),OpenRouter,2026-10-23T00:03:50Z,"JSON sha256 ec4565e88bf6de92638ff88759488c94ad6b5ac7292285f7776ac74a1a318e8d; 15 endpoints",official-docs,Gateway-reported upstream prices and quantisation labels at fetch; routing behaviour not exercised
SRC-E2-012,docs/design/E2_artifacts/spike-power-sim.md,E2 power and cost simulation (measurement sheet),Heniochos E2 worker,2026-10-23T00:34:26Z,"spikes/E2-power-sim (uncommitted WIP); canonical results out/results-all.json sha256 774f3827a8dec1611a7bdf7ba003e84e266dcf2ce405d27b7ff990c7bedaeea4; params sha256 0784ed6671eb4937e79b2a287b8e949b327672c06889775dfa08d49b9d9ff3fc",measured-spike,"Model-free; every variance, effect and token input is a declared assumption; no agent trial run"
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-E2-001,E2,major,"No incumbent read ships factorial designs, matched budgets or inferential statistics (Mastra compares a mean delta against a threshold of 0); the experiment engine is an owned part",open,"F1 over P1 F13, P12 F1 item 2, K1 F14",E2 §3-§6; REQ-EVAL-200 to REQ-EVAL-245,docs/design/E2_experiment_engine.md#F1
FND-E2-002,E2,major,"The case is the unit of inference: replicates are averaged within case and arm, comparisons use paired case-level differences, replicates reduce only the within-case variance, and pooling K x n trials as independent is invalid (Miller 2024 eq. 7 and 9)",open,"F2, F3 (paper; derivation; simulation)","E2 §5.1-§5.4; REQ-EVAL-220, REQ-EVAL-222, REQ-EVAL-235",docs/design/E2_experiment_engine.md#F2
FND-E2-003,E2,major,Measured (model-free simulation): with replicates and case-by-arm heterogeneity a trial-label permutation stratified by case is anti-conservative (0.085 and 0.089 at interaction spread 1.0 with K=3 and 5) while the case-level sign-flip holds (0.025-0.056); the pooled trial-level z-test is conservative and loses power,open,"F6; second random stream agrees (0.067, 0.086)","E2 §5.4; REQ-EVAL-221, REQ-EVAL-223; L7 regression test AC-E2-C2",docs/design/E2_experiment_engine.md#F6; docs/design/E2_artifacts/spike-power-sim.md §6.1
FND-E2-004,E2,major,The four-outcome verdict is a two-sided difference test plus a TOST against an equivalence margin declared before the first trial (Lakens 2017 four outcomes); different-and-equivalent maps to EQUIVALENT with a flag,open,F7 (paper); the shifted sign-flip TOST is a derivation checked in simulation,"E2 §5.7; REQ-EVAL-227, REQ-EVAL-228; I1 composite rules",docs/design/E2_experiment_engine.md#F7
FND-E2-005,E2,major,"Confirmatory families use Holm at FWER 0.05 (valid under arbitrary dependence, dominates Bonferroni); the full verdict rule measured a directional familywise error of 0.048 under the global null with 11 comparisons",open,F8 (R p.adjust documentation); simulation §7.4,E2 §5.6; REQ-EVAL-229,docs/design/E2_experiment_engine.md#F8
FND-E2-006,E2,major,"Adaptive reuse of a holdout overfits it; experiments read holdout splits only through a metered gate that returns verdicts, never per-case data (Thresholdout, SparseValidate, the Ladder)",open,F9 (papers),E2 §5.10; REQ-EVAL-231; E5 holdout refresh; X2 scenario S-k,docs/design/E2_experiment_engine.md#F9
FND-E2-007,E2,minor,Measured: five unplanned interim looks raise the type I error from 0.049 to 0.130 (0.136 on a second stream); confirmatory experiments are fixed-horizon,open,F10 (simulation; derivation),E2 §5.7 rule 6; REQ-EVAL-230,docs/design/E2_experiment_engine.md#F10
FND-E2-008,E2,major,"Measured: excluding not-scorable trials keeps the level only when missingness is outcome-independent (0.048-0.053); outcome-dependent instrument failures in one arm bias it (0.091, 0.229); zero-filling fails when arms differ in instrument failures (0.335); a case-level missingness guard detects these (0.74-0.999)",open,"F11 (simulation; E1 F14, F15, F19, F22)","E2 §5.8; REQ-EVAL-232, REQ-EVAL-237",docs/design/E2_experiment_engine.md#F11
FND-E2-009,E2,major,"Cell identity reconciles K7, K1, R2, K4 and H1: CellKey = digest of plan digest, recorded envelope digest, price-table and capability digests, adapter implementation digest, pinned endpoint, approval mode and scorer versions, with a closed refusal list; answers R2 open question 11, K7 open question 12, H1 open question 5 and K4 open question 6",open,F13 (derivation over accepted notes),"E2 §3.3-§3.5, §9; REQ-EVAL-204, REQ-EVAL-205, REQ-EVAL-207; U1 (what is inside the plan digest)",docs/design/E2_experiment_engine.md#F13
FND-E2-010,E2,minor,"Per-request prompt-length price tiers (Claude Haiku 5.5 five times above 100,000 tokens) and routed upstreams (15 OpenRouter endpoints for DeepSeek V4 Flash, input 0.05-0.70 USD per MTok, four quantisation labels) change trial cost and behaviour, so price tables and pinned routes are cell bindings and cross-model compaction comparisons declare one window",open,F14 (official docs at fetch),"E2 §3.3, §7.2; REQ-EVAL-217, REQ-EVAL-253; K4 price tables; T3",docs/design/E2_experiment_engine.md#F14
FND-E2-011,E2,major,"Worked example (planning numbers): S-d across three cheap models needs about 600 scored trials per arm (200 cases x K=3, 8,400 trials) for power 0.87-0.90 at a 10-point effect over 11 Holm-controlled comparisons, about USD 394 expected at list prices with caching (USD 2,184 at the cost ceiling); 100 x 3 reaches only 0.42-0.48; caching is the dominant cost sensitivity (x4)",open,F15 (simulation and list-price arithmetic; all inputs assumptions),"E2 §7; REQ-EVAL-235, REQ-EVAL-236, REQ-EVAL-250; OBS-E2-001; proposed operator row on a build-round experiment budget","docs/design/E2_experiment_engine.md#F15; docs/design/E2_artifacts/spike-power-sim.md §6.4, §6.7"
FND-E2-012,E2,minor,"Scorability follows cause: subject endings scored by the primary scorer (never the terminal label), infrastructure, instrument, policy, unknown and drift endings missing, operator endings excluded; not-applicable exclusion only for arm-invariant preconditions",open,"F16 (derivation over K1 §6.1, E1 §6.1, H1 FND-H1-008, K2 §5.5)",E2 §5.2; REQ-EVAL-211 to REQ-EVAL-213; K6 confirms the validator side,docs/design/E2_experiment_engine.md#F16
FND-E2-013,E2,minor,"Unattended trials must declare how asks are answered (unattended deny or an automated approver for admissible classes), because an unanswered ask waits for its deadline and then denies; the mode is part of the cell key",open,"F17 (derivation over S3 §4, K1 §5.11)","E2 §3.3, §4.9; REQ-EVAL-208; S7 approver",docs/design/E2_experiment_engine.md#F17
FND-E2-014,E2,minor,An experiment is a single-writer controller run with experiments.* kinds; trials are top-level runs linked by correlate keys and causes; the experiment budget reserves each trial ceiling before dispatch (K1 reserve-then-consume one level up),open,"F18 (derivation over R2 §3.3-§3.5, K1 F6)","E2 §4.4, §6.2; REQ-EVAL-214, REQ-EVAL-240, REQ-EVAL-241; X1 (controller-run shape); T3 (meter)",docs/design/E2_experiment_engine.md#F18
FND-E2-015,E2,minor,CLT and bootstrap intervals under-cover on evals of tens to a few hundred cases (95% CLT intervals covered 92.5% at N=100); per-cell rates use Wilson intervals and comparison intervals come from test inversion,open,F4 (paper),E2 §5.5; REQ-EVAL-224,docs/design/E2_experiment_engine.md#F4
FND-E2-016,E2,note,"Proposed operator decision: a build-round budget for C1 experiments (S-d about USD 394 plus a USD 39 pilot; the section 8 designs about USD 540), outside the Q-17 research cap",open,Open question 1; not blocking E2 acceptance; needed before X4 fixes C1 live acceptance,operator via X4 (proposed §Q row),docs/design/E2_experiment_engine.md#open-questions
FND-K7-018,K7,major,"Cross-note conflict on the execution-envelope field set: K7's RunSettingsSpec and ResolvedPlan carry only budget: BudgetVector (camelCase keys), while K1's ExecutionEnvelopePolicy carries the profile default@1, a Ceiling on every dimension including not-enforced, guards, timeouts, retry, steering and validation, all knobs, with snake_case dimensions; so a K7 RunSettings omits K1's C0-required dimensions (K1 admission would refuse it as definition_invalid), the plan digest cannot see non-budget envelope knobs (against REQ-KRN-205), and a child's carved budget can disagree with its own plan's settings",defer,"Contract-body reconciliation, not a design reversal: both notes agree the envelope is typed in contracts and enforced by the budget guard; E2 side landed at E2 (2026-10-23): the cell key includes the digest of the recorded effectiveEnvelope, so non-budget envelope knobs are attributable whatever shape RunSettings takes",U1 (contracts and the RunSettings body) with W1 (child plans); E2 landed: docs/design/E2_experiment_engine.md §3.4 and REQ-EVAL-204,"coordinator seam check 2026-10-22 (fresh read-only context abbfa2ac, general-purpose on Opus 5.5 XHigh per Q-38, comparing K7 §8.3 and open questions 1-3 with the accepted K1 note; K1 L308 and L1103 and K7 L274 re-read by the coordinator)"
FND-K7-017,K7,major,"Cross-note conflict on run-start identity and ordering: K1 fixes ledger.run.created{definitionHash, effectiveEnvelope} then kernel.strategy.bound then ledger.run.started (K1 §7.1 L1103) and has no plan digest, while K7 requires compose.plan.bound, carrying a plan digest distinct from the definition digest, as the first event after ledger.run.created (K7 L274, REQ-KRN-207)",adapt,"Resolved by R2 F1 and deviation D8: one atomic header group, ledger.run.created at seq 1, compose.plan.bound at seq 2 (plan, definition, price-table and capability digests), then kernel.strategy.bound, then ledger.run.started or the terminal refusal; K7's stated order is kept exactly, while the loop note's adjacency of created and strategy.bound and its definitionHash on ledger.run.created are changed and disclosed (R2 spot-check F1 PASS); superseding row at R2 acceptance 2026-10-22; E2 confirmed at E2 (2026-10-23): cells are keyed on planDigest plus the envelope digest plus the binding digests carried by compose.plan.bound",docs/design/R2_ledger_design.md F1 and §8 (D8); docs/design/E2_experiment_engine.md §3.4 (CellKey),"coordinator seam check 2026-10-22 (fresh read-only context abbfa2ac, general-purpose on Opus 5.5 XHigh per Q-38, comparing K7 §8.3 and open questions 1-3 with the accepted K1 note; K1 L308 and L1103 and K7 L274 re-read by the coordinator)"
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K1-001,"At matched budgets, do verify-retry and plan-execute change verified success, cost per success, tail cost or terminal-cause distribution against tool-loop on coding cases?","E2 with E3 (build round 2, C1)",First E2/E3 experiment after the C0 eval path exists,"Paired cases, concurrent arms, >=3 replicates per paid cell, three budget levels (0.5x/1x/2x default@1), identical recorded effectiveEnvelope per group, P-eval rows with strategy binding, cause and usage by purpose; INCONCLUSIVE allowed",Thesis T3 verdict; H-K1-a and H-K1-b,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (strategy x budget level; 6 comparisons vs tool-loop; K=3; n=165 cases; 4,455 trials; power 0.8 for delta 0.10 at alpha/6 simulated; about USD 80 expected at cheap-tier list prices); nothing run",open
OBS-K1-004,"What default@1 values (steps, model calls, tokens, cost, wall time, guards, timeouts) keep coding runs from ending early while still bounding runaway loops?","E2 with U2 (build round 2, C1)",After OBS-K1-001's first batch,Distribution of consumed budget per dimension on successful and failed coding trials; knob effect tests per value,Freezing default@1 for the reference agent,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (calibration purpose on the OBS-K1-001 1x tool-loop trials, 495 trials; distribution of consumed budget per dimension among successful trials; >=299 trials for a one-sided 95% bound on a p99; USD 0 extra); U2 adopts the values; nothing run",open
OBS-K1-005,"Under carved budgets and a depth cap, how heavy is the cost tail of code-mode with recursion, and do sub-calls ever exceed the declared overshoot?","E2 with K3 (C1, after the isolate)",C1 (after K3's isolate),Measured runs on long-context cases with >=3 replicates; p50/p90/p95 cost and overshoot records,H-K1-c; REQ-KRN-115 and REQ-KRN-127 acceptance,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (code-mode vs tool-loop; 30 long-context cases x K=4 = 120 trials per arm, >=59 per arm for a p95 bound; zero overshoot events in 120 bounds the rate at 2.5%; about USD 20); K3 instrumentation as in its superseding row; nothing run",open
OBS-K4-008,"Can one profile rule be retired by its removal test on a live model without regressing the declared metric, and does the debt record make the decision auditable?","E2 at a C2 build round (with I3, which owns the debt record)",First C2 improvement cycle,"experiment record with paired arms, replicates and the retired rule's debt record before and after",Thesis T5 verdict; REQ-KRN-325,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (removal-test purpose; non-inferiority at margin 0.10: n=85 cases x K=3, 510 trials, about USD 9; at margin 0.05: n=340, 2,040 trials, about USD 36); nothing run",open
OBS-K4-009,"What is the cache-hit rate for repeated prefixes on automatic-cache providers (OpenAI; OpenRouter implicit) at larger N, and does a cache key change it?","E2 with K4 (build round 2, C1)",Before any experiment that compares caching rules,N>=20 pairs per condition with and without the key; hit rate with interval,REQ-KRN-320 effect test; cache rules in profiles,Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (2 automatic-cache routes x cache key absent/present; 40 interleaved request pairs per condition; Wilson intervals; about 0.89 power for a 30-point hit-rate difference; about USD 0.07); nothing run,open
OBS-K3-001,"At what tool count or declaration size does deferral (native and client tool_search) improve task success or cost per success against loading every tool, per model family?","E2 with K3 (C1, after tool_search)",C1 (after tool_search),"Paired runs at 10, 25, 50 and 200 tools (MCP fixtures), >=3 replicates per paid cell, matched budgets; surface digests and hydration events recorded",deferral.threshold default (REQ-KRN-426),"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (tool count {10,25,50,200} x deferral off/on x 3 model families; 12 comparisons; K=3; n=195; 14,040 trials, staged per model family; about USD 250, an underestimate for the 200-tool loaded arm); nothing run",open
OBS-K3-002,"Does the edit variant (exact-unique, drift-tolerant-cascade, apply-patch) change verified success or edit-error rate per model family?",E2 with K3 (C1),C1,"Paired coding cases, >=3 replicates per paid cell, cascade winning-stage records and precondition failures per run",profile tool-surface debt records for edit variants (REQ-KRN-429),"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (edit variant x 3 model families; 6 comparisons vs exact-unique; K=3; n=175; 4,725 trials; about USD 84); nothing run",open
OBS-K2-001,"After a forced compaction, do agents keep seeded constraints, facts, handle references and progress, per compaction chain (state block on and off), on at least one cheap model?",E2 with E3 (C1),When the probe kit and one paid allocation exist (C1),Live runs N>=3 per seed type and chain level with deterministic checkers over effects and outputs; not-scorable counted separately; cost per cell,REQ-KRN-541; H-K2-1 and H-K2-3; AC-K2-14,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (2 chains x state block on/off, four seed types per case; 8 comparisons; K=3; n=85; 1,020 trials; power 0.8 for delta 0.15 at alpha/8; about USD 51); nothing run",open
OBS-K2-003,"How large do summaries grow across repeated incremental compactions with a real summariser, and does the cap and replace rule bound them?",E2 (C1),C1 (needs a paid summariser),"Summary tokens per update over runs with at least 4 compactions, N>=3 per template, with and without the cap",REQ-KRN-524; F6,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (3 templates x cap off/on; 10 cases x K=3 per cell, 180 long trials with >=4 compactions; case-swap test on per-case slope, Holm over 3; not sized for power; about USD 15); nothing run",open
OBS-K2-006,"Do the ledger-derived regression sensors (redundant reads, repeated failures, re-opened todo items, handle dereferences) predict task failure after compaction?",E2 (after the S-d experiment),After the S-d experiment,"Correlation of per-epoch sensor rates with task outcome across S-d cells, with the analysis E2 specifies",REQ-KRN-542; H-K2-1,Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (no new trials; pre-registered sensor score fixed on development-split S-d trials and tested on holdout-split trials as an AUC with within-case permutation of outcome labels); nothing run,open
OBS-S3-003,"Under heniochos/preset/coding@1, how many approvals per run does the reference coding agent raise on representative tasks, with and without readonly-commands@1, and how are they split by approval class and basis?",E2 with S7 (build round 1 live runs),Build round 1 (live C0 runs),">= 5 coding tasks, >= 3 replicates each on the cheapest tier that completes; counts by class and basis from authority.* ledger events; matched budgets",T2 UX half; OL-031; S7 default-mode decision,Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (coding@1 with vs without readonly-commands@1; declared automated approver for routine classes so every ask is counted; 20 tasks x K=3 per arm; Wilson intervals; descriptive; about USD 2); nothing run,open
OBS-P12-004,"Does one run demonstrate all four legs: a native kernel run and a hosted first-class participant in the same default-on sandbox, under one DecisionPoint and budget, recorded to one ledger, scored by one eval and compared in one matched-budget experiment cell? (superseding row 2026-10-22: H1 supplies the hosted leg (box, decision point, ledger candidates, measured overshoot, H1 F1-F7, F15); eval and matched cell remain)",X4 (with E2),After the H1 spike and the E2 design,Live-executed demonstration per REQ-POS-1401; N>=3 per arm where paid legs are involved (CONVENTIONS §9.2),T8 final verdict; REQ-POS-1401,"Superseding row at E2 (2026-10-23): matched-cell design in docs/design/E2_experiment_engine.md §8 (native reference agent vs hosted Claude Agent SDK on the same model, one RunSettings, sandbox, decision point and scorer; 10 cases x K=3 per arm; a mechanism demonstration expected INCONCLUSIVE with H3 annotations; about USD 1 plus hosted overhead); landing docs/design/X4_*.md; nothing run",open
OBS-H1-001,"Do the H1 fidelity results (deny blocks, settings isolation, overshoot of one call, interrupt latency) hold for mid-tier and frontier models, and does a stronger model try other routes after a deny?",E3 (with E2; frontier tiers need coordinator approval),First E3 hosted trial batch,"Measured cells N>=3 per tier on the H1 toy task and one Harbor task, same box and broker",T4 final verdict; REQ-HST-120 and REQ-HST-132 at C1 live acceptance,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (2 participants x {cheap, mid} tier x {H1 toy, one Harbor task}; N=10 per cell; zero failures in 10 bound the rate at 26%, in 30 at 9.5%; about USD 13); landing docs/design/E3_*.md; nothing run",open
OBS-E2-001,"What variance components (case spread, case-by-arm interaction), not-scorable rates, per-trial tokens and cost, cache-read ratio and compactions per trial do the S-d cells actually show on the three cheap models?","E2 (build round 2, C1)",Before the S-d confirmatory stage,"S-d pilot: 30 development-split cases x K=2 x 14 arms (840 trials, about USD 39 expected) recorded on the ledger; estimates of omega^2, sigma^2, not-scorable rates and per-trial cost per cell; re-plan via plan() with source pilot","REQ-EVAL-235, REQ-EVAL-236, REQ-EVAL-250; S-d confirmatory sizing (AC-K2-15)",docs/design/E2_experiment_engine.md §7.6,open
OBS-E2-002,Does the engine pass a live A/A check: identical incumbent and challenger cells on a cheap model produce no BETTER or WORSE verdict across a family?,"E2 (build round 2, C1)",Before the first confirmatory experiment,"Live A/A experiment (for example 11 identical comparisons, 60 cases x K=2) with the shipped analysis; verdict counts; exact p-values cross-checked by L7 reference implementation",REQ-EVAL-252; AC-E2-C4,docs/design/E2_experiment_engine.md §5.14,open
OBS-E2-003,"How often does a naive mean-delta rule (one sample or a threshold of 0) choose differently from the engine verdicts on the same trials, and how often does one replicate per case reverse a verdict computed on all K?",E2 with X4 (after the first confirmatory experiment),After the S-d and OBS-K1-001 confirmatory experiments,Re-analysis of recorded S-d and OBS-K1-001 trials under the naive rule and under single-replicate subsamples; counts of disagreements per comparison; no new trials,Thesis T3 value claim (matched-budget statistics change decisions); OL-032 decision-changing clause,docs/design/E2_experiment_engine.md §8; docs/design/X4_*.md,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E2,elapsed_minutes,48,,actual,"E2 worker wall clock from brief read 2026-10-22T23:55:45Z to final checks 2026-10-23T00:43:56Z per docs/planning/work/E2/progress.md: accepted-note anchors and registers 23:55-23:59Z; seven papers, one manual page and three price pages fetched 00:01-00:04Z; spike written 00:08-00:12Z; four simulation runs 00:12-00:34Z (canonical 00:31:37-00:34:26Z, 169 s); note and sheet written section by section with heartbeats; no subagents, no code audit, no paid calls",2026-10-23T00:43:56Z
E2,sandbox_usd,0,USD,actual,"E2 spike power-sim: local Node simulation only, no model calls and no paid services; cost 0 local",2026-10-23T00:34:26Z
E2,inference_usd,,USD,not-measured,"E2 worker session; no paid API calls; unmetered web fetches (seven papers, one manual page, three price pages) and two web searches; host inference not metered; blank is unknown never zero",2026-10-23T00:43:56Z
```
