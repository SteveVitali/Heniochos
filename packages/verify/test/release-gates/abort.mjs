// The abort-cleanup release gate's scenarios for verify (REQ-PLAT-411; ADR-044). T87's validator
// and completion gate open no stream and hold no handle a caller can cancel: each validation passes
// the caller's options to the injected effect gate, whose permit carries the cooperative stop to the
// one command, and every gate call settles once over its ports.
export const abortScenarios = [];
export const noAbortScenario =
  "T87 slice: no cancellable stream or handle; each validation passes its options to the injected effect gate";
