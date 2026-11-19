// The abort-cleanup release gate's scenarios for sandbox (REQ-PLAT-411; ADR-044). T46's core holds no
// stream or handle of its own: each call settles once and hands the caller's options, signal included,
// to the backend, whose placement handle owns the command, its output streams and its listing; the
// core's `list` only relays the backend's stream. T61's macOS backend (`./macos`) holds no open stream
// across a call either: a command's output streams are buffered and closed when its call settles, the
// caller's signal kills the command's process group, which `exec` reports as `killed{stop}`
// (test/macos/fence.test.ts), and a listing walks a directory between yields and ends at the signal. A
// backend slice that streams a running command's output adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T46 and T61 slices: the core relays each call's signal to the backend's handle; the macOS backend kills the command's process group on it, and its output streams are closed buffers";
