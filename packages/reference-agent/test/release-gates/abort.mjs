// The abort-cleanup release gate's scenarios for the reference agent (REQ-PLAT-411; ADR-044). T95's
// slice opens no stream of its own: `createReferenceEngine` builds and starts `sdk`'s composition and
// answers its engine, and the command tree is data. The engine's streams are the sdk composition's,
// which its own scenarios cover.
export const abortScenarios = [];
export const noAbortScenario =
  "T95 slice: the entry starts the sdk composition and the command tree is data; it opens no stream of its own";
