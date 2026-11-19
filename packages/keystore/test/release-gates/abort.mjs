// The abort-cleanup release gate's scenarios for keystore (REQ-PLAT-411; ADR-044). T32's slice opens no
// stream: every call settles once, takes `signal` through `abortable`, and a sidecar call is bounded by
// its timeout; `secrets.put` consumes the caller's stream and zero-fills what it read. A later slice that
// returns a stream (T50's backup export) adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario =
  "T32 slice: no cancellable stream or handle; every call settles once through abortable";
