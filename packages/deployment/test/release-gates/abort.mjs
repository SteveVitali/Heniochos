// The abort-cleanup release gate's scenarios for deployment (REQ-PLAT-411; ADR-044). T85's supervisor
// opens no stream and holds no handle a caller can cancel: `validate`, `start`, `recover` and `drain`
// each settle once over the injected ports, and `drain` takes its deadline as an instant it hands the
// engine port. A later slice that returns a stream adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T85 slice: no cancellable stream or handle; every supervisor call settles once over its ports";
