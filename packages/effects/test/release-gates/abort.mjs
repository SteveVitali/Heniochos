// The abort-cleanup release gate's scenarios for effects (REQ-PLAT-411; ADR-044). T28's slice holds no
// stream or handle of its own: the classes, plans and keys are synchronous, and `attemptCount` hands
// its call options, abort signal included, to the injected `LedgerReader`, whose stream the ledger's
// own scenarios cover. T37's `EffectGate` adds the first scenario.
export const abortScenarios = [];
export const noAbortScenario = "T28 slice: no cancellable stream or handle of its own until T37's EffectGate";
