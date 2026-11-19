// The abort-cleanup release gate's scenarios for egress (REQ-PLAT-411; ADR-044). T47's slice is pure
// and synchronous: the matcher, the presets, the endpoint compile and the enforceability check hold no
// stream, handle, timer or signal, so there is nothing to abort. The broker (T59) adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T47 slice: every export is a pure synchronous function over data, with no stream, handle or signal of its own";
