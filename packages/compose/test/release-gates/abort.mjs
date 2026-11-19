// The abort-cleanup release gate's scenarios for compose (REQ-PLAT-411; ADR-044). T22's slice has no
// cancellable stream or handle: resolving a plan is synchronous and pure, with no I/O to abort.
// T26's assembly, whose teardown and component calls take call options, adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T22 slice: resolution is synchronous and pure; no cancellable stream or handle until T26's assembly";
