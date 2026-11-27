// The abort-cleanup release gate's scenarios for strategies (REQ-PLAT-411; ADR-044). A strategy opens
// no stream and holds no handle a caller can cancel: `init`, `decide` and `reduce` are synchronous pure
// functions over data, and `selectStrategy` returns a value. A later slice that returns a stream adds
// the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T88 slice: no cancellable stream or handle; every strategy function is synchronous and pure";
