// The abort-cleanup release gate's scenarios for kernel (REQ-PLAT-411; ADR-044). T51's driver core takes no
// caller signal: a run's handle refuses cancellation, steering and follow-up with `feature_unavailable`,
// and each run settles its exit once. Cancellation propagated to the stream, tools and children is the
// loop-control slice (T65), which adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T51 slice: the driver core takes no caller signal; RunHandle.cancel refuses feature_unavailable until T65";
