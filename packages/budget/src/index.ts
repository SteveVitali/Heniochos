/**
 * `@heniochos/budget` (spec §5.3). T34's slice (SD-065; ADR-146): the canonical accounting values,
 * re-exported unchanged from `contracts`, where they are pure contract functions with no I/O (the
 * `package-graph.csv` contracts row). T36's slice (SD-066; ADR-151, ADR-152): the `BudgetMeter` over
 * an injected `AccountingJournal` (a memory journal and a ledger-backed journal over `contracts/run`
 * seams), the dimension laws, closure admission and the public accounting projection. The admission
 * bound and the `ExecutionGuard` (T43) build on them here.
 */
export {
  ACCOUNTING_REFUSAL_CODES,
  ROUNDING_MODES,
  TIMING_INTERVALS,
  addDecimal,
  addMoney,
  addQuantity,
  checkDecimal,
  checkMoney,
  compareDecimal,
  compareMoney,
  compareQuantity,
  convertMoney,
  differenceCounts,
  divideDecimal,
  elapsedTotal,
  foldValues,
  formatDecimal,
  intervalDuration,
  knownValue,
  missingValue,
  multiplyDecimal,
  observeCount,
  parseDecimal,
  roundDecimal,
  subtractDecimal,
  subtractMoney,
  subtractQuantity,
  sumCounts,
  sumMoney,
  timingOf,
  unknownValue,
} from "@heniochos/contracts";
export {
  USAGE_PURPOSES,
  callMetadata,
  callTiming,
  captureReceipt,
  checkCost,
  checkPurpose,
  combineIterations,
  normalizeInput,
  purposeLines,
  usageBreakdown,
  usageCharge,
  usageProvenance,
} from "@heniochos/contracts/model";
export { DIMENSION_KINDS, DIMENSION_LAWS, type DimensionKind, type ResourceDimensionName, combine, dimensionOf, isAdditive, narrows } from "./dimensions.js";
export {
  type AccountingJournal,
  BUDGET_EVENT_SCHEMAS,
  type CommittedEntry,
  type JournalCapabilities,
  type JournalEntry,
  type JournalKind,
  type JournalOutcome,
  type LedgerJournalDeps,
  createLedgerJournal,
  createMemoryJournal,
} from "./journal.js";
export {
  type AccountMeter,
  type Balances,
  type BudgetMeterConfig,
  type BudgetMeterDeps,
  CLOSURE_POOLS,
  type ClosedResult,
  type ClosurePool,
  type HoldRequest,
  METER_REFUSAL_CODES,
  type ReconcileRequest,
  type RequestCommitter,
  UNCERTAIN_CAUSES,
  type UncertainCause,
  admitClosure,
  balances,
  closeResult,
  createBudgetMeter,
  requestCommitter,
} from "./meter.js";
export { type AccountingProjection, type ChargeLine, PROJECTED_DIMENSIONS, type ProjectedDimension, type ProjectionInput, type ScopeView, accountingProjection } from "./projection.js";
