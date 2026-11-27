// The evals part's conformance kit, T86's partial slice (SD-048; ADR-101; ADR-281). `evals` is
// standalone-required at C0, so arch-901 needs a kit and an adopter from its first ticket (T28's
// precedent): this kit runs T86's cases in S3, and `examples/evals/score.ts` is the adopter.
// - Construction is `createMeasurement`: a configuration without `declarations`, or deps without the
//   `reader` or `sink` seam, is its own typed refusal.
// - S3 runs `EVALS_CASES` (deliverable 7) over testkit's fixture ledger.
// - S2's bare-loop adoption and S4's knobs are T92's, with the local-task runner, so they read
//   skipped; S6 is bound to LV-01 and reads blocked. The kit reads blocked, never passed (T21).
// CI-11a runs the kit from a transpiled copy, so it imports only public entry points (S1).
import { type MeasurementConfig, type MeasurementDeps, createMeasurement } from "@heniochos/evals";
import type { StandaloneKit } from "@heniochos/testkit";
import { DECLARATIONS, EVALS_CASES } from "./cases.js";

export const kit: StandaloneKit<MeasurementConfig, MeasurementDeps> = {
  part: "evals",
  tier: "C0",
  config: { declarations: DECLARATIONS },
  deps: (seams) => ({ reader: seams.reader, sink: seams.sink }),
  construct: (config, deps) => createMeasurement(config, deps),
  required: { config: ["declarations"], seams: ["reader", "sink"] },
  scenarios: EVALS_CASES,
};
