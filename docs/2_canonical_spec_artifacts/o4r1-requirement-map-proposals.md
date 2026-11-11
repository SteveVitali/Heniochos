# O4r1 — requirement-map proposals

Generated 2026-11-11T09:50:44Z by `O4R1_STAMP=2026-11-11T09:50:44Z node docs/planning/work/O4r1/gen/regmap.mjs` (repository root). There is one row for each requirement whose record O4r1 changed, for the coordinator to apply to `docs/planning/registers/requirement-map.csv`. The header equals that register's. Every field is copied from the register's current last row for the id, with `disposition` set to `revised`; REQ-DX-204 also takes `acceptance_layer` live-executed (SR-22). Each row is marked revised in the spec body and in Appendix A, and the map's tier and layer equal Appendix A's.

- **Rows:** 29, all `revised`: 26 glossary rows (FND-O4-005), REQ-ARCH-1504 (FND-O4-014), REQ-ARCH-1000 (CR-48) and REQ-DX-204 (SR-22). No new ids, and no tier or part change. The requirement ids stay at 2,333 and C0 at 953.
  - REQ-RUN-468 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-POS-111 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-HST-325 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-317 (FND-O4-005 glossary (arm)): no register field changes (already revised); applying it is a no-op the coordinator may skip
  - REQ-EVAL-215 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-219 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-220 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-222 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-417 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-EVAL-422 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-IMP-107 (FND-O4-005 glossary (arm)): disposition adopted → revised
  - REQ-IMP-127 (FND-O4-005 glossary (arm and artefact)): disposition adopted → revised
  - REQ-ARCH-822 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-KRN-545 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-DX-251 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-POS-100 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-POS-1008 (FND-O4-005 glossary (artefact)): no register field changes (already revised); applying it is a no-op the coordinator may skip
  - REQ-IMP-101 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-IMP-118 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-IMP-120 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-IMP-131 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-SCOPE-102 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-SCOPE-305 (FND-O4-005 glossary (artefact)): no register field changes (already revised); applying it is a no-op the coordinator may skip
  - REQ-SCOPE-312 (FND-O4-005 glossary (artefact)): disposition adopted → revised
  - REQ-POS-417 (FND-O4-005 glossary (execution plane)): disposition adopted → revised
  - REQ-POS-318 (FND-O4-005 glossary (thread)): disposition adopted → revised
  - REQ-ARCH-1504 (FND-O4-014 (LV-11 prefix check)): no register field changes (already revised); applying it is a no-op the coordinator may skip
  - REQ-ARCH-1000 (CR-48 enumeration (Part D)): disposition adopted → revised
  - REQ-DX-204 (SR-22 layer live-executed (Part D)): acceptance_layer fixture-verified → live-executed

```csv
req_id,unit_id,outline_ids,decision_ids,note_anchor,spec_anchor,tier,acceptance_layer,disposition
REQ-RUN-468,R4,OL-009;OL-030;OL-112;OL-115,,docs/design/R4_recovery_fork_replay.md#L1157,docs/2_canonical_spec.md#req-req-run-468,C1,live-executed,revised
REQ-POS-111,P1,OL-002;OL-013;OL-037;OL-061,,docs/research/P1_mastra_voltagent.md#L648,docs/2_canonical_spec.md#req-req-pos-111,C1,fixture-verified,revised
REQ-HST-325,H3,OL-033;OL-044;OL-118,,docs/design/H3_participant_governance.md#L665,docs/2_canonical_spec.md#req-req-hst-325,C1,live-executed,revised
REQ-EVAL-317,E3,OL-007;OL-025;OL-044;OL-060;OL-067;OL-083;OL-104;OL-105;OL-124,,docs/design/E3_benchmark_interop.md#L848,docs/2_canonical_spec.md#req-req-eval-317,C1,live-executed,revised
REQ-EVAL-215,E2,OL-007;OL-032;OL-044;OL-045;OL-055;OL-068;OL-113;OL-114,,docs/design/E2_experiment_engine.md#L1113,docs/2_canonical_spec.md#req-req-eval-215,C1,fixture-verified,revised
REQ-EVAL-219,E2,OL-007;OL-032;OL-044;OL-045;OL-055;OL-068;OL-113;OL-114,,docs/design/E2_experiment_engine.md#L1117,docs/2_canonical_spec.md#req-req-eval-219,C1,fixture-verified,revised
REQ-EVAL-220,E2,OL-007;OL-032;OL-044;OL-045;OL-055;OL-068;OL-113;OL-114,,docs/design/E2_experiment_engine.md#L1120,docs/2_canonical_spec.md#req-req-eval-220,C1,fixture-verified,revised
REQ-EVAL-222,E2,OL-007;OL-032;OL-044;OL-045;OL-055;OL-068;OL-113;OL-114,,docs/design/E2_experiment_engine.md#L1122,docs/2_canonical_spec.md#req-req-eval-222,C1,fixture-verified,revised
REQ-EVAL-417,E5,OL-007;OL-030;OL-067;OL-125,Q-22,docs/design/E5_production_dataset_loop.md#L703,docs/2_canonical_spec.md#req-req-eval-417,C2,fixture-verified,revised
REQ-EVAL-422,E5,OL-007;OL-030;OL-067;OL-125,,docs/design/E5_production_dataset_loop.md#L708,docs/2_canonical_spec.md#req-req-eval-422,C2,live-executed,revised
REQ-IMP-107,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L1009,docs/2_canonical_spec.md#req-req-imp-107,C2,fixture-verified,revised
REQ-IMP-127,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L1002,docs/2_canonical_spec.md#req-req-imp-127,C2,fixture-verified,revised
REQ-ARCH-822,X2,OL-003;OL-046;OL-064,,docs/design/X2_scenario_walks.md#L914,docs/2_canonical_spec.md#req-req-arch-822,C2,fixture-verified,revised
REQ-KRN-545,K2,OL-005;OL-043;OL-055;OL-115;OL-117,Q-56,docs/design/K2_context_compaction.md#L1429,docs/2_canonical_spec.md#req-req-krn-545,C0,live-executed,revised
REQ-DX-251,U4,OL-053;OL-120;OL-123,Q-56,docs/design/U4_server_api.md#L1029,docs/2_canonical_spec.md#req-req-dx-251,C0,fixture-verified,revised
REQ-POS-100,P1,OL-002;OL-013;OL-037;OL-061,Q-56,docs/research/P1_mastra_voltagent.md#L637,docs/2_canonical_spec.md#req-req-pos-100,C0,fixture-verified,revised
REQ-POS-1008,P8,OL-001;OL-002;OL-013;OL-033;OL-060;OL-061,,docs/research/P8_meta_harnesses.md#L979,docs/2_canonical_spec.md#req-req-pos-1008,C1,fixture-verified,revised
REQ-IMP-101,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L994,docs/2_canonical_spec.md#req-req-imp-101,C2,fixture-verified,revised
REQ-IMP-118,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L1036,docs/2_canonical_spec.md#req-req-imp-118,C2,fixture-verified,revised
REQ-IMP-120,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L1038,docs/2_canonical_spec.md#req-req-imp-120,C2,fixture-verified,revised
REQ-IMP-131,I1,OL-007;OL-045;OL-068;OL-113,,docs/design/I1_promotion_pipeline.md#L1028,docs/2_canonical_spec.md#req-req-imp-131,C2,fixture-verified,revised
REQ-SCOPE-102,A1,OL-011;OL-015;OL-016;OL-019;OL-020;OL-074;OL-075,Q-56,docs/research/A1_inputs_and_obligations.md#L686,docs/2_canonical_spec.md#req-req-scope-102,C0,fixture-verified,revised
REQ-SCOPE-305,A4,OL-014;OL-018;OL-025;OL-043;OL-055;OL-069;OL-070;OL-071;OL-072;OL-087,Q-56,docs/research/A4_prior_program_lessons.md#L572,docs/2_canonical_spec.md#req-req-scope-305,C0,live-executed,revised
REQ-SCOPE-312,A4,OL-014;OL-016;OL-018;OL-025;OL-055;OL-069;OL-070;OL-071;OL-072;OL-087,Q-20;Q-56,docs/research/A4_prior_program_lessons.md#L579,docs/2_canonical_spec.md#req-req-scope-312,C0,fixture-verified,revised
REQ-POS-417,P4,OL-001;OL-013;OL-060,,docs/research/P4_opencode_kilo_qwen_gemini.md#L1008,docs/2_canonical_spec.md#req-req-pos-417,C1,engineered,revised
REQ-POS-318,P3,OL-001;OL-013;OL-036;OL-060,,docs/research/P3_pi_openclaw.md#L1024,docs/2_canonical_spec.md#req-req-pos-318,C1,engineered,revised
REQ-ARCH-1504,O3,OL-011;OL-015;OL-016;OL-019;OL-020;OL-074;OL-075,Q-60,docs/2_canonical_spec.md#appx-e,docs/2_canonical_spec.md#req-req-arch-1504,C0,fixture-verified,revised
REQ-ARCH-1000,X3r1,OL-003;OL-077,,docs/design/X3r1_readout_repair.md#L1221,docs/2_canonical_spec.md#req-req-arch-1000,spec,engineered,revised
REQ-DX-204,U4,OL-053;OL-120;OL-123,,docs/design/U4_server_api.md#L983,docs/2_canonical_spec.md#req-req-dx-204,C0,live-executed,revised
```
