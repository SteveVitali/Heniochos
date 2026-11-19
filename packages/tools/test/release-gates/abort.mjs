// The abort-cleanup release gate's scenarios for tools (REQ-PLAT-411; ADR-044). T54's slice is pure: the
// registry, the classifier, the requirement derivation, the surface compiler, the strict-echo check, the
// schema lint and the draft builders hold no stream, timer, child or handle, and no export is async.
export const abortScenarios = [];
export const noAbortScenario =
  "T54 slice: pure, synchronous functions over data, with no stream, timer, child or handle of their own";
