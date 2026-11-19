// The abort-cleanup release gate's scenarios for context (REQ-PLAT-411; ADR-044). T52's slice holds no
// stream, timer, handle or child of its own: its folds are pure and synchronous, and its four async
// exports only await the injected content, capture and ledger reads, passing the caller's signal through
// and checking it between reads. The compaction runner (T75) adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T52 slice: pure folds, and async exports that only await injected reads with the caller's signal passed through";
