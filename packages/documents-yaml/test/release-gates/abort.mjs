// The abort-cleanup release gate's scenarios for documents-yaml (REQ-PLAT-411; ADR-044, ADR-125). The
// parser has no stream or handle: each `parse` and `check` settles once, and on abort its worker is
// terminated and the call rejects with the caller's reason (the package's own tests cover it).
export const abortScenarios = [];
export const noAbortScenario =
  "documents-yaml: no cancellable stream or handle; each parse and check settles once, and an abort terminates its worker";
