// The abort-cleanup release gate's scenarios for model-aisdk (REQ-PLAT-411; ADR-044). The backend holds no
// stream, handle or timer of its own: each attempt runs inside the model client's stream, whose abort
// cancels the provider layer's request and its reader (the package's tests and the kit's abort case cover it).
export const abortScenarios = [];
export const noAbortScenario =
  "model-aisdk: no cancellable operation of its own; each attempt runs inside the client's stream, and an abort cancels the provider layer's request and reader";
