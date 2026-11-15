// The abort-cleanup release gate's scenarios for sandbox (REQ-PLAT-411; ADR-044). T46's core holds no
// stream or handle of its own: each call settles once and hands the caller's options, signal included,
// to the backend, whose placement handle owns the command, its output streams and its listing; the
// core's `list` only relays the backend's stream. The macOS backend (T61) adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario = "T46 slice: the core relays each call's signal to the backend's placement handle and opens no stream of its own";
