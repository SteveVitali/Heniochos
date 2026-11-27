// The abort-cleanup release gate's scenarios for evals (REQ-PLAT-411; ADR-044). T86's measurement
// opens no stream and holds no handle a caller can cancel: `score` awaits the injected scorer once
// and `record` and `appendOwned` the injected sink once, each passing the caller's options through.
// The local-task runner (T92) adds the first cancellable scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T86 slice: no cancellable stream or handle; every measurement call settles once over its ports";
