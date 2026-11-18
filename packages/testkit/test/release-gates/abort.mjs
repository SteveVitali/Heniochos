// The abort-cleanup release gate's scenarios for testkit (REQ-PLAT-411; ADR-044). The scaffold has
// no cancellable stream or handle yet; T18's bare loop and fakes add the first scenario.
export const abortScenarios = [];
export const noAbortScenario = "scaffold: no cancellable stream or handle until T18";
