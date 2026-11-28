// The abort-cleanup release gate's scenarios for sdk (REQ-PLAT-411; ADR-044). T93's slice is the default
// coding definition as data: frozen values and pure builders that open no stream and hold no handle a
// caller can cancel. The composition's assembly (T94) adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T93 slice: the default definitions are data and pure builders; nothing opens a stream or a handle";
