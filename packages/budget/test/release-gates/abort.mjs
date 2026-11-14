// The abort-cleanup release gate's scenarios for budget (REQ-PLAT-411; ADR-044). T34's slice is the
// canonical accounting values, re-exported from contracts: pure, synchronous functions that hold no
// stream, handle or timer. T36's meter adds the first cancellable operation, and its first scenario.
export const abortScenarios = [];
export const noAbortScenario = "T34 slice: pure accounting functions with no cancellable stream or handle until T36's BudgetMeter";
