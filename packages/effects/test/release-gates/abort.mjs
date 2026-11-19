// The abort-cleanup release gate's scenarios for effects (REQ-PLAT-411; ADR-044). The part holds no
// stream or handle of its own: the classes, plans and keys are synchronous, `attemptCount` hands its
// call options, abort signal included, to the injected `LedgerReader`, whose stream the ledger's own
// scenarios cover, and T37's `EffectGate` checks each call's signal before it writes and settles each
// call once. A permit's `signal` and `kill` are the gate's to abort (on cancellation or a lost lease),
// never a stream the caller iterates.
export const abortScenarios = [];
export const noAbortScenario =
  "T37 slice: the gate's calls check their signal before any write and settle once; no stream or handle";
