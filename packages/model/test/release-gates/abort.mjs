// The abort-cleanup release gate's scenarios for model (REQ-PLAT-411; ADR-044). T35's slice is the
// tables, records and pricing: pure, synchronous functions that hold no stream, handle or timer.
// T44's ModelClient adds the first cancellable operation (its stream), and its first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T35 slice: pure model-plane tables, records and pricing with no cancellable stream or handle until T44's ModelClient";
