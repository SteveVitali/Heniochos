// The abort-cleanup release gate's scenarios for ledger (REQ-PLAT-411; ADR-044). T21's slice has no
// cancellable stream or handle: validation is synchronous, and the validating sink hands its call
// options, abort signal included, to the inner sink. T23's writer and reader add the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T21 slice: no cancellable stream or handle until T23's writer and reader";
