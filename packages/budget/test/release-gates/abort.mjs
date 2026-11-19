// The abort-cleanup release gate's scenarios for budget (REQ-PLAT-411; ADR-044). T34's slice is the
// canonical accounting values: pure, synchronous functions that hold no stream, handle or timer. T36's
// meter and journals open no stream either: each call checks its signal before it writes, hands it to
// the journal (the ledger-backed journal's `EventSink`), and settles once; an aborted call writes nothing.
export const abortScenarios = [];
export const noAbortScenario =
  "T36 slice: the meter's calls settle once and check their signal before any journal write; no stream or handle";
