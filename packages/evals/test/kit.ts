// The evals part's conformance kit, still partial (SD-048; ADR-101; ADR-281; ADR-291). `evals` is
// standalone-required at C0, so arch-901 needs a kit and an adopter from its first ticket (T28's
// precedent): this kit runs the part's kit-ready cases in S3, and `examples/evals/score.ts` is the
// adopter.
// - Construction is `createMeasurement`: a configuration without `declarations`, or deps without the
//   `reader` or `sink` seam, is its own typed refusal.
// - S3 runs T86's `EVALS_CASES`, T91's `VERIFIER_CASES`, and T92's `RUNNER_CASES` and
//   `IDENTITY_CASES` (the local-task runner and the identity closure).
// - S2's bare-loop adoption, S4's knobs and S6's binding to LV-01 are T92a's (T92 ruling 1), so S2
//   and S4 read skipped and S6 blocked. The kit reads blocked, never passed (T21).
// CI-11a runs the kit from a transpiled copy, so it imports only public entry points (S1).
import { type MeasurementConfig, type MeasurementDeps, createMeasurement } from "@heniochos/evals";
import type { StandaloneKit } from "@heniochos/testkit";
import { DECLARATIONS, EVALS_CASES } from "./cases.js";
import { IDENTITY_CASES } from "./identity-cases.js";
import { RUNNER_CASES } from "./runner-cases.js";
import { VERIFIER_CASES } from "./verifier-cases.js";

/** S3's owner scenarios, in order: T86's, T91's, then T92's. */
export const SCENARIOS = [...EVALS_CASES, ...VERIFIER_CASES, ...RUNNER_CASES, ...IDENTITY_CASES];

export const kit: StandaloneKit<MeasurementConfig, MeasurementDeps> = {
  part: "evals",
  tier: "C0",
  config: { declarations: DECLARATIONS },
  deps: (seams) => ({ reader: seams.reader, sink: seams.sink }),
  construct: (config, deps) => createMeasurement(config, deps),
  required: { config: ["declarations"], seams: ["reader", "sink"] },
  scenarios: SCENARIOS,
};
