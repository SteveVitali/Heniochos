// The abort-cleanup release gate's scenarios for instructions (REQ-PLAT-411; ADR-044). T53's slice holds no
// stream, timer or child of its own: its async exports await the injected file, content, channel and ledger
// reads, passing the caller's signal through and checking it between reads, and the Node file adapter closes
// every handle it opens before it returns.
export const abortScenarios = [];
export const noAbortScenario =
  "T53 slice: async exports that only await injected reads with the caller's signal passed through, and a file adapter that closes each handle before returning";
