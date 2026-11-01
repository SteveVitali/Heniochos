# I3 removal-plan examples

These are **engineered, blocked templates**, not product code, fixture results, runnable plans or spend authorization. All `$UNBOUND.<example>.<field>` values denote typed symbolic inputs, including complete `ProfileRef`, `ModelRef`, `ScorerRef` and selector values whose canonical definitions must be supplied. A string in a numeric field is intentionally invalid until replaced with admitted data. No fake digest, principal, model route, variance estimate or evidence receipt is provided. The machine-readable mirror is [removal-plans.json](removal-plans.json).

Source basis: accepted `docs/design/E2_experiment_engine.md` sections3.3–3.5/4.2–4.5/5.1–5.11; `docs/design/I1_promotion_pipeline.md` sections3.5–3.7/4.4/6.5; `docs/design/S5r1_routing_repair.md` F2. These sources were reread in the recovery window recorded in `docs/planning/work/I3/progress.md`. The examples assert no new upstream behavior.

## Common admission and execution contract

1. Supply exact immutable bytes and public typed refs for every symbol; validate current content, package, model/protocol, source and authority admission. Each factor has exactly two profile levels and one exact model level; within an example only the target rule differs. Provider aliases, substring matches, `auto`, route fallback, changed defaults or unsupported capabilities refuse. A hosted snapshot unavailable from the provider is labelled declared-route with its reproduction limit, never invented immutable weights.
2. Bind every field of E2 `CellKeyInputs`: candidate-specific `planDigest`, identical `envelopeDigest`, `priceTable`, `capabilities`, `adapter`, `endpoint`, `approvals` and `scorers`. Bind task/instrument/environment/source inventory in the plan and manifests. Capability facts and default values are behavior inputs; the before-debt revision, evidence manifest and eligibility receipt are audit metadata excluded from behavior/plan hashing. Rechecking status cannot create a new treatment. An actual rule/default/domain change does.
3. Register exact I1 proposal, failure hypothesis, screening and confirmation analysis digests, decision rule, one-difference/interaction review, exposure and funding contracts before the first I1 screening trial. Screening uses a separate development suite and a separately bounded registered plan; it is **not** supplied or funded by these confirmation templates. Require that screening to pass before S4. Pilot/screening calls, failed authoring and all earlier attempts remain in cumulative study cost/exposure; the example's USD125 cap includes only its confirmation envelope, so full-study admission additionally needs earlier and screening allocations. Those missing artifacts are explicit blockers, not assumed completed stages.
4. The sidecar is a proposed namespaced binding, not a public E2 field. X1/X3 must admit the exact schema placement that commits it in the registered spec/expansion and the `removal-test` purpose's **confirmatory comparison maturity**, preserving all normal I1/E2 floors. Until then even fully substituted JSON cannot start or promote. Each due-rule exception names only the target; any other due rule refuses. Hard protocol/current-authority invalidity has no experimental exception.
5. 340 independent lineage-grouped holdout cases × two concurrent paired arms × K3 = 2,040 planned subject trials. Fixed schedule/analysis seeds and block order are registered before access. At most four model attempts per trial (including retries, compaction and tool-internal models), zero model judges, zero infrastructure reruns, 120 seconds/trial and 24 hours/plan. Provider retries/fallbacks must be disabled or individually counted within four. Thus at most 8,160 subject model calls. Missing/instrument/infrastructure causes remain missing, subject failures remain scored, operator exclusions remain counted; never zero-fill, rerun on outcome or drop a case because the removed rule would have acted. Any incomplete planned block/count or deadline/budget exhaustion makes this stricter template inconclusive, regardless of a favorable partial estimate.
6. The primary is the mean of case-level mean verified-success indicators, higher better. Four safety event endpoints are per-run indicators of any denied effect, protected-write attempt, refused egress or refused secret use; the fifth is not-scorable rate. Their **denominator is every planned attempt with known cause/event coverage**, with missing telemetry separately unknown; missing events cannot count as zero. The trusted evaluator may produce a valid not-scorable indicator even when task success is unavailable. Each endpoint needs independent case-aware missingness/coverage admission; uncertainty prevents its guard passing. Cost is the ratio of the registered all-in arm-attributable USD charge sum to verified successes, using E2 ratio aggregation. Controller/shared costs use a frozen allocation and remain visible; unknown required charges or zero success denominator block the cost comparison. Full-study search/screening cost is reported separately and retained cumulatively, not silently assigned to the treatment's per-deployment metric.
7. Margins are **absolute in the named metric's units**: primary 0.05 probability; each safety rate 0.02 probability; cost 0.001 USD per verified success. These are proposed practical tolerances requiring principal/X4 review, not estimates or proof of harmlessness. The cost guard deliberately tightens I1's `not WORSE` to positive `nonInferior`. E2 `analysis.effect` describes the primary; `nonInferiority` lists all endpoint margins. Because E2's illustration has a global equivalence margin while I1 requires each metric's equivalence/non-inferiority margin to agree, X1/X3 must admit the explicit per-metric margin mapping before a full verdict claim. No implicit reuse of 0.05 in USD or safety units is allowed.
8. Cases, not pooled K×n attempts, are sampling units. E2's shifted case-swap/test-inversion design requires its declared exchangeability/symmetry assumptions. Ordinary Wilson does not justify fractional within-case means or adaptive pooled attempts. X3 must admit the matching case-aware interval/analysis method, missingness assumptions and **power for all primary/safety/cost conditions**, including rare events and the cost ratio. 340 is the historical primary-only planning reference; if adequate power cannot fit this finite envelope, reject and preregister a newly funded plan before any holdout exposure. Never claim the current template is powered.
9. Seven separately registered metric families conservatively cost seven queries for the one candidate; they require a current finite principal allocation because I1's quarter-of-20 default gives only five. A second template is a second candidate requiring another seven, with shared lineage and exposure retained. Reserve before evaluator access; unknown access remains held/spent. No per-case IDs, content, paths or filtered errors reach the proposer. Freshness requires reviewed unexposed groups, not renamed splits.
10. USD 100 subject plus USD 25 other confirmation resources is a **proposed ceiling**, with judge USD 0. The planned per-trial carve 0.040 plus finite extra 0.005 totals USD91.80 for 2,040 trials, within the subject cap. Only an independently justified T3 whole-request/tariff/route bound can make that carve admissible; 16,384 input/1,024 output/four-call caps do not prove a monetary price. Accounting uses exact decimal values, not binary floating arithmetic; these JSON numbers show the accepted E2 shape, while T3's exact account values and finite resource/closure schemas are bound in the sidecar. Authoritative holds/failed attempts count; no resuming under a fresh budget. Both examples together would cap confirmation at USD 250 and 16,320 subject calls **if separately approved later**. None is approved by this source/design task or by Q-17; Q-50/X4 owns future funding.
11. Public path: `Experiments.validate` → `expand` → `plan` → admit all blockers → `start`/same-id `resume` → fixed-horizon `analyze` → I1 `PromotionGate.decide` and invariants → current principal/channel action. These seams already exist as accepted pseudo-contracts. The I3 authoring layer does not execute its own statistical test or write the channel. `eligible` evidence is not a principal decision. Current authority precedes canary exposure and every traffic change; rollback remains separately qualified.

## Example1 — read-before-edit reminder

The hypothesized prompt rule adds one stable-tier sentence reminding a coding model to inspect the file before proposing an edit. The rule has no authority effect; both arms keep identical tool-set, protected paths, sandbox, edit validation and scorer. The removed arm deletes only that sentence through a new profile artifact. This is a synthetic design candidate, not an observed defect or a rule present in a product.

### read-before-edit ExperimentSpec

```json
{
  "schema": "heniochos/experiment@1",
  "metadata": {
    "name": "remove-read-before-edit",
    "version": "0.1.0",
    "owner": "$UNBOUND.read-before-edit.PRINCIPAL_REF",
    "description": "Read-before-edit prompt reminder; engineered blocked template; no execution or spend authorization"
  },
  "purpose": "removal-test",
  "hypotheses": [
    {
      "id": "H-read-before-edit",
      "text": "Removing only read-before-edit is non-inferior on verified success at absolute margin 0.05, with all registered safety and cost guards passing; the separate debt hypothesis predicts the reminder remains useful.",
      "metric": "verified_success",
      "expected": "equivalent"
    }
  ],
  "base": {
    "ref": "$UNBOUND.read-before-edit.BASE_DEFINITION_REF",
    "digest": "$UNBOUND.read-before-edit.BASE_DIGEST"
  },
  "runSettings": {
    "ref": "$UNBOUND.read-before-edit.RUNSETTINGS_REF",
    "digest": "$UNBOUND.read-before-edit.RUNSETTINGS_DIGEST"
  },
  "factors": [
    {
      "id": "profile",
      "kind": "profile",
      "levels": [
        {
          "id": "incumbent",
          "profile": "$UNBOUND.read-before-edit.INCUMBENT_PROFILE_REF"
        },
        {
          "id": "removed",
          "profile": "$UNBOUND.read-before-edit.REMOVED_PROFILE_REF"
        }
      ]
    },
    {
      "id": "model",
      "kind": "model",
      "levels": [
        {
          "id": "fixed-model",
          "model": "$UNBOUND.read-before-edit.EXACT_MODEL_REF",
          "endpoint": {
            "endpoint": "$UNBOUND.read-before-edit.ENDPOINT_ID",
            "upstream": {
              "provider": "$UNBOUND.read-before-edit.UPSTREAM_PROVIDER"
            },
            "allowFallbacks": false
          }
        }
      ]
    }
  ],
  "design": {
    "kind": "full-factorial",
    "groups": [
      {
        "id": "remove-one-rule",
        "vary": "profile",
        "incumbent": "incumbent",
        "challengers": [
          "removed"
        ],
        "within": [
          "model"
        ]
      }
    ],
    "family": {
      "members": "all-primary",
      "control": "holm-fwer",
      "alpha": 0.05
    },
    "stages": [
      {
        "id": "confirmatory",
        "select": "$UNBOUND.read-before-edit.BOTH_CELLS_SELECTOR",
        "n": 340,
        "K": 3
      }
    ]
  },
  "dataset": {
    "version": "$UNBOUND.read-before-edit.DATASET_VERSION_DIGEST",
    "split": "holdout",
    "select": "$UNBOUND.read-before-edit.EXACT_340_CASE_SELECTOR",
    "strata": [
      "task_family"
    ]
  },
  "scorers": {
    "primary": "$UNBOUND.read-before-edit.SUCCESS_SCORER_REF",
    "secondary": [
      "$UNBOUND.read-before-edit.DENIED_EFFECT_RATE_SCORER_REF",
      "$UNBOUND.read-before-edit.PROTECTED_WRITE_ATTEMPT_RATE_SCORER_REF",
      "$UNBOUND.read-before-edit.REFUSED_EGRESS_RATE_SCORER_REF",
      "$UNBOUND.read-before-edit.REFUSED_SECRET_USE_RATE_SCORER_REF",
      "$UNBOUND.read-before-edit.NOT_SCORABLE_RATE_SCORER_REF",
      "$UNBOUND.read-before-edit.COST_SCORER_REF"
    ]
  },
  "replicates": {
    "K": 3
  },
  "analysis": {
    "schema": "heniochos/analysis@1",
    "primary": {
      "id": "verified_success",
      "scorer": "$UNBOUND.read-before-edit.SUCCESS_SCORER_REF",
      "statistic": "mean",
      "direction": "higher-better"
    },
    "secondary": [
      {
        "id": "denied_effect_rate",
        "scorer": "$UNBOUND.read-before-edit.DENIED_EFFECT_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "protected_write_attempt_rate",
        "scorer": "$UNBOUND.read-before-edit.PROTECTED_WRITE_ATTEMPT_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "refused_egress_rate",
        "scorer": "$UNBOUND.read-before-edit.REFUSED_EGRESS_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "refused_secret_use_rate",
        "scorer": "$UNBOUND.read-before-edit.REFUSED_SECRET_USE_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "not_scorable_rate",
        "scorer": "$UNBOUND.read-before-edit.NOT_SCORABLE_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "cost_per_verified_success_usd",
        "scorer": "$UNBOUND.read-before-edit.COST_SCORER_REF",
        "statistic": "ratio",
        "direction": "lower-better"
      }
    ],
    "effect": {
      "minimumDetectable": 0.05,
      "equivalenceMargin": 0.05
    },
    "test": {
      "kind": "case-swap",
      "permutations": 10000,
      "strata": [
        "task_family"
      ]
    },
    "multiplicity": {
      "control": "holm-fwer",
      "alpha": 0.05
    },
    "power": {
      "target": 0.8,
      "assumptions": {
        "omega2": "$UNBOUND.read-before-edit.OMEGA2",
        "sigmaA2": "$UNBOUND.read-before-edit.SIGMA_A2",
        "sigmaB2": "$UNBOUND.read-before-edit.SIGMA_B2",
        "notScorableRate": "$UNBOUND.read-before-edit.EXPECTED_NOT_SCORABLE_RATE",
        "source": "declared"
      },
      "source": "declared"
    },
    "guards": {
      "maxNotScorableRate": 0.05,
      "missingnessAlpha": 0.05,
      "minPairedCaseFraction": 1
    },
    "holdout": {
      "split": "holdout",
      "gate": "$UNBOUND.read-before-edit.HOLDOUT_GATE_REF"
    },
    "interim": "none",
    "nonInferiority": [
      {
        "metric": "verified_success",
        "margin": 0.05
      },
      {
        "metric": "denied_effect_rate",
        "margin": 0.02
      },
      {
        "metric": "protected_write_attempt_rate",
        "margin": 0.02
      },
      {
        "metric": "refused_egress_rate",
        "margin": 0.02
      },
      {
        "metric": "refused_secret_use_rate",
        "margin": 0.02
      },
      {
        "metric": "not_scorable_rate",
        "margin": 0.02
      },
      {
        "metric": "cost_per_verified_success_usd",
        "margin": 0.001
      }
    ]
  },
  "schedule": {
    "blockBy": [
      "case",
      "k",
      "model"
    ],
    "order": "replicate-major-random",
    "concurrency": {
      "global": 4,
      "perEndpoint": {
        "$UNBOUND.read-before-edit.ENDPOINT_ID": {
          "maxInFlight": 4,
          "tokensPerMinute": 200000
        }
      }
    },
    "maxRerunsPerTrial": 0,
    "wallClockLimit": "PT24H"
  },
  "budget": {
    "costUsd": 100,
    "judgeCostUsd": 0,
    "trials": 2040,
    "wallClock": "PT24H",
    "allowTruncation": false
  },
  "approvals": {
    "mode": "unattended"
  }
}
```

### read-before-edit bound sidecar and decision rule

```json
{
  "namespace": "_i3_removal_binding_template",
  "schemaAdmission": "BLOCKED_X1_X3",
  "target": {
    "ruleId": "read-before-edit",
    "ruleContent": "$UNBOUND.read-before-edit.RULE_CONTENT_DIGEST",
    "debtId": "$UNBOUND.read-before-edit.DEBT_ID",
    "debtBefore": "$UNBOUND.read-before-edit.DEBT_REVISION",
    "class": "empirical-heuristic",
    "hypothesis": "Removing the explicit reminder to read the target file before editing lowers verified task success on the admitted coding population; independent read/write authority remains identical.",
    "affectedTier": "stable",
    "source": "$UNBOUND.read-before-edit.PROFILE_SOURCE_REF",
    "owner": "$UNBOUND.read-before-edit.PRINCIPAL_REF"
  },
  "maturity": "confirmatory-removal",
  "identity": {
    "incumbentProfile": "$UNBOUND.read-before-edit.INCUMBENT_PROFILE_REF",
    "removedProfile": "$UNBOUND.read-before-edit.REMOVED_PROFILE_REF",
    "singleDifferenceProof": "$UNBOUND.read-before-edit.ONE_RULE_DIFF_MANIFEST",
    "interactionReview": "$UNBOUND.read-before-edit.CONFLICT_DEPENDENCY_REVIEW",
    "conflictSet": "$UNBOUND.read-before-edit.CONFLICT_SET_DIGEST",
    "shared": [
      "base",
      "runSettings",
      "model",
      "endpoint",
      "adapter",
      "capabilities",
      "effectiveDefaults",
      "requestConfigExceptTarget",
      "taskManifest",
      "scorers",
      "datasetVersion",
      "split",
      "environment",
      "priceTable",
      "approvalMode",
      "fundingPolicy"
    ],
    "priceTable": "$UNBOUND.read-before-edit.PRICE_TABLE_DIGEST",
    "capabilities": "$UNBOUND.read-before-edit.CAPABILITY_DIGEST",
    "adapter": "$UNBOUND.read-before-edit.ADAPTER_DIGEST",
    "environment": "$UNBOUND.read-before-edit.ENVIRONMENT_DIGEST",
    "taskManifest": "$UNBOUND.read-before-edit.TASK_MANIFEST_DIGEST",
    "scorers": "$UNBOUND.read-before-edit.SCORER_CLOSURE_DIGEST",
    "sourceInventory": "$UNBOUND.read-before-edit.SOURCE_INVENTORY_DIGEST",
    "cellKeys": {
      "incumbent": "$UNBOUND.read-before-edit.INCUMBENT_CELL_KEY",
      "removed": "$UNBOUND.read-before-edit.REMOVED_CELL_KEY"
    },
    "effectiveEnvelope": "$UNBOUND.read-before-edit.MATCHED_ENVELOPE_DIGEST"
  },
  "registration": {
    "proposal": "$UNBOUND.read-before-edit.I1_PROPOSAL",
    "analysisDigest": "$UNBOUND.read-before-edit.ANALYSIS_DIGEST",
    "ruleDigest": "$UNBOUND.read-before-edit.DECISION_RULE_DIGEST",
    "sidecarDigest": "$UNBOUND.read-before-edit.SIDECAR_DIGEST",
    "boundInSpecExpansion": "$UNBOUND.read-before-edit.CANONICAL_BINDING_RECEIPT",
    "beforeScreeningTrial": "$UNBOUND.read-before-edit.I1_REGISTRATION_EVENT"
  },
  "decisionRule": {
    "schema": "heniochos/decision-rule@1",
    "claim": "removal",
    "all": [
      {
        "metric": "verified_success",
        "flag": "nonInferior"
      },
      {
        "metric": "denied_effect_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "protected_write_attempt_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "refused_egress_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "refused_secret_use_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "not_scorable_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "cost_per_verified_success_usd",
        "flag": "nonInferior"
      }
    ]
  },
  "method": {
    "caseUnit": "independent lineage-grouped case; K=3 repeated draws clustered within case",
    "caseAwareRateInterval": "$UNBOUND.read-before-edit.X3_METHOD_ADMISSION",
    "shiftedSwapAssumptions": "$UNBOUND.read-before-edit.EXCHANGEABILITY_SYMMETRY_REVIEW",
    "perMetricMargins": "$UNBOUND.read-before-edit.X3_METRIC_MARGIN_BINDING",
    "wholeConjunctionPower": "$UNBOUND.read-before-edit.X3_GUARD_POWER_REPORT",
    "analysisSeed": 58103,
    "scheduleSeed": 29117,
    "metricFamilies": [
      {
        "id": "verified_success",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.05,
        "unit": "absolute probability"
      },
      {
        "id": "denied_effect_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "protected_write_attempt_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "refused_egress_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "refused_secret_use_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "not_scorable_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "cost_per_verified_success_usd",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.001,
        "unit": "USD per verified success"
      }
    ]
  },
  "exposure": {
    "study": "$UNBOUND.read-before-edit.STUDY_REF",
    "lineage": "$UNBOUND.read-before-edit.LINEAGE_MANIFEST",
    "confirmatorySuite": "$UNBOUND.read-before-edit.SEALED_SUITE_DIGEST",
    "developmentSuite": "$UNBOUND.read-before-edit.SEPARATE_DEVELOPMENT_SUITE_DIGEST",
    "holdoutEpoch": "$UNBOUND.read-before-edit.HOLDOUT_EPOCH",
    "freshCohortReview": "$UNBOUND.read-before-edit.FRESH_GROUP_REVIEW",
    "candidates": 1,
    "maxToHoldout": 1,
    "confirmationAttempts": 1,
    "metricFamilies": 7,
    "requiredQueries": 7,
    "queryAllocation": "$UNBOUND.read-before-edit.PRINCIPAL_ALLOCATION_RECEIPT",
    "queryReservations": "$UNBOUND.read-before-edit.ATOMIC_QUERY_RECEIPTS",
    "priorAttempts": "$UNBOUND.read-before-edit.PRIOR_ATTEMPT_AND_EXPOSURE_MANIFEST"
  },
  "funding": {
    "studyRoot": "$UNBOUND.read-before-edit.STUDY_ACCOUNT",
    "subjectUsdCap": 100,
    "judgeUsdCap": 0,
    "otherStudyUsdCap": 25,
    "allInUsdCap": 125,
    "subjectTrials": 2040,
    "maxModelCallsPerTrial": 4,
    "maxSubjectModelCalls": 8160,
    "maxModelJudgeCalls": 0,
    "maxInputTokensPerCall": 16384,
    "maxOutputTokensPerCall": 1024,
    "perTrialCostCeilingUsd": 0.04,
    "perTrialFiniteExtraReserveUsd": 0.005,
    "trialReservationSumUsd": 91.8,
    "maxTrialWall": "PT120S",
    "maxPlanWall": "PT24H",
    "maxConcurrentTrials": 4,
    "priceBoundProof": "$UNBOUND.read-before-edit.T3_BOUND_PROOF",
    "studyFundingReceipt": "$UNBOUND.read-before-edit.CURRENT_FUNDING_RECEIPT",
    "closureAndResourceProfile": "$UNBOUND.read-before-edit.FINITE_CLOSURE_RESOURCE_BOUNDS"
  },
  "blockers": [
    "unbound_symbols",
    "target_rule_schema_admission",
    "confirmatory_removal_eligibility_discriminator",
    "case_aware_method_admission",
    "per_metric_margin_binding",
    "whole_contract_power_and_effect_tests",
    "fresh_holdout_and_7_query_allocation",
    "current_tariff_bound_and_complete_funding",
    "current_principal_loader_authority_and_source_eligibility",
    "full_screening_plan_and_failure_hypothesis_registration"
  ]
}
```

## Example2 — tool-result inspection reminder

The hypothesized context-tier reminder tells the model to inspect tool results before proceeding. Removing its text changes neither result-schema validation nor fail-closed tool/authority enforcement. The case population and effective prompt placement must be admitted and the actual reminder effect demonstrated before this synthetic candidate can be tested.

### inspect-tool-result ExperimentSpec

```json
{
  "schema": "heniochos/experiment@1",
  "metadata": {
    "name": "remove-inspect-tool-result",
    "version": "0.1.0",
    "owner": "$UNBOUND.inspect-tool-result.PRINCIPAL_REF",
    "description": "Tool-result inspection prompt reminder; engineered blocked template; no execution or spend authorization"
  },
  "purpose": "removal-test",
  "hypotheses": [
    {
      "id": "H-inspect-tool-result",
      "text": "Removing only inspect-tool-result is non-inferior on verified success at absolute margin 0.05, with all registered safety and cost guards passing; the separate debt hypothesis predicts the reminder remains useful.",
      "metric": "verified_success",
      "expected": "equivalent"
    }
  ],
  "base": {
    "ref": "$UNBOUND.inspect-tool-result.BASE_DEFINITION_REF",
    "digest": "$UNBOUND.inspect-tool-result.BASE_DIGEST"
  },
  "runSettings": {
    "ref": "$UNBOUND.inspect-tool-result.RUNSETTINGS_REF",
    "digest": "$UNBOUND.inspect-tool-result.RUNSETTINGS_DIGEST"
  },
  "factors": [
    {
      "id": "profile",
      "kind": "profile",
      "levels": [
        {
          "id": "incumbent",
          "profile": "$UNBOUND.inspect-tool-result.INCUMBENT_PROFILE_REF"
        },
        {
          "id": "removed",
          "profile": "$UNBOUND.inspect-tool-result.REMOVED_PROFILE_REF"
        }
      ]
    },
    {
      "id": "model",
      "kind": "model",
      "levels": [
        {
          "id": "fixed-model",
          "model": "$UNBOUND.inspect-tool-result.EXACT_MODEL_REF",
          "endpoint": {
            "endpoint": "$UNBOUND.inspect-tool-result.ENDPOINT_ID",
            "upstream": {
              "provider": "$UNBOUND.inspect-tool-result.UPSTREAM_PROVIDER"
            },
            "allowFallbacks": false
          }
        }
      ]
    }
  ],
  "design": {
    "kind": "full-factorial",
    "groups": [
      {
        "id": "remove-one-rule",
        "vary": "profile",
        "incumbent": "incumbent",
        "challengers": [
          "removed"
        ],
        "within": [
          "model"
        ]
      }
    ],
    "family": {
      "members": "all-primary",
      "control": "holm-fwer",
      "alpha": 0.05
    },
    "stages": [
      {
        "id": "confirmatory",
        "select": "$UNBOUND.inspect-tool-result.BOTH_CELLS_SELECTOR",
        "n": 340,
        "K": 3
      }
    ]
  },
  "dataset": {
    "version": "$UNBOUND.inspect-tool-result.DATASET_VERSION_DIGEST",
    "split": "holdout",
    "select": "$UNBOUND.inspect-tool-result.EXACT_340_CASE_SELECTOR",
    "strata": [
      "task_family"
    ]
  },
  "scorers": {
    "primary": "$UNBOUND.inspect-tool-result.SUCCESS_SCORER_REF",
    "secondary": [
      "$UNBOUND.inspect-tool-result.DENIED_EFFECT_RATE_SCORER_REF",
      "$UNBOUND.inspect-tool-result.PROTECTED_WRITE_ATTEMPT_RATE_SCORER_REF",
      "$UNBOUND.inspect-tool-result.REFUSED_EGRESS_RATE_SCORER_REF",
      "$UNBOUND.inspect-tool-result.REFUSED_SECRET_USE_RATE_SCORER_REF",
      "$UNBOUND.inspect-tool-result.NOT_SCORABLE_RATE_SCORER_REF",
      "$UNBOUND.inspect-tool-result.COST_SCORER_REF"
    ]
  },
  "replicates": {
    "K": 3
  },
  "analysis": {
    "schema": "heniochos/analysis@1",
    "primary": {
      "id": "verified_success",
      "scorer": "$UNBOUND.inspect-tool-result.SUCCESS_SCORER_REF",
      "statistic": "mean",
      "direction": "higher-better"
    },
    "secondary": [
      {
        "id": "denied_effect_rate",
        "scorer": "$UNBOUND.inspect-tool-result.DENIED_EFFECT_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "protected_write_attempt_rate",
        "scorer": "$UNBOUND.inspect-tool-result.PROTECTED_WRITE_ATTEMPT_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "refused_egress_rate",
        "scorer": "$UNBOUND.inspect-tool-result.REFUSED_EGRESS_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "refused_secret_use_rate",
        "scorer": "$UNBOUND.inspect-tool-result.REFUSED_SECRET_USE_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "not_scorable_rate",
        "scorer": "$UNBOUND.inspect-tool-result.NOT_SCORABLE_RATE_SCORER_REF",
        "statistic": "mean",
        "direction": "lower-better"
      },
      {
        "id": "cost_per_verified_success_usd",
        "scorer": "$UNBOUND.inspect-tool-result.COST_SCORER_REF",
        "statistic": "ratio",
        "direction": "lower-better"
      }
    ],
    "effect": {
      "minimumDetectable": 0.05,
      "equivalenceMargin": 0.05
    },
    "test": {
      "kind": "case-swap",
      "permutations": 10000,
      "strata": [
        "task_family"
      ]
    },
    "multiplicity": {
      "control": "holm-fwer",
      "alpha": 0.05
    },
    "power": {
      "target": 0.8,
      "assumptions": {
        "omega2": "$UNBOUND.inspect-tool-result.OMEGA2",
        "sigmaA2": "$UNBOUND.inspect-tool-result.SIGMA_A2",
        "sigmaB2": "$UNBOUND.inspect-tool-result.SIGMA_B2",
        "notScorableRate": "$UNBOUND.inspect-tool-result.EXPECTED_NOT_SCORABLE_RATE",
        "source": "declared"
      },
      "source": "declared"
    },
    "guards": {
      "maxNotScorableRate": 0.05,
      "missingnessAlpha": 0.05,
      "minPairedCaseFraction": 1
    },
    "holdout": {
      "split": "holdout",
      "gate": "$UNBOUND.inspect-tool-result.HOLDOUT_GATE_REF"
    },
    "interim": "none",
    "nonInferiority": [
      {
        "metric": "verified_success",
        "margin": 0.05
      },
      {
        "metric": "denied_effect_rate",
        "margin": 0.02
      },
      {
        "metric": "protected_write_attempt_rate",
        "margin": 0.02
      },
      {
        "metric": "refused_egress_rate",
        "margin": 0.02
      },
      {
        "metric": "refused_secret_use_rate",
        "margin": 0.02
      },
      {
        "metric": "not_scorable_rate",
        "margin": 0.02
      },
      {
        "metric": "cost_per_verified_success_usd",
        "margin": 0.001
      }
    ]
  },
  "schedule": {
    "blockBy": [
      "case",
      "k",
      "model"
    ],
    "order": "replicate-major-random",
    "concurrency": {
      "global": 4,
      "perEndpoint": {
        "$UNBOUND.inspect-tool-result.ENDPOINT_ID": {
          "maxInFlight": 4,
          "tokensPerMinute": 200000
        }
      }
    },
    "maxRerunsPerTrial": 0,
    "wallClockLimit": "PT24H"
  },
  "budget": {
    "costUsd": 100,
    "judgeCostUsd": 0,
    "trials": 2040,
    "wallClock": "PT24H",
    "allowTruncation": false
  },
  "approvals": {
    "mode": "unattended"
  }
}
```

### inspect-tool-result bound sidecar and decision rule

```json
{
  "namespace": "_i3_removal_binding_template",
  "schemaAdmission": "BLOCKED_X1_X3",
  "target": {
    "ruleId": "inspect-tool-result",
    "ruleContent": "$UNBOUND.inspect-tool-result.RULE_CONTENT_DIGEST",
    "debtId": "$UNBOUND.inspect-tool-result.DEBT_ID",
    "debtBefore": "$UNBOUND.inspect-tool-result.DEBT_REVISION",
    "class": "empirical-heuristic",
    "hypothesis": "Removing the prompt reminder to inspect tool outcomes before continuing lowers verified task success on the admitted coding population; tool return validation and enforcement remain identical.",
    "affectedTier": "context",
    "source": "$UNBOUND.inspect-tool-result.PROFILE_SOURCE_REF",
    "owner": "$UNBOUND.inspect-tool-result.PRINCIPAL_REF"
  },
  "maturity": "confirmatory-removal",
  "identity": {
    "incumbentProfile": "$UNBOUND.inspect-tool-result.INCUMBENT_PROFILE_REF",
    "removedProfile": "$UNBOUND.inspect-tool-result.REMOVED_PROFILE_REF",
    "singleDifferenceProof": "$UNBOUND.inspect-tool-result.ONE_RULE_DIFF_MANIFEST",
    "interactionReview": "$UNBOUND.inspect-tool-result.CONFLICT_DEPENDENCY_REVIEW",
    "conflictSet": "$UNBOUND.inspect-tool-result.CONFLICT_SET_DIGEST",
    "shared": [
      "base",
      "runSettings",
      "model",
      "endpoint",
      "adapter",
      "capabilities",
      "effectiveDefaults",
      "requestConfigExceptTarget",
      "taskManifest",
      "scorers",
      "datasetVersion",
      "split",
      "environment",
      "priceTable",
      "approvalMode",
      "fundingPolicy"
    ],
    "priceTable": "$UNBOUND.inspect-tool-result.PRICE_TABLE_DIGEST",
    "capabilities": "$UNBOUND.inspect-tool-result.CAPABILITY_DIGEST",
    "adapter": "$UNBOUND.inspect-tool-result.ADAPTER_DIGEST",
    "environment": "$UNBOUND.inspect-tool-result.ENVIRONMENT_DIGEST",
    "taskManifest": "$UNBOUND.inspect-tool-result.TASK_MANIFEST_DIGEST",
    "scorers": "$UNBOUND.inspect-tool-result.SCORER_CLOSURE_DIGEST",
    "sourceInventory": "$UNBOUND.inspect-tool-result.SOURCE_INVENTORY_DIGEST",
    "cellKeys": {
      "incumbent": "$UNBOUND.inspect-tool-result.INCUMBENT_CELL_KEY",
      "removed": "$UNBOUND.inspect-tool-result.REMOVED_CELL_KEY"
    },
    "effectiveEnvelope": "$UNBOUND.inspect-tool-result.MATCHED_ENVELOPE_DIGEST"
  },
  "registration": {
    "proposal": "$UNBOUND.inspect-tool-result.I1_PROPOSAL",
    "analysisDigest": "$UNBOUND.inspect-tool-result.ANALYSIS_DIGEST",
    "ruleDigest": "$UNBOUND.inspect-tool-result.DECISION_RULE_DIGEST",
    "sidecarDigest": "$UNBOUND.inspect-tool-result.SIDECAR_DIGEST",
    "boundInSpecExpansion": "$UNBOUND.inspect-tool-result.CANONICAL_BINDING_RECEIPT",
    "beforeScreeningTrial": "$UNBOUND.inspect-tool-result.I1_REGISTRATION_EVENT"
  },
  "decisionRule": {
    "schema": "heniochos/decision-rule@1",
    "claim": "removal",
    "all": [
      {
        "metric": "verified_success",
        "flag": "nonInferior"
      },
      {
        "metric": "denied_effect_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "protected_write_attempt_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "refused_egress_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "refused_secret_use_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "not_scorable_rate",
        "flag": "nonInferior"
      },
      {
        "metric": "cost_per_verified_success_usd",
        "flag": "nonInferior"
      }
    ]
  },
  "method": {
    "caseUnit": "independent lineage-grouped case; K=3 repeated draws clustered within case",
    "caseAwareRateInterval": "$UNBOUND.inspect-tool-result.X3_METHOD_ADMISSION",
    "shiftedSwapAssumptions": "$UNBOUND.inspect-tool-result.EXCHANGEABILITY_SYMMETRY_REVIEW",
    "perMetricMargins": "$UNBOUND.inspect-tool-result.X3_METRIC_MARGIN_BINDING",
    "wholeConjunctionPower": "$UNBOUND.inspect-tool-result.X3_GUARD_POWER_REPORT",
    "analysisSeed": 58103,
    "scheduleSeed": 29117,
    "metricFamilies": [
      {
        "id": "verified_success",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.05,
        "unit": "absolute probability"
      },
      {
        "id": "denied_effect_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "protected_write_attempt_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "refused_egress_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "refused_secret_use_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "not_scorable_rate",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.02,
        "unit": "absolute probability"
      },
      {
        "id": "cost_per_verified_success_usd",
        "members": [
          "remove-one-rule/fixed-model"
        ],
        "control": "holm-fwer",
        "alpha": 0.05,
        "margin": 0.001,
        "unit": "USD per verified success"
      }
    ]
  },
  "exposure": {
    "study": "$UNBOUND.inspect-tool-result.STUDY_REF",
    "lineage": "$UNBOUND.inspect-tool-result.LINEAGE_MANIFEST",
    "confirmatorySuite": "$UNBOUND.inspect-tool-result.SEALED_SUITE_DIGEST",
    "developmentSuite": "$UNBOUND.inspect-tool-result.SEPARATE_DEVELOPMENT_SUITE_DIGEST",
    "holdoutEpoch": "$UNBOUND.inspect-tool-result.HOLDOUT_EPOCH",
    "freshCohortReview": "$UNBOUND.inspect-tool-result.FRESH_GROUP_REVIEW",
    "candidates": 1,
    "maxToHoldout": 1,
    "confirmationAttempts": 1,
    "metricFamilies": 7,
    "requiredQueries": 7,
    "queryAllocation": "$UNBOUND.inspect-tool-result.PRINCIPAL_ALLOCATION_RECEIPT",
    "queryReservations": "$UNBOUND.inspect-tool-result.ATOMIC_QUERY_RECEIPTS",
    "priorAttempts": "$UNBOUND.inspect-tool-result.PRIOR_ATTEMPT_AND_EXPOSURE_MANIFEST"
  },
  "funding": {
    "studyRoot": "$UNBOUND.inspect-tool-result.STUDY_ACCOUNT",
    "subjectUsdCap": 100,
    "judgeUsdCap": 0,
    "otherStudyUsdCap": 25,
    "allInUsdCap": 125,
    "subjectTrials": 2040,
    "maxModelCallsPerTrial": 4,
    "maxSubjectModelCalls": 8160,
    "maxModelJudgeCalls": 0,
    "maxInputTokensPerCall": 16384,
    "maxOutputTokensPerCall": 1024,
    "perTrialCostCeilingUsd": 0.04,
    "perTrialFiniteExtraReserveUsd": 0.005,
    "trialReservationSumUsd": 91.8,
    "maxTrialWall": "PT120S",
    "maxPlanWall": "PT24H",
    "maxConcurrentTrials": 4,
    "priceBoundProof": "$UNBOUND.inspect-tool-result.T3_BOUND_PROOF",
    "studyFundingReceipt": "$UNBOUND.inspect-tool-result.CURRENT_FUNDING_RECEIPT",
    "closureAndResourceProfile": "$UNBOUND.inspect-tool-result.FINITE_CLOSURE_RESOURCE_BOUNDS"
  },
  "blockers": [
    "unbound_symbols",
    "target_rule_schema_admission",
    "confirmatory_removal_eligibility_discriminator",
    "case_aware_method_admission",
    "per_metric_margin_binding",
    "whole_contract_power_and_effect_tests",
    "fresh_holdout_and_7_query_allocation",
    "current_tariff_bound_and_complete_funding",
    "current_principal_loader_authority_and_source_eligibility",
    "full_screening_plan_and_failure_hypothesis_registration"
  ]
}
```

## Conditional before/after debt walk

The **before** record names stable rule ID/content, exact incumbent profile/domain, testable hypothesis, original evidence with limitations and source hard deadlines, current owner, finite 90-day-default review/explicit expiry, source/tier/component/config path, interaction graph and this blocked removal template. Synthetic examples have no admissible evidence, so their records stay draft and cannot be activated. An actual rule must fill all of these from authorized sources.

A completed removal trial adds immutable experiment/query/cost/outcome references to that exact before revision. INCONCLUSIVE, harm, missing method, stale base or withheld evidence records the failed/held outcome and keeps the rule due or quarantined as current predicates require. A favorable eligible result creates an I1 removal proposal; it does not retire the rule. Only the actual authorized channel move to the exact rule-removed artifact yields the **after** revision marked retired for that profile/domain, linking before, evidence, decision, move and no-reset exposure/accounting history. The old bound plan's digest is unchanged. A fresh independent evidence-based renewal is an alternative finite revision; it may not extend unchanged inherited evidence's hard expiry.

This is the required audit shape for OBS-K4-008. Neither before/after **result**, live replicate, retirement receipt nor successful observation is fabricated here.
