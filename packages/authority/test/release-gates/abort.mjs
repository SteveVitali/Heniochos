// The abort-cleanup release gate's scenarios for authority (REQ-PLAT-411; ADR-044). T29's slice holds no
// stream or handle: the vocabulary, containment, the parser and the exec rule matcher are pure and
// synchronous. The decision point's durable approval waits (T55, T57) add the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T29 slice: pure and synchronous, no cancellable stream or handle until the decision point";
