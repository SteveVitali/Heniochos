// The abort-cleanup release gate's scenarios for tools-mcp (REQ-PLAT-411; ADR-044). A connection's only
// handle is its server's command, which the placement's sandbox seam owns: `close` kills it through the
// seam, and a cancelled call is the library's cooperative `notifications/cancelled`. The package itself
// holds no stream, timer, child or socket of its own, so no scenario is listed.
export const abortScenarios = [];
export const noAbortScenario =
  "T82 slice: every process and stream is the injected InteractiveExec seam's; the package opens none of its own";
